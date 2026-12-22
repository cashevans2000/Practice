import '../css/art.css';
import { box } from './art/parts.js';
import { logoSvg } from './art/logo.js';
import { gameSvg } from './art/games.js';
import { titleSvg } from './art/titles.js';
import { doodadSvg, DOODADS } from './art/doodads.js';
export { DOODADS };

/** The Junk Drawer wordmark. size = width in rem. Height is about .72 of the width. */
export function logo(size = 30) { const el = box('art art-logo', size, size * .716, logoSvg()); el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Junk Drawer'); return el; }
/** Box art for a game, by game id. Square. size in rem. */
export function gameArt(id, size = 12) { return box('art art-game', size, size, gameSvg(id)); }
/** Wide title lettering for a game's intro. size = width in rem, height is size / 2.4. */
export function titleArt(id, size = 40) { return box('art art-title', size, size / 2.4, titleSvg(id)); }
/** One loose piece of junk. name is one of DOODADS. Square. size in rem. */
export function doodad(name, size = 4) { return box('art art-doodad', size, size, doodadSvg(name)); }
