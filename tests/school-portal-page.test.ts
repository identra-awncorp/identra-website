/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The sample university's sign-in page as it is prerendered: only the three public student accounts, and
// nothing of the registrar's account but one line saying it is for presenters (its password is private).
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { NoAppNote, SignInView } from '../src/components/SchoolPortalPage';
import { SIGNED_OUT, type AuthState } from '../src/identra/schoolPortalState';
import {
  SCHOOL_PORTAL_PAGE_TRANSLATIONS,
  SCHOOL_PORTAL_SAMPLE_ACCOUNTS,
  SCHOOL_PORTAL_SAMPLE_PASSWORD,
} from '../src/translations/SchoolPortalPageTranslations';

/** The dev stand-in's default registrar password (scripts/dev-identra-api.mjs); never part of the site. */
const DEV_REGISTRAR_PASSWORD = 'dev-registrar-only';

const render = (locale: 'vi' | 'en') => renderToStaticMarkup(createElement(
  MemoryRouter,
  null,
  createElement(SignInView, {
    state: SIGNED_OUT as Extract<AuthState, { status: 'signedOut' }>,
    onSubmit: () => undefined,
    copy: SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale],
    employerDemoPath: `/${locale}/demo/apply-job`,
    trialWalletPath: `/${locale}/demo/diploma`,
  }),
));

for (const locale of ['vi', 'en'] as const) {
  test(`sign-in (${locale}): the three student accounts with the public password, no registrar shortcut or password`, () => {
    const html = render(locale);
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];

    const shortcuts = [...html.matchAll(/data-testid="portal-sample-account-([^"]+)"/g)].map((match) => match[1]);
    assert.deepEqual(shortcuts, ['sv001', 'sv002', 'sv003']);
    assert.ok(!html.includes('phongdaotao'), 'the registrar account is not listed');
    assert.ok(!html.includes(DEV_REGISTRAR_PASSWORD), 'no registrar password');
    assert.ok(html.includes(SCHOOL_PORTAL_SAMPLE_PASSWORD), 'the public student password is shown');
    const escaped = (text: string) => text.replace(/'/g, '&#x27;');
    assert.ok(html.includes(escaped(copy.presenterNote)));
    assert.ok(html.includes(escaped(copy.sharedAccountsNote)), 'says the accounts are shared and each sign-in sees its own');

    // Nothing is prefilled: the form starts empty, whatever account a presenter means to use.
    const password = /<input[^>]*data-testid="portal-signin-password"[^>]*>/.exec(html)?.[0] ?? '';
    assert.match(password, /value=""/);
    assert.match(/<input[^>]*data-testid="portal-signin-username"[^>]*>/.exec(html)?.[0] ?? '', /value=""/);
  });
}

test('the website carries no registrar password and lists only student accounts', () => {
  assert.deepEqual([...SCHOOL_PORTAL_SAMPLE_ACCOUNTS], ['sv001', 'sv002', 'sv003']);
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)]));
  for (const file of files('src')) {
    const text = readFileSync(file, 'utf8');
    assert.ok(!text.includes(DEV_REGISTRAR_PASSWORD), `${file} must not contain the registrar's password`);
  }
});

// LG-27: while a code is live, the trial wallet link must not leave this page (leaving cancels the code).
for (const locale of ['vi', 'en'] as const) {
  test(`no-app note (${locale}): a live code keeps the page, the trial wallet opens in a new tab`, () => {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    const note = (keepCode: boolean) => renderToStaticMarkup(createElement(
      MemoryRouter,
      null,
      createElement(NoAppNote, { copy, trialWalletPath: `/${locale}/demo/diploma`, keepCode }),
    ));
    const live = note(true);
    const link = /<a [^>]*data-testid="portal-trial-wallet"[^>]*>/.exec(live)?.[0] ?? '';
    assert.match(link, /target="_blank"/);
    assert.match(link, /rel="noopener"/);
    assert.match(link, new RegExp(`href="/${locale}/demo/diploma"`));
    assert.ok(live.includes(copy.noAppNewTab));
    const idle = note(false);
    assert.ok(!/target="_blank"/.test(idle) && !idle.includes(copy.noAppNewTab), 'no live code: the ordinary in-page link');
  });
}

// UX-021 / UX-041 / UX-022
test('the revoked notice does not call the issue time the revoke time; the registrar has its own header name', () => {
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi.revokedAnnouncement, 'Đã thu hồi bằng (cấp lúc {time}).');
  assert.ok(SCHOOL_PORTAL_PAGE_TRANSLATIONS.en.revokedAnnouncement.includes('issued at {time}'));
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi.registrarPortalName, 'Cổng phòng đào tạo');
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.en.registrarPortalName, 'Registrar portal');
  const source = readFileSync('src/components/SchoolPortalPage.tsx', 'utf8');
  assert.match(source, /role === 'registrar' \? copy\.registrarPortalName : copy\.portalName/);
  // The confirm dialog names the very diploma: student code, issue time and short id, not only the name.
  const subtitle = source.slice(source.indexOf('subtitle={('), source.indexOf('body={(', source.indexOf('subtitle={(')));
  assert.ok(subtitle.includes('studentCode') && subtitle.includes('copy.issuedAtTime') && subtitle.includes('shortCredentialId'));
});

test('a revoked diploma of a school on CertNet says where CertNet stands, in both languages: pending and failed in amber and never "revoked"', async () => {
  const { StatusPill, RevokedHint } = await import('../src/components/SchoolPortalPage');
  const { SCHOOL_PORTAL_PAGE_TRANSLATIONS: P } = await import('../src/translations/SchoolPortalPageTranslations');
  const html = (element: Parameters<typeof renderToStaticMarkup>[0]) => renderToStaticMarkup(element).replaceAll('&#x27;', "'");
  for (const locale of ['vi', 'en'] as const) {
    const copy = P[locale];
    const pill = (certnet?: 'pending' | 'confirmed' | 'failed' | null) => html(createElement(StatusPill, { item: { status: 'revoked', ...(certnet !== undefined && { certnet }) }, copy }));
    const hint = (certnet?: 'pending' | 'confirmed' | 'failed' | null) => html(createElement(RevokedHint, { item: { status: 'revoked', ...(certnet !== undefined && { certnet }) }, copy }));
    assert.ok(pill().includes(copy.statusLabels.revoked) && pill().includes('rose'), `${locale}: X.509 unchanged`);
    assert.ok(hint().includes(copy.revokedHint));
    for (const waiting of ['pending', 'failed', null] as const) {
      const state = waiting ?? 'pending';
      assert.ok(pill(waiting).includes(copy.certnetRevocation[state]) && pill(waiting).includes('amber') && !pill(waiting).includes('rose'), `${locale}/${waiting}`);
      assert.ok(!pill(waiting).includes(`>${copy.statusLabels.revoked}<`) && !pill(waiting).includes(copy.certnetRevocation.confirmed), `${locale}/${waiting}: never the revoked state`);
      assert.ok(hint(waiting).includes(copy.certnetRevocationHints[state]) && !hint(waiting).includes(copy.revokedHint), `${locale}/${waiting}: not "the next check will refuse it"`);
    }
    assert.ok(pill('confirmed').includes(copy.certnetRevocation.confirmed) && pill('confirmed').includes('rose'));
    assert.ok(hint('confirmed').includes(copy.revokedHint));
  }
  assert.equal(P.vi.certnetRevocation.pending, 'Đã ghi thu hồi, đang chờ CertNet xác nhận');
  assert.equal(P.vi.certnetRevocation.confirmed, 'Đã thu hồi (CertNet đã xác nhận)');
  assert.equal(P.vi.certnetRevocation.failed, 'Chưa ghi được lên CertNet');
  for (const locale of ['vi', 'en'] as const) {
    for (const text of [P[locale].certnetRevocation.pending, P[locale].certnetRevocation.failed, ...Object.values(P[locale].certnetRevocationHints)]) {
      assert.ok(!/^(Đã thu hồi|Revoked)\b/.test(text), `${locale}: ${text}`);
    }
  }
});
