import {exhibitSpec} from './exhibit.js';
import {buildingSpec,PLOTS} from './planet-construction.js';
import {planetStyle} from './planet-style.js';
import { appearance, appearanceOptions, silhouetteOptions } from './world-zones.js';
export const palettes = ['snow', 'ember', 'tide'];
export const behaviours = ['orbit', 'attract', 'drift'];
export const outfits = ['sand', 'moss', 'lilac'];
const hosts = {
  X: ['x.com', 'twitter.com'],
  Instagram: ['instagram.com', 'www.instagram.com'],
  YouTube: ['youtube.com', 'www.youtube.com'],
  GitHub: ['github.com'],
  LinkedIn: ['linkedin.com', 'www.linkedin.com'],
};
const reserved = new Set(['xindi', 'xindi-wang', 'particle-worlds', 'o-worlds', 'admin', 'moderator']);
function fail(msg) { throw new Error(msg); }
function record(x, keys, label) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || Object.keys(x).some(key => !keys.includes(key))) {
    fail(label + ' has unsupported fields.');
  }
}
function plain(value, max, label, optional = false) {
  if (typeof value !== 'string' || value !== value.trim() || value.length > max ||
      (!value && !optional) || /[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value)) {
    fail(label + ' must be plain text (up to ' + max + ' characters).');
  }
  return value;
}
export function checkCharacter(item, filename) {
  record(item, ['version', 'id', 'name', 'bio', 'outfit', 'world', 'links', 'appearance'], 'Character');
  const {version, id, name, bio, outfit, world, links} = item;
  let look;
  if (Object.hasOwn(item,'appearance')) {
    record(item.appearance,[...Object.keys(appearanceOptions),'silhouette'],'Appearance');
    if(Object.hasOwn(item.appearance,'silhouette')&&!silhouetteOptions.includes(item.appearance.silhouette))
      fail('Use a built-in explorer silhouette.');
    for (const [k, choices] of Object.entries(appearanceOptions)) {
      if (!choices.includes(item.appearance[k])) fail('Use the built-in appearance options.');
    }
    look=appearance(item.appearance);
  }
  if (version !== 1) fail('Use character version 1.');
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length < 3 || id.length > 32 || reserved.has(id)) fail('Use a unique lowercase ID (3–32 characters).');
  if (filename && filename !== id + '.json') fail('The filename must be ' + id + '.json.');
  plain(name, 44, 'Display name'); plain(bio, 150, 'Bio', true);
  if (!outfits.includes(outfit)) fail('Pick a supported outfit.');
  record(world, ['name', 'palette', 'rule', 'style', 'buildings', 'pinnedPlot'], 'World');
  plain(world.name, 46, 'World name');
  if (!palettes.includes(world.palette) || !behaviours.includes(world.rule)) fail('Pick a supported palette and particle rule.');
  if (!Array.isArray(links) || links.length > 5) fail('Use up to five optional social links.');
  const used = new Set();
  for (const pair of links) {
    record(pair, ['type', 'url'], 'Link');
    if (!Object.hasOwn(hosts, pair.type) || used.has(pair.type)) fail('Use each supported platform at most once.');
    used.add(pair.type);
    plain(pair.url, 250, 'Social URL');
    let u;
    try { u = new URL(pair.url); } catch { fail('Use a complete HTTPS profile URL.'); }
    if (u.protocol !== 'https:' || u.username || u.password || u.port || u.search || u.hash ||
        !hosts[pair.type].includes(u.hostname) || u.pathname === '/' ||
        /[%\\]/.test(u.pathname)) fail('Use a public HTTPS profile URL, without tracking parameters.');
  }
  let buildings;
  if(Object.hasOwn(world,'buildings')){
    if(!Array.isArray(world.buildings)||world.buildings.length>PLOTS.length)fail('Use up to eight public buildings.');
    const plots=new Set();
    buildings=world.buildings.map(item=>{
      record(item,['name','plot','style','colour','floors','heading','exhibit'],'Building');
      const buildingName=plain(item.name,64,'Building name'),spec=buildingSpec(item);
      if(!spec)fail('Use a built-in building with a valid plot, material, height and facing.');
      if(plots.has(spec.plot))fail('Only one building per plot.');
      plots.add(spec.plot);
      const exhibit=Object.hasOwn(item,'exhibit')?exhibitSpec(item.exhibit):null;
      if(Object.hasOwn(item,'exhibit')&&!exhibit)fail('An exhibit needs a title and valid HTTPS work and optional demo links; screenshots must be public GitHub raster files.');
      return {name:buildingName,...spec,...(exhibit?{exhibit}:{})};
    });
  }
  const hasPin=Object.hasOwn(world,'pinnedPlot');
  if(hasPin&&(!Number.isInteger(world.pinnedPlot)||!buildings?.some(item=>item.plot===world.pinnedPlot)))fail('The pinned landmark must be one of the selected public buildings.');
  return {version,id,name,bio,outfit,...(look?{appearance:look}:{}),world:{name:world.name,palette:world.palette,rule:world.rule,...(Object.hasOwn(world,'style')?{style:planetStyle(world.style)}:{}),...(buildings?{buildings}:{}),...(hasPin?{pinnedPlot:world.pinnedPlot}:{})},links:links.map(({type,url})=>({type,url}))};
}

export const PLANET_PACK_MAX_BYTES=4096;
export function parsePlanetPack(raw,filename){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).length>PLANET_PACK_MAX_BYTES)
    fail('Keep the planet pack to 4 KiB or less.');
  let data;
  try{data=JSON.parse(raw);}catch{fail('Use valid JSON without a Markdown code fence.');}
  return checkCharacter(data,filename);
}

// Render reviewed and locally previewed worlds with the same building layout.
export function communityWorld(character){
  const {id,name,bio,outfit,appearance,links,world}=character,worldId='published-'+id;
  return {id:worldId,name:world.name,theme:world.palette,rule:world.rule,style:world.style,
    avatar:{name,bio,outfit,appearance,links},marks:(world.buildings??[]).map(item=>({
      id:worldId+'-plot-'+item.plot,worldId,text:item.name,author:name,kind:'creation',
      shape:'beacon',archived:false,details:'',building:buildingSpec(item),...(item.exhibit?{exhibit:item.exhibit}:{})
    }))};
}

// The directory is a static public snapshot, not an ownership service.
export function publishedPack(rawId,catalogue){
  const id=String(rawId).trim().toLowerCase().replace(/^@/,'');
  if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)||id.length<3||id.length>32)return null;
  const row=catalogue.find(entry=>entry.id===id);
  return row?checkCharacter(row,id+'.json'):null;
}
export function packSubmissionTarget(candidate,sourceId,catalogue){
  const pack=checkCharacter(candidate);
  if(sourceId&&sourceId!==pack.id)fail('Keep the original ID when updating. Clear the editor to start a new pack.');
  const path='community/characters/'+pack.id+'.json';
  return {path,existing:catalogue.some(row=>row.id===pack.id)};
}
