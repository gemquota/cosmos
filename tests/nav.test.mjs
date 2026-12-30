// Card 50 M1 navigation-consolidation static checks for root index.html.
// No existing root test command (package.json has no test script); run:
//   node --test tests/nav.test.mjs
// Static only: 390px/Moto rendering remains owed, not claimed here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const tabs = [...html.matchAll(/<button class="tab[^"]*" data-t="(\w+)"([^>]*)>/g)];

test('exactly four primary destinations, one initially active', () => {
  assert.deepEqual(tabs.map((m) => m[1]), ['space', 'mykb', 'rsis3', 'fusion']);
  assert.equal(tabs.filter((m) => m[0].includes('tab on')).length, 1);
  assert.equal(tabs.filter((m) => m[2].includes('aria-current="page"')).length, 1);
  assert.match(html, /<nav id="tabs" aria-label="Components">/);
});

test('active state syncs accessibly and not by colour alone', () => {
  assert.match(html, /setAttribute\('aria-current','page'\)/);
  assert.match(html, /removeAttribute\('aria-current'\)/);
  assert.match(html, /\.tab\.on\{[^}]*text-decoration:underline/);
  assert.match(html, /hashchange/);
  assert.match(html, /popstate/);
});

test('inactive panes are hidden from AT and inert', () => {
  assert.match(html, /setAttribute\('aria-hidden'/);
  assert.match(html, /pn\.inert=!active/);
});

test('touch targets and focus visibility', () => {
  assert.match(html, /\.tab\{[^}]*min-height:44px/);
  assert.match(html, /\.edge\{[^}]*width:44px/);
  assert.match(html, /\.tab:focus-visible/);
  assert.match(html, /@media \(max-width:640px\)/);
});

test('prev/next name their destination; arrows ignore form fields', () => {
  assert.match(html, /'Previous: '\+names\[/);
  assert.match(html, /'Next: '\+names\[/);
  assert.match(html, /INPUT\|SELECT\|TEXTAREA/);
});

test('existing routes/panes preserved', () => {
  for (const d of ['space', 'mykb', 'rsis3', 'fusion'])
    assert.match(html, new RegExp(`data-pane="${d}"`));
  assert.match(html, /components\/space\/web\/index\.html\?embed=cosmos/);
  assert.match(html, /components\/mykb\/index\.html\?embed=cosmos/);
  assert.match(html, /components\/rsis3\/dashboard\/rsis3\.html\?embed=cosmos/);
});
