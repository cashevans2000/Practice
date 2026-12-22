import '../css/art.css';
import { faceSvg } from './art/faces.js';
import { gremlinSvg } from '../../../client/lib/gremlins.js';
export const AVATARS = [
  { id: 'duck', name: 'Rubber duck', color: '#FFC02E' }, { id: 'battery', name: 'Dead battery', color: '#5FD3A6' }, { id: 'key', name: 'Mystery key', color: '#5AB8F5' }, { id: 'spork', name: 'Spork', color: '#FFFFFF' },
  { id: 'die', name: 'Lonely die', color: '#F04A2A' }, { id: 'sock', name: 'Odd sock', color: '#FF7FB0' }, { id: 'tape', name: 'Tape roll', color: '#C9A2FF' }, { id: 'cork', name: 'Cork', color: '#D9965B' },
  { id: 'magnet', name: 'Magnet', color: '#E8384F' }, { id: 'bulb', name: 'Burnt bulb', color: '#FFE98A' }, { id: 'pickle', name: 'Pickle', color: '#7FB83A' }, { id: 'remote', name: 'Lost remote', color: '#6C6A85' },
];
/** Returns an element. size in rem. mood: undefined | 'happy' | 'sad' | 'shock' | 'asleep'. A parent with class `shake` rattles the eyes. */
export function avatar(id, { size = 5, mood } = {}) {
  const el = document.createElement('div');
  el.className = 'av' + (mood ? ' av-' + mood : '');
  el.style.width = el.style.height = size + 'rem';
  el.innerHTML = /^g\d$/.test(id) ? gremlinSvg(Number(id[1]), mood || 'normal') : faceSvg(id, mood);
  return el;
}
