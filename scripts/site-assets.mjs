import {createHash} from 'node:crypto';
import {cp,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';

async function entries(root, sub=''){
 const paths=[];
 for(const entry of await readdir(join(root,sub),{withFileTypes:true})){
   const relative=sub?sub+'/'+entry.name:entry.name;
   if(entry.isDirectory())paths.push(...await entries(root,relative));
   else if(entry.isFile())paths.push(relative);
 }
 return paths;
}

export async function publishAssetRevision(dist,html){
 const assets=join(dist,'assets'),hash=createHash('sha256');
 hash.update(JSON.stringify(['orbfolk-assets-v1',html]));
 // Include all bytes together: CSS, imports, artwork and generated community data.
 for(const path of (await entries(assets)).sort()){
   const data=await readFile(join(assets,path));
   hash.update(JSON.stringify([path,data.length]));hash.update(data);
 }
 const revision=hash.digest('hex').slice(0,20);
 const release=join(dist,'releases',revision);
 await mkdir(join(dist,'releases'),{recursive:true});
 await cp(assets,release,{recursive:true});
 // Keep unversioned files for a tab still displaying an index from before this change.
 const versioned=html.replace(/(\b(?:src|href)=")\.\/assets\//g,'$1./releases/'+revision+'/')
   .replace('</head>','<meta name="orbfolk-build" content="'+revision+'">\n</head>');
 await writeFile(join(dist,'index.html'),versioned);
 return revision;
}
