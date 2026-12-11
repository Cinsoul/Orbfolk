import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const base=new URL('../dist/',import.meta.url);
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml',json:'application/json'};
const allowed=new Set(['index.html','assets/world.css','assets/world-data.js','assets/main.js','assets/registry.mjs','assets/world-zones.js','assets/world-directory.js','assets/landmark-state.js','assets/landmark-route.js','assets/planet-construction.js','assets/explorer-route.js','assets/creative-workspace.js','assets/essec.svg','assets/arthera.svg','assets/bayes-viewer.js','assets/bayes-2021.svg','assets/community.mjs']);
const port=Number(process.argv[2]||4173);
createServer(async(req,res)=>{
  const pathname=(req.url||'/').split('?')[0];
  const key=pathname==='/'?'index.html':pathname.slice(1);
  if(!allowed.has(key)||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end('Not found');return;}
  try{const bytes=await readFile(new URL(key,base));res.writeHead(200,{'Content-Type':types[key.split('.').pop()],'X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:bytes);}
  catch{res.writeHead(404);res.end('Run npm run build before opening the preview.');}
}).listen(port,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:'+port+'/'));
