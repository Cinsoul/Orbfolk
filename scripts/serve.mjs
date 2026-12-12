import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
const base=new URL('../dist/',import.meta.url);
const types={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',mjs:'text/javascript',svg:'image/svg+xml',json:'application/json',webp:'image/webp',txt:'text/plain; charset=utf-8'};
const pathPattern=/^(?:assets|releases\/[0-9a-f]{20})\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:css|js|mjs|svg|json|webp|txt)$/i;
const args=process.argv.slice(2);
const valueFor=flag=>args.includes(flag)?args[args.indexOf(flag)+1]:undefined;
const port=Number(valueFor('--port')||args.find(arg=>/^\d+$/.test(arg))||process.env.PORT||4173);
const host=valueFor('--host')||'127.0.0.1';
createServer(async(req,res)=>{
 const pathname=(req.url||'/').split('?')[0];
 const key=pathname==='/'?'index.html':pathname.slice(1);
 if((key!=='index.html'&&!pathPattern.test(key))||!['GET','HEAD'].includes(req.method)){res.writeHead(404);res.end('Not found');return;}
 try{
  const bytes=await readFile(new URL(key,base));
  res.writeHead(200,{'Content-Type':types[key.split('.').pop()],'X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:bytes);
 }catch{res.writeHead(404);res.end('Run npm run build before opening the preview.');}
}).listen(port,host,()=>console.log('Preview: http://127.0.0.1:'+port+'/'));
