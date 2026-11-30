// The words a shared address carries: the sentence, the share text, the
// tab title, the description, the card's rows. Pure, so the page, the
// static card and the share worker say the same thing.
import * as C from './champs.js';

export const SITE = 'Collegiate Championships';
export const WORDMARK = 'Who has the most college championships?';
/** the site's path, as the page's addresses start */
export const BASE = '/collegiate-championships';
/** the site's address as a card's footer and a credit print it, with no https:// and no last slash */
export const ADDRESS = `drewhoover.com${BASE}`;

const int = (n) => n.toLocaleString('en-US');
const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}`;
const list = (xs) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

export const sentence = () => `Every NCAA Division I national champion since ${C.FIRST}, ${C.SPORTS.length} sports in one grid.`;

/** "Stanford has won 136 NCAA Division I national titles since 1972, 60 men's and 76 women's, the most of any school." */
export function schoolClaim(school) {
  const t = C.titles[school];
  if (!t) return `${school} has won no NCAA Division I national title since ${C.FIRST}.`;
  const r = C.rankOf(school);
  const place = r?.rank === 1 ? (r.tied ? ', tied for the most of any school' : ', the most of any school') : r ? `, ${r.tied ? 'tied ' : ''}${ordinal(r.rank)} of ${int(C.leaderboard.length)} schools` : '';
  return `${school} has won ${int(t.total)} NCAA Division I national title${t.total === 1 ? '' : 's'} since ${C.FIRST}, ${t.male} men's and ${t.female} women's${place}.`;
}

/** the page's lead: "Stanford has won the most NCAA Division I national titles since 1972, 136 in 21 sports. UCLA is 2nd with 118, and Texas 3rd with 71." */
export function lead() {
  const [a, b, c] = C.leaderboard
  const sports = (r) => Object.keys(C.titles[r.school].sports).length
  const head = a.tied
    ? `${a.school} and ${b.school} are tied for the most NCAA Division I national titles since ${C.FIRST}, ${int(a.total)} each.`
    : `${a.school} has won the most NCAA Division I national titles since ${C.FIRST}, ${int(a.total)} in ${sports(a)} sports.`
  if (a.tied) return head
  return `${head} ${b.school} is ${b.tied ? 'tied for ' : ''}${ordinal(b.rank)} with ${int(b.total)}, and ${c.school} ${c.tied ? 'tied for ' : ''}${ordinal(c.rank)} with ${int(c.total)}.`
}

/** a leaderboard row in words: "Stanford, 136 titles in 21 sports, 60 men's and 76 women's" */
export function rowWords(school) {
  const t = C.titles[school]
  const n = Object.keys(t.sports).length
  return `${school}, ${int(t.total)} title${t.total === 1 ? '' : 's'} in ${n} sport${n === 1 ? '' : 's'}, ${t.male} men's and ${t.female} women's`
}

/** the share text: the open school's claim, the comparison, or the sentence */
export function shareText(q) {
  if (q.s.length === 0) return sentence();
  if (q.s.length === 1) return schoolClaim(q.s[0]);
  return `${list(q.s.map((s) => `${s} ${C.titles[s]?.total ?? 0}`))}: NCAA Division I national titles since ${C.FIRST}.`;
}

export function shareTitle(q) {
  if (q.s.length === 0) return WORDMARK;
  if (q.s.length === 1) {
    const t = C.titles[q.s[0]];
    return `${q.s[0]} national championships since ${C.FIRST}: ${t?.total ?? 0} NCAA titles in ${Object.keys(t?.sports ?? {}).length} sports`;
  }
  return `${q.s.join(' vs ')}: NCAA Division I championships since ${C.FIRST}`;
}

export function shareDescription(q) {
  const lead = C.leaderboard[0];
  if (q.s.length === 0) return `${sentence()} ${lead.school} leads with ${lead.total}; ${int(C.leaderboard.length)} schools have won at least one. Pick a school to trace every title it has won.`;
  if (q.s.length === 1) {
    const top = C.topSports(q.s[0]).map(([name, n]) => `${name} ${n}`).join(', ');
    return `${schoolClaim(q.s[0])}${top ? ` Most in ${top}.` : ''} Every title on a grid of ${C.SPORTS.length} sports and ${C.LAST - C.FIRST + 1} years.`;
  }
  return `${shareText(q)} Every title the schools have won, on a grid of ${C.SPORTS.length} sports since ${C.FIRST}.`;
}

/**
 * The image "Save image" hands over for a selection: the page's own og card. With nobody picked it is the grid's
 * card, the committed og-grid.png. With schools picked it is the share worker's card of them, the one their link unfurls as.
 */
export const imageOf = (q) => (q.s.length ? `${BASE}/share/og.png${C.toUrl(q)}` : `${BASE}/og-grid.png`);

/** the page an image belongs to, the address "Copy link" copies: the grid, or the grid with the picks */
export const pageOf = (q, origin = 'https://drewhoover.com') => `${origin}${BASE}/${C.toUrl(q)}`;

/** the image in words, for the preview's alt: the same words the card's own og:image:alt carries */
export const imageAlt = (q) =>
  q.s.length ? `${shareTitle(q)} · ${SITE}, on a dark board.` : `A grid of every NCAA Division I national champion since ${C.FIRST}, across ${C.SPORTS.length} sports.`;

/** what an image is of, in words after "Save image of": "the grid", "Stanford’s titles", "Stanford and UCLA side by side" */
export const imageSubject = (q) =>
  q.s.length === 0 ? 'the grid' : q.s.length === 1 ? `${q.s[0]}’s titles` : `${list(q.s)} side by side`;

/** the saved file's name: "collegiate-championships.png", "collegiate-championships-stanford-ucla.png" */
export const imageFile = (q) => `${['collegiate-championships', ...q.s.map((s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))].join('-')}.png`;

/** the card's rows for a selection: one school's sports, or the schools compared */
export function cardRows(q) {
  if (q.s.length === 1) {
    const s = q.s[0];
    return C.topSports(s, 6).map(([name, n], i) => ({ rank: String(i + 1), name, span: C.titles[s].list.filter((x) => x.sport === name).map((x) => x.year).sort().join(' '), value: int(n), school: s }));
  }
  return q.s.map((s) => {
    const t = C.titles[s];
    const r = C.rankOf(s);
    return { rank: r ? `${r.tied ? 'T' : ''}${r.rank}` : '—', name: s, span: t ? `${t.male} men's · ${t.female} women's · ${Object.keys(t.sports).length} sports` : 'no titles', value: int(t?.total ?? 0), school: s };
  });
}
