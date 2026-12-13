import {buildingSpec} from './planet-construction.js';

export const BUILD_KITS=Object.freeze({
  campus:Object.freeze({label:'Campus', use:'A school, course or exchange', style:'campus',colour:'natural',floors:2,heading:0}),
  studio:Object.freeze({label:'Workshop',use:'A startup, lab or team project',style:'studio',colour:'sand',floors:2,heading:0}),
  gallery:Object.freeze({label:'Gallery',use:'A portfolio, show or launch',style:'gallery',colour:'natural',floors:1,heading:0}),
  tower:Object.freeze({label:'Tower',use:'An office or city landmark',style:'tower',colour:'ice',floors:3,heading:0}),
});
export const BLUEPRINT_LIMIT=1024;
export function buildingBlueprint(raw){
 const keys=['version','kind','style','colour','floors','heading'];
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==keys.length||
   !keys.every(k=>Object.hasOwn(raw,k))||raw.version!==1||raw.kind!=='orbfolk-building-blueprint')
   throw Error('Use the Orbfolk building blueprint fields. No plot, name, links or custom files.');
 const b=buildingSpec({...raw,plot:0});
 if(!b)throw Error('Choose a supported template, material, floor count and facing.');
 const {style,colour,floors,heading}=b;
 return {version:1,kind:'orbfolk-building-blueprint',style,colour,floors,heading};
}
export function parseBuildingBlueprint(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>BLUEPRINT_LIMIT)throw Error('Keep the blueprint to 1 KiB or less.');
 let parsed;try{parsed=JSON.parse(raw);}catch{throw Error('Paste valid blueprint JSON.');}
 return buildingBlueprint(parsed);
}
