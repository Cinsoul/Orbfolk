import {parsePlanetPack} from './registry.mjs';

export const WORLD_REVIEW_FORM='https://github.com/Cinsoul/Orbfolk/issues/new?template=world-review.yml';

// A local receipt confirms preparation only. A public link requires a matching
// record in the catalog served by this site, not an issue number or an ID alone.
export function publicationStatus(raw,reviewed){
 if(!raw)return {state:'draft'};
 try{
  const candidate=parsePlanetPack(raw);
  const live=reviewed.find(item=>item.id===candidate.id);
  if(!live)return {state:'prepared',candidate};
  const canonical=value=>JSON.stringify(parsePlanetPack(JSON.stringify(value)));
  return canonical(live)===canonical(candidate)
    ?{state:'published',candidate,live}:{state:'different',candidate};
 }catch{return {state:'draft'};}
}
