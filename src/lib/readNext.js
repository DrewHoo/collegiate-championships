// What to read next: Putting Up Numbers' claims about the school the reader
// picked, when it plays FBS football. The index site's back-bar embed
// (data-read-next="cfb") fetches and shuffles them and draws the top bar; the
// block under the grid shows the first five of the same order as sentences.
// The prerender bakes the sport's list into the page for a crawler and for a
// reader the embed never reaches. puttingupnumbers' specs/read-next-across-sites.spec.md.
import PUN_TEAMS from './punTeams.json';

export const PUN_ORIGIN = 'https://puttingupnumbers.com';
/** the block's length, and the fewest it shows */
const BLOCK = 5;
const FEWEST = 3;

const track = (name, props) => { try { window.dhAnalytics?.track(name, props); } catch {} };

/** PUN's team slug for a school that plays FBS football today, by its name here (punTeams.json), else null */
export const punTeam = (school) => PUN_TEAMS[school] ?? null;

/** the subject the embed reads off <html>: the first picked FBS school, or none (then it uses the last one any sports site set) */
export function setSubject(schools) {
  const slug = schools.map(punTeam).find(Boolean);
  const el = document.documentElement;
  if (slug) el.setAttribute('data-dh-subject', `team:${slug}`);
  else el.removeAttribute('data-dh-subject');
}

let baked = [];
/** the list the prerender baked into the page: set by the prerender before it renders, and by main.jsx from the page before it hydrates */
export const setBaked = (links) => { baked = links; };
export const bakedLinks = () => baked;

/** the embed's order, when it has drawn enough */
export const drawnLinks = () => {
  const d = typeof window === 'undefined' ? null : window.dhReadNext;
  return d && d.links.length >= FEWEST ? d.links.slice(0, BLOCK) : null;
};

const from = () => window.location.pathname.split('/')[1] || 'index';

/** a tap on the block, counted (and remembered, so the draw drops it for 30 days) by the embed, or here when it never loaded */
export function tapLink(l, slot) {
  if (window.dhReadNext) window.dhReadNext.tap(l, slot, 'block');
  else track('readnext', { from: from(), to: l.href, id: l.id, kind: l.kind, sport: l.sport, slot, where: 'block' });
}
/** the block came on screen */
export function blockShown(links) {
  const ids = links.map((l) => l.id);
  if (window.dhReadNext) window.dhReadNext.shown('block', ids);
  else track('readnext shown', { from: from(), subject: null, ids, where: 'block' });
}
export const isPun = (href) => href.startsWith(`${PUN_ORIGIN}/`);
