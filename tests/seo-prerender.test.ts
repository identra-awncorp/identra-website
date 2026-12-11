import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { loadEnv } from 'vite';
import { SUPPORTED_LOCALES, demoScenarioPath, DEMO_SCENARIO_IDS } from '../src/types/routes';
import { DYNAMIC_FLOW_TRANSLATIONS } from '../src/translations/DynamicFlowPageTranslations';
import { INTERFACE_STUDIO_TRANSLATIONS } from '../src/translations/InterfaceStudioPageTranslations';

// Run after build:seo-renderer, before generating the production HTML files.
const { renderPage } = await import(pathToFileURL(resolve('dist-ssr/entry-seo.js')).href) as {
  renderPage: (path: string) => Promise<string>;
};
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

test('neutral root keeps crawlable English content and honors a saved locale in the browser', () => {
  const html = readFileSync(resolve('dist/index.html'), 'utf8');
  // External, not inline, so the Content-Security-Policy can stay at script-src 'self'.
  assert.ok(html.includes('<script id="identra-root-locale" src="/root-locale.js"></script>'));
  assert.match(readFileSync(resolve('dist/root-locale.js'), 'utf8'), /identra_lang[\s\S]*window\.location\.replace/);
  assert.ok(!html.includes('<meta http-equiv="refresh"'));
  assert.ok(html.includes('<meta name="robots" content="index, follow, max-image-preview:large" />'));
  assert.ok(html.includes('<link rel="canonical" href="https://identra.awncorp.vn/en" />'));
});

test('Blog source links can wrap without changing their text or destination', async () => {
  const html = await renderPage('/vi/blog-detail/tu-gdpr-den-ssi-vi-sao-chau-au-lai-muon-trao-quyen-kiem-soat-du-lieu-cho-nguoi-dung');
  assert.match(html, /<a[^>]*class="[^"]*\[overflow-wrap:anywhere\][^"]*"/);
  assert.ok(html.includes('https://commission.europa.eu/publications/obstacles-digital-single-market_en'));
});

for (const locale of SUPPORTED_LOCALES) {
  test(`${locale}: all Docs tabs and large lazy sections are inline without streaming scripts`, async () => {
    const html = await renderPage(`/${locale}/docs?tab=credential-issuance`);
    assert.equal((html.match(/data-docs-tab="/g) ?? []).length, 6);
    assert.equal((html.match(/data-docs-section=/g) ?? []).length, 31);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, 'Mounted Docs tabs must not duplicate IDs or break labels');
    assert.ok(html.includes('id="credential-issuance-lifecycle"'));
    assert.ok(html.includes('id="data-boundaries"'));
    assert.ok(!/<!--\$(?:!|\?)-->|<script\b|<template\b/.test(html));
    assert.match(html, /data-docs-tab="credential-issuance" class="contents"/);
  });
  test(`${locale}: collapsed product FAQs retain their complete answers`, async () => {
    for (const [view, copy] of [
      ['dynamic-flow', DYNAMIC_FLOW_TRANSLATIONS[locale]],
      ['interface-studio', INTERFACE_STUDIO_TRANSLATIONS[locale]],
    ] as const) {
      const html = await renderPage(`/${locale}/${view}`);
      for (const faq of Object.values(copy.faq.items)) {
        assert.ok(html.includes(escape(faq.answer)), `${view}: ${faq.question}`);
      }
      assert.match(html, /hidden=""[^>]*role="region"/);
    }
  });
  test(`${locale}: every demo scenario has a real link in initial HTML`, async () => {
    const html = await renderPage(`/${locale}/demo`);
    for (const scenario of DEMO_SCENARIO_IDS) {
      assert.ok(html.includes(`href="${demoScenarioPath(scenario, locale)}"`));
    }
  });
}

// The guided diploma demo's CertNet run exists only in a build with CertNet (VITE_CERTNET_*, read like Vite does).
const certnetBuild = Boolean(loadEnv('production', process.cwd(), 'VITE_CERTNET_').VITE_CERTNET_GATEWAY_URL?.trim());
for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: the guided demo's CertNet run ${certnetBuild ? 'is reached by its switch' : 'leaves no trace without CertNet'}`, async () => {
    const plain = await renderPage(`/${locale}/demo/diploma`);
    const asked = await renderPage(`/${locale}/demo/diploma?truong=certnet`);
    const hub = await renderPage(`/${locale}/demo`);
    assert.ok(!/certnet/i.test(hub), 'nothing of it on the hub');
    if (!certnetBuild) {
      assert.equal(asked, plain, 'the parameter is ignored');
      assert.ok(!/certnet|guided-run-switch|data-run=/i.test(plain));
      return;
    }
    // CertNet is the default run; ?truong=x509 opens the other, and both switch links name their run.
    const x509 = await renderPage(`/${locale}/demo/diploma?truong=x509`);
    assert.ok(plain.includes('data-testid="guided-run-switch"') && plain.includes('data-run="certnet"'));
    assert.ok(asked.includes('data-run="certnet"') && x509.includes('data-run="x509"'));
    for (const run of ['certnet', 'x509']) assert.ok(plain.includes('href="' + demoScenarioPath('diploma', locale) + '?truong=' + run + '"'), run);
  });
}

// The guided product demo: the samples signed through CertNet (SN-2026-100001..4) are the default of a build with
// CertNet, ?mau=x509 opens the X.509 ones (SN-2026-000001..4); without CertNet only the X.509 ones, no switch.
for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: the product demo ${certnetBuild ? 'opens the CertNet samples, ?mau=x509 the X.509 ones' : 'offers the X.509 samples only'}`, async () => {
    const path = demoScenarioPath('product-journey', locale);
    const plain = await renderPage(path);
    const asked = await renderPage(`${path}?mau=certnet`);
    const x509 = await renderPage(`${path}?mau=x509`);
    const serials = (html: string) => [...html.matchAll(/href="\/01\/09520123456788\/21\/([^"]+)"/g)].map((m) => m[1]);
    const X509_SERIALS = ['SN-2026-000001', 'SN-2026-000002', 'SN-2026-000003', 'SN-2026-000004'];
    if (!certnetBuild) {
      assert.equal(asked, plain, 'the parameter is ignored');
      assert.deepEqual(serials(plain), X509_SERIALS);
      assert.ok(!/certnet|product-journey-set-switch/i.test(plain.replace('data-samples="x509"', '')));
      return;
    }
    assert.ok(plain.includes('data-samples="certnet"') && plain.includes('data-testid="product-journey-set-switch"'));
    assert.deepEqual(serials(plain), ['SN-2026-100001', 'SN-2026-100002', 'SN-2026-100003', 'SN-2026-100004']);
    assert.deepEqual(serials(asked), serials(plain));
    assert.ok(x509.includes('data-samples="x509"'));
    assert.deepEqual(serials(x509), X509_SERIALS);
    for (const set of ['certnet', 'x509']) assert.ok(plain.includes(`href="${path}?mau=${set}"`), set);
  });
}
