import {planetStyle} from './planet-style.js';
import { appearance, appearanceOptions } from './world-zones.js';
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
    record(item.appearance,Object.keys(appearanceOptions),'Appearance');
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
  record(world, ['name', 'palette', 'rule', 'style'], 'World');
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
  return {version,id,name,bio,outfit,...(look?{appearance:look}:{}),world:{name:world.name,palette:world.palette,rule:world.rule,...(Object.hasOwn(world,'style')?{style:planetStyle(world.style)}:{})},links:links.map(({type,url})=>({type,url}))};
}
