/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// UX-005 / UX-006 / UX-042: text contrast and tap targets that axe flagged must not come back.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (file: string) => readFileSync(`src/components/${file}`, 'utf8');
const footer = read('Footer.tsx');
const applyJob = read('demo/ApplyJobDemoPage.tsx');
const flowGraph = read('demo/IdentityFlowGraph.tsx');
const diploma = read('demo/DiplomaGuidedDemoPage.tsx');

// A slate-400 class on a line that sizes an icon or glyph (h-N w-N) is decoration, not text.
const slate400Text = (source: string) =>
  source.split('\n').filter((line) => line.includes('text-slate-400') && !/\b[hw]-[\d.]+\b/.test(line));

test('footer: #354CE1 background, no indigo-200 text, links at least 24 px high', () => {
  assert.match(footer, /<footer className="bg-\[#354CE1\]/);
  assert.doesNotMatch(footer, /text-indigo-200/);
  assert.match(footer, /inline-block py-1\.5 hover:text-white transition underline/);
  assert.match(footer, /inline-block min-h-6 py-1 hover:text-white transition"/);
});

test('apply-job demo page: no text under 10 px, no slate-400 / amber-500 / amber-600 text', () => {
  for (const [name, source] of [['ApplyJobDemoPage', applyJob], ['IdentityFlowGraph', flowGraph]]) {
    assert.doesNotMatch(source, /text-\[(?:[0-9]|9\.5)px\]/, `${name} has text under 10 px`);
    assert.deepEqual(slate400Text(source), [], `${name} has slate-400 text`);
    assert.doesNotMatch(source, /text-amber-[56]00/, `${name} has amber-500/600`);
  }
});

test('apply-job demo page: back, QR and reset controls have a usable hit area', () => {
  assert.match(applyJob, /min-h-6 items-center gap-2 py-1 text-slate-600/);
  assert.match(applyJob, /className="min-h-11 px-3\.5 py-2 [^"]*"\s*>\s*<QrCode/);
  assert.match(applyJob, /className="min-h-11 px-4 py-2 bg-slate-100[^"]*"\s*>\s*\{t\.resetDemo\}/);
});

test('guided demo: the not-yet step strip is not faded, apiText has no break-words (UX-042)', () => {
  assert.doesNotMatch(diploma, /opacity-70/);
  assert.match(diploma, /^const apiText = '\[overflow-wrap:anywhere\]';$/m);
});

test('UX-005: the apply-job page writes success text in emerald-700 (emerald-600 is 3.8:1 on white), and its three status cells keep their values on one line', () => {
  const src = readFileSync(new URL('../src/components/demo/ApplyJobDemoPage.tsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /text-emerald-600/);
  const strip = src.slice(src.indexOf('Dynamic Risk Engine Header metrics'), src.indexOf('Dynamic Risk Engine Header metrics') + 1600);
  assert.equal((strip.match(/flex flex-col justify-between/g) ?? []).length, 3);
});
