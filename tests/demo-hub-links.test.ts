/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// UX-024: the header's "Bắt đầu" leads to the demos, and the demo hub links the sample school portal right under its title.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import ListDemoPage from '../src/components/ListDemoPage';
import { LanguageProvider } from '../src/context/LanguageContext';

const render = (path: string) => renderToStaticMarkup(createElement(
  MemoryRouter, { initialEntries: [path] },
  createElement(LanguageProvider, null, createElement(ListDemoPage, { onBackToLanding: () => {} })),
));

test('the hub links the sample school portal between the title and the first button, in both languages', () => {
  for (const [path, label] of [['/vi/demo', 'Cổng trường mẫu'], ['/en/demo', 'Sample university portal']] as const) {
    const html = render(path);
    const link = html.indexOf('data-testid="demo-hub-school-portal"');
    assert.ok(link > html.indexOf('</h1>') && link < html.indexOf('data-testid="demo-hub-start-guided"'), path);
    assert.match(html, new RegExp(`href="${path.slice(0, 3)}/school-portal"[^>]*data-testid="demo-hub-school-portal"|data-testid="demo-hub-school-portal"[^>]*href="${path.slice(0, 3)}/school-portal"`));
    assert.ok(html.slice(link, link + 600).includes(label), path);
  }
});

test('"Bắt đầu" in the header opens the demos, not the documentation', () => {
  const source = readFileSync('src/components/Header.tsx', 'utf8');
  const handler = source.slice(source.indexOf('const handleGettingStartedClick'), source.indexOf('const handleSolutionsItemClick'));
  assert.ok(handler.includes("onViewChange('demo')") && !handler.includes("'docs'"));
});
