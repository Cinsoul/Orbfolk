// Local demonstration of one work item. No identity, storage, or network authority.
const DEMO_VERSION = 'particle-demo@1';
export const HANDOFF_LABELS = Object.freeze({
  idle:['01 · Idle','Nothing has arrived. Both workers are waiting.'],
  eyes:['02 · Look','Frame notices the work first.'],
  turn:['03 · Inspect','Frame turns to inspect the work.'],
  confirm:['04 · Confirm','Rivet gives a single nod.'],
  review:['Ready for review','Check the handoff before accepting the sample.'],
  accepted:['Sample accepted','Preview only. Nothing was shared or published.'],
  returned:['Back on the bench','Returned here for revision. No GitHub comment or message was sent.'],
  exhibit:['Private exhibit preview','Frame moved the work onto the display stand. Nothing was published.'],
  stale:['Source needs a new review','The previous review is cleared. Check the source again.'],
});

// Status describes the local handoff, never an AI worker running in the background.
export function workerStatus({phase,item,returnedTo},checking=false) {
  if(checking)return ['Checking source','Waiting for source'];
  if(phase==='stale')return ['Source needs recheck','Paused'];
  if(phase==='returned')return returnedTo==='rivet'?['Revision requested','Waiting for Rivet']:returnedTo==='frame'?['Evidence unchanged','Revision requested']:['Paused','Paused'];
  if(phase==='review')return [item?.sha?'Checks passed':'Sample ready','Needs your review'];
  if(phase==='accepted')return ['Handoff complete','Ready for stand'];
  if(phase==='exhibit')return ['Handoff complete','On the stand'];
  if(['eyes','turn','confirm'].includes(phase)||item)return ['Handing off','Inspecting handoff'];
  return ['Waiting','Waiting'];
}

export function workshopHandoff() {
  let phase='idle', item=null, played=false, returnedTo=null, revision=1, engineering=1;
  return {
    get phase(){return phase;},
    get item(){return item;},
    get returnedTo(){return returnedTo;},
    // IDs will come from validated work receipts when a real data source is added.
    beginSample(){
      if (played || phase!=='idle') return false;
      item=Object.freeze({id:DEMO_VERSION,title:'Particle workshop handoff',source:'Bundled example',revision:'Demo v1'});
      played=true;return true;
    },
    beginReal(receipt){
      if (played || phase!=='idle' || !/^[0-9a-f]{40}$/.test(receipt?.sha??'') || !Number.isInteger(receipt.count) || receipt.count<1) return false;
      item=receipt;played=true;return true;
    },
    resumeSample(){
      if(phase!=='returned'||item?.id!==DEMO_VERSION||!returnedTo)return false;
      const revisedBy=returnedTo;
      if(revisedBy==='rivet')engineering++;
      item=Object.freeze({...item, revision:'Demo v'+(++revision),
        revisedBy, engineeringRevision:engineering});
      phase='idle';returnedTo=null;return true;
    },
    invalidate(){phase='stale';},
    exhibit(){
      if(phase!=='accepted')return false;
      phase='exhibit';return true;
    },
    progress(next){
      const order=['idle','eyes','turn','confirm','review'];
      const i=order.indexOf(phase), j=order.indexOf(next);
      if (!item || i<0 || j<=i) return false;
      phase=next;return true;
    },
    decide(accept){
      if(phase!=='review' || typeof accept!=='boolean')return false;
      phase=accept?'accepted':'returned';return true;
    },
    returnTo(worker){
      if(phase!=='review'||!['rivet','frame'].includes(worker))return false;
      returnedTo=worker;phase='returned';return true;
    },
    reset(){
      phase='idle';item=null;played=false;returnedTo=null;revision=engineering=1;
    },
  };
}
