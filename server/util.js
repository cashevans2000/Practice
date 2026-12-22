import { randomBytes, randomInt } from 'node:crypto';

export const token = () => randomBytes(18).toString('base64url');
export const rand = (n) => (n <= 1 ? 0 : randomInt(n));
export const pickOne = (arr) => arr[rand(arr.length)];
export function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Trim, strip control/zero-width/bidi characters, collapse whitespace, cap length. Always returns a string. */
export function cleanText(s, max = 80) {
  if (typeof s !== 'string') return '';
  const t = s
    .slice(0, max * 8)
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200c\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(t).slice(0, max).join('').trim();
}

/** Loose comparison key: "The  Moon!" === "moon". */
export const looseKey = (s) =>
  String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ]/gu, '').replace(/\b(the|a|an)\b/g, ' ')
    .replace(/\s+/g, ' ').trim() || String(s).trim().toLowerCase();

const SWEARS = ['fuck', 'shit', 'cunt', 'bitch', 'dick', 'cock', 'pussy', 'asshole', 'bastard', 'slut', 'whore', 'nigger', 'nigga', 'faggot', 'fag', 'retard', 'tranny', 'kike', 'spic', 'chink'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
const PREFIXED = /^(mother|bull|dumb|jack|dip|horse)/;
const SLURS = ['nigger', 'nigga', 'faggot', 'fag', 'retard', 'tranny', 'kike', 'spic', 'chink'];
/** Swearing is fine with family mode off. Slurs never are. */
export const maskSlurs = (s) => maskSwears(s, SLURS);
/** Family mode: swap swears for grawlix, one word at a time (so "Dickens" and "cocktail" survive). */
export function maskSwears(s, list = SWEARS) {
  return s.replace(/[^\s]+/g, (word) => {
    const k = word.toLowerCase().replace(/[013457@$!]/g, (c) => LEET[c]).replace(/[^a-z]/g, '').replace(PREFIXED, '');
    const bad = list.some((w) => new RegExp('^' + w.split('').map((c) => c + '+').join('') + '(s|es|ed|er|ers|ing|in|y|ty|head|heads|face|hole|tard|tards)?$').test(k));
    return bad ? '#@%!&'.repeat(4).slice(0, Math.max(3, Math.min(word.length, 12))) : word;
  });
}
