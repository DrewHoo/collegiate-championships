// "Save image" and the footer's credit, as the prerender draws them. The page goes through Vite's SSR loader the way
// scripts/prerender.mjs loads it, so what's checked here is what dist/index.html carries. Run with `pnpm test`.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let vite, App, SaveImage, saveImageBeside, S;
before(async () => {
  vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'warn' });
  App = (await vite.ssrLoadModule('/src/ChampionshipGrid.jsx')).default;
  ({ SaveImage, saveImageBeside } = await vite.ssrLoadModule('/src/components/SaveImage.jsx'));
  S = await vite.ssrLoadModule('/src/lib/share.js');
});
after(() => vite?.close());

/** every "Save image" link in some HTML, as its href and download */
const attr = (a, name) => a.match(new RegExp(`${name}="([^"]*)"`))?.[1]?.replace(/&amp;/g, '&');
const buttons = (html) => [...html.matchAll(/<a class="save-image"[^>]*>/g)].map(([a]) => ({ href: attr(a, 'href'), download: attr(a, 'download') }));

test('the prerendered page has the lead\'s button as a plain link to the grid\'s card, with download', () => {
  const html = renderToString(React.createElement(App));
  const lead = html.match(/<p class="cg-lead">.*?<\/p>/s)?.[0] ?? '';
  assert.deepEqual(buttons(lead), [{ href: '/collegiate-championships/og-grid.png', download: 'collegiate-championships.png' }]);
});

test('the prerendered page, with nobody picked, has no button beside the picks', () => {
  // the picks' card only exists for a pick; with none, the lead's button is the only one
  const html = renderToString(React.createElement(App));
  assert.equal(buttons(html).length, 1);
  const picks = html.match(/<p class="cg-sentence">.*?<\/p>/s)?.[0] ?? '';
  assert.equal(buttons(picks).length, 0);
});

test('one button is on the screen: the lead\'s with nobody picked, the picks\' once a school is picked', () => {
  // Drew, 2026-11-30: two identical buttons a line apart said nothing about which hands over what
  assert.equal(saveImageBeside([]), 'lead');
  assert.equal(saveImageBeside(['Stanford']), 'picks');
  assert.equal(saveImageBeside(['Stanford', 'UCLA']), 'picks');
});

test('the picks\' button carries the picks, to the card their link unfurls as', () => {
  const html = renderToString(React.createElement(SaveImage, { q: { s: ['Stanford', 'North Carolina'] }, from: 'picks' }));
  assert.deepEqual(buttons(html), [{ href: '/collegiate-championships/share/og.png?s=Stanford&s=North+Carolina', download: 'collegiate-championships-stanford-north-carolina.png' }]);
});

test('an image is the grid\'s card with nobody picked and the worker\'s card of the picks otherwise', () => {
  assert.equal(S.imageOf({ s: [] }), '/collegiate-championships/og-grid.png');
  assert.equal(S.imageOf({ s: ['UCLA'] }), '/collegiate-championships/share/og.png?s=UCLA');
  // Copy link copies the page the image is of, never the image
  assert.equal(S.pageOf({ s: [] }), 'https://drewhoover.com/collegiate-championships/');
  assert.equal(S.pageOf({ s: ['UCLA', 'USC'] }), 'https://drewhoover.com/collegiate-championships/?s=UCLA&s=USC');
});

test('the footer says how to credit a number, and nothing else on the page asks', () => {
  const html = renderToString(React.createElement(App));
  const footer = html.match(/<footer class="cg-footer">.*?<\/footer>/s)?.[0] ?? '';
  assert.match(footer, /Using a number from this page\? Credit it as “Source: Collegiate Championships, drewhoover\.com\/collegiate-championships”\./);
  // Drew, 2026-11-30: the ask above the Method went, so the credit is asked once, as on Putting Up Numbers
  assert.equal(html.match(/Credit it as|please cite it/g)?.length, 1);
});
