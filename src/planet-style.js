// A bounded, data-only appearance. Never store the prompt or import executable assets.
const shapes=['calm','bands','grain','mist'];
export const styleLimits={size:[.5,1.7],density:[.45,1],spread:[0,.08],speed:[0,1.5],banding:[0,1],brightness:[.55,1.25]};
export const styleKeys=['version','shape','colors','seed',...Object.keys(styleLimits)];
function preset(shape, colors, seed, size, density, spread, speed, banding, brightness){
 return Object.freeze({version:1,shape,colors:Object.freeze(colors),seed,size,density,spread,speed,banding,brightness});
}
export const planetPresets=Object.freeze({
 quiet:preset('calm',['#FFFFFF'],17,.91,1,0,.8,0,1),
 tide:preset('bands',['#A9E2F7','#4B83BD'],41,.9,.94,0,.49,.79,1.1),
 ember:preset('grain',['#FFE3A2','#E28A4B'],73,1.53,.59,.012,.8,.09,1.15),
 mist:preset('mist',['#D9C6FE','#8C86C0'],113,.85,.79,.076,.57,.18,.94)
});
export const auroraStyle=preset('bands',['#D0F4DF','#76BCD1','#6F63BA'],408,.91,.88,.021,.38,.67,1.06);
export function planetStyle(s){
 if(!s||typeof s!=='object'||Array.isArray(s)||Object.keys(s).length!==styleKeys.length||
  !styleKeys.every(k=>Object.hasOwn(s,k)))throw Error('Use only the fields in the style template.');
 if(s.version!==1||!shapes.includes(s.shape))throw Error('Choose a supported version and particle shape.');
 if(!Array.isArray(s.colors)||s.colors.length<1||s.colors.length>3||
   !s.colors.every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)))
  throw Error('Use one to three six-digit hex colors.');
 if(!Number.isInteger(s.seed)||s.seed<1||s.seed>65535)throw Error('Seed must be an integer from 1 to 65535.');
 for(const [key,[min,max]] of Object.entries(styleLimits)){
  if(!Number.isFinite(s[key])||s[key]<min||s[key]>max)throw Error(key+' must be between '+min+' and '+max+'.');
 }
 return Object.fromEntries(styleKeys.map(k=>[k,k==='colors'?s.colors.map(c=>c.toUpperCase()):s[k]]));
}
export function importPlanetStyle(raw){
 if(typeof raw!=='string'||raw.length>4096)throw Error('Keep the style JSON under 4 KB.');
 let data;
 try{data=JSON.parse(raw);}catch{throw Error('Paste valid JSON without a Markdown code fence.');}
 return planetStyle(data);
}
export function sameStyle(a,b){return JSON.stringify(a??null)===JSON.stringify(b??null);}
export function legacyPlanetStyle(rgb,rule){
 const color='#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
 return {...planetPresets.quiet,colors:[color],seed:17,shape:rule==='drift'?'mist':'calm',spread:rule==='drift'?.04:0,speed:1};
}
export function styleBrief(style){
 const ranges=Object.entries(styleLimits).map(([k,[a,b]])=>k+': '+a+'–'+b).join(', ');
 return 'Design the appearance of a particle planet in O Worlds. Ask me for the mood, material and motion, or use my next message as the brief. Return only one JSON object, no Markdown, no code or extra fields. Shape: calm, bands, grain, or mist. Colors: 1–3 RGB hex values. Seed: integer 1–65535. Ranges: '+ranges+'. Use this exact version 1 structure. Change only appearance and keep existing people and buildings.\n'+JSON.stringify(style,null,2);
}
