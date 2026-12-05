/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Every verification code has a plain-language sentence in every locale; nothing falls through to a raw code.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { SessionResult } from '@identra/sdk-client';
import { ErrorCodes } from '@identra/sdk-core';
import { ApplyJobVerifierResult } from '../src/components/demo/ApplyJobVerifierDialog';
import IdentraWalletLink from '../src/components/IdentraWalletLink';
import {
  ALL_ERROR_CODES,
  KNOWN_CHECK_IDS,
  toCheckRows,
  type FailureReasonKey,
} from '../src/identra/verifierSession';
import { APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS } from '../src/translations/demo/ApplyJobVerifierDialogTranslations';
import { DEMO_WALLET_PANEL_TRANSLATIONS } from '../src/translations/demo/DemoWalletPanelTranslations';
import { DIPLOMA_GUIDED_DEMO_PAGE_TRANSLATIONS } from '../src/translations/demo/DiplomaGuidedDemoPageTranslations';
import { PRODUCT_JOURNEY_DEMO_PAGE_TRANSLATIONS } from '../src/translations/demo/ProductJourneyDemoPageTranslations';
import { FOOTER_SECTIONS, FOOTER_TRANSLATIONS } from '../src/translations/FooterTranslations';
import { HEADER_COPY_KEYS, MENU_TRANSLATIONS } from '../src/translations/HeaderTranslations';
import { IDENTRA_ORGANISATION_NAME_TRANSLATIONS } from '../src/translations/IdentraOrganisationNameTranslations';
import { PRODUCT_PAGE_TRANSLATIONS } from '../src/translations/ProductPageTranslations';
import { SCHOOL_PORTAL_PAGE_TRANSLATIONS } from '../src/translations/SchoolPortalPageTranslations';

const LOCALES = ['vi', 'en', 'es', 'ja', 'de'] as const;
const JARGON = /SD-JWT|x5c|nonce|DCQL|KB-JWT|status list|DID\b|JWT|holder binding|disclosure/i;

test('the website knows exactly the codes the SDK exports', () => {
  assert.deepEqual([...ALL_ERROR_CODES].sort(), Object.values(ErrorCodes).sort());
});

for (const locale of LOCALES) {
  test(`${locale}: every code has its own sentence, never the code itself`, () => {
    const reasons = APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale].reasons;
    // The page's own keys: the CertNet path's issuer_trust codes, which mean CertNet there, not Identra's list.
    const keys: FailureReasonKey[] = [...ALL_ERROR_CODES, 'CERTNET_ISSUER_NOT_TRUSTED', 'CERTNET_REGISTRY_UNAVAILABLE', 'UNKNOWN'];
    assert.deepEqual(Object.keys(reasons).sort(), [...keys].sort());
    for (const key of keys) {
      const sentence = reasons[key];
      assert.ok(sentence.trim().length > 10, `${locale}.${key} is empty`);
      assert.ok(!sentence.includes(key), `${locale}.${key} shows the raw code`);
      assert.ok(!/[A-Z]{2,}_[A-Z]{2,}/.test(sentence), `${locale}.${key} contains a code-like token`);
    }
  });

  test(`${locale}: check labels and failure reasons avoid technical jargon`, () => {
    const copy = APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale];
    for (const text of [...Object.values(copy.reasons), ...Object.values(copy.checks)]) {
      assert.ok(!JARGON.test(text), `${locale}: "${text}"`);
    }
    for (const id of KNOWN_CHECK_IDS) assert.ok(copy.checks[id].length > 0, `${locale}: label for ${id}`);
    assert.ok(copy.checks.other.length > 0);
  });
}

test('check labels read correctly under a tick and under a cross (no "not revoked" wording)', () => {
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.checks.status, 'Tình trạng thu hồi, tạm dừng');
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.checks.issuer_trust, 'Nơi cấp có trong danh sách được Identra công nhận');
  for (const locale of LOCALES) {
    assert.ok(!/chưa|not revoked|noch nicht|未/.test(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale].checks.status), locale);
  }
});

test('the Vietnamese sentence for a revoked diploma is the agreed one', () => {
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.reasons.REVOKED, 'Bằng này đã bị nơi cấp thu hồi.');
});

test('check rows: passed, failed with a reason from the code, skipped, unknown ids and codes', () => {
  const rows = toCheckRows({
    checks: [
      { id: 'structure', ok: true, code: null },
      { id: 'issuer_trust', ok: true, code: null },
      { id: 'status', ok: false, code: 'REVOKED' },
      { id: 'holder_binding', ok: false, code: 'SKIPPED', skipped: true },
      // Well-formed values a newer server might send.
      { id: 'future_check' as never, ok: false, code: 'BRAND_NEW_CODE' as never },
    ],
  });
  assert.deepEqual(rows, [
    { labelKey: 'structure', outcome: 'passed', reasonKey: null },
    { labelKey: 'issuer_trust', outcome: 'passed', reasonKey: null },
    { labelKey: 'status', outcome: 'failed', reasonKey: 'REVOKED' },
    { labelKey: 'holder_binding', outcome: 'skipped', reasonKey: null },
    { labelKey: 'other', outcome: 'failed', reasonKey: 'UNKNOWN' },
  ]);
});

// ---- Result screens of the employer dialog (LG-01, LG-17, LG-18/LG-29, LG-32) ----------------------------------

const render = (result: SessionResult, locale: typeof LOCALES[number] = 'vi') =>
  renderToStaticMarkup(createElement(ApplyJobVerifierResult, { result, copy: APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale], language: locale, verifierName: 'Nhà tuyển dụng mẫu (DEMO)' }));
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').replace(/&#x27;/g, '\'');
const verifiedAt = '2026-11-19T01:00:00.000Z';
const allOk = (['structure', 'algorithm', 'certificate_chain', 'signature', 'validity_time', 'credential_type', 'issuer_trust', 'status', 'holder_binding'] as const).map((id) => ({ id, ok: true, code: null }));

test('LG-01: a locked code reads as a problem of the code, with no diploma verdict and no list of steps', () => {
  const html = render({ ok: false, checks: [{ id: 'holder_binding', ok: false, code: 'TOO_MANY_ATTEMPTS' }], verifiedAt });
  const shown = text(html);
  assert.ok(shown.includes('Mã này không dùng được nữa'));
  assert.ok(shown.includes('Trang đã nhận quá nhiều câu trả lời không hợp lệ cho mã này, nên mã bị khóa. Bằng của bạn chưa được kiểm. Hãy tạo mã mới.'));
  for (const forbidden of ['Không xác nhận được bằng này', 'Bằng này không dùng được cho hồ sơ', 'Đã nhập sai quá nhiều lần', 'Các bước kiểm tra', 'Kết quả kiểm tra']) {
    assert.ok(!shown.includes(forbidden), forbidden);
  }
  // Every language has the sentences.
  for (const locale of LOCALES) assert.ok(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale].lockedBody.length > 20, locale);
});

test('LG-17: a verified result asks the employer to match the name with the applicant', () => {
  const html = render({ ok: true, checks: allOk, claims: { ho_ten: 'Nguyễn Minh Mẫu', nganh: 'Công nghệ thông tin' }, issuer: { maToChuc: 'VATVN-0123456789', ten: 'Trường Mẫu' }, verifiedAt });
  assert.ok(text(html).includes('Hãy đối chiếu họ tên này với người đang ứng tuyển.'));
  // A failure shows no name and no hint.
  const failed = render({ ok: false, checks: allOk.map((c) => (c.id === 'status' ? { id: 'status' as const, ok: false, code: 'REVOKED' as never } : c)), verifiedAt });
  assert.ok(!text(failed).includes('đối chiếu'));
});

test('LG-18/LG-29: the "scanned" waiting sentence is neutral in every language: it does not claim a wallet opened it', () => {
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.statusRetrieved, 'Mã đã được quét. Đang chờ câu trả lời từ điện thoại của người ứng tuyển.');
  assert.ok(!/Ví đã mở yêu cầu/.test(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.statusRetrieved));
  assert.ok(!/opened the request|abrió la solicitud|開きました|geöffnet/.test(LOCALES.map((l) => APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[l].statusRetrieved).join(' ')));
});

test('LG-32: a suspension or an unrecognised issuer is not worded as the final word on the diploma', () => {
  const failedWith = (id: 'status' | 'issuer_trust', code: string): SessionResult => ({ ok: false, checks: allOk.map((c) => (c.id === id ? { id, ok: false, code: code as never } : c)), verifiedAt });
  const suspended = text(render(failedWith('status', 'SUSPENDED')));
  assert.ok(suspended.includes('Lúc này bằng này chưa dùng được cho hồ sơ (nơi cấp đang tạm dừng bằng). Bạn vẫn có thể tự điền hồ sơ.'));
  const untrusted = text(render(failedWith('issuer_trust', 'ISSUER_NOT_TRUSTED')));
  assert.ok(untrusted.includes('Lúc này bằng này chưa dùng được cho hồ sơ (nơi cấp chưa được công nhận). Bạn vẫn có thể tự điền hồ sơ.'));
  // A revoked diploma stays final.
  const revoked = text(render(failedWith('status', 'REVOKED')));
  assert.ok(revoked.includes('Bằng này không dùng được cho hồ sơ. Bạn vẫn có thể tự điền hồ sơ.'));
});

test('LG-14, LG-04, LG-22: the decline, new-code and phone sentences are the agreed ones in Vietnamese and exist in every language', () => {
  const vi = APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi;
  assert.equal(vi.declinedTitle, 'Người ứng tuyển đã từ chối chia sẻ');
  assert.equal(vi.declinedBody, 'Điện thoại đã quét mã này trả lời là không chia sẻ. Chưa có bằng nào được kiểm. Nếu người ứng tuyển chưa từ chối, hãy tạo mã mới.');
  assert.equal(vi.newCodeNote, 'Nếu điện thoại đã quét mã cũ, kết quả vẫn sẽ hiện ở đây.');
  assert.equal(vi.touchNoApp, 'Trên điện thoại này: bấm Mở trong ví Identra nếu đã cài ứng dụng, hoặc dùng ví thử trên web.');
  for (const locale of LOCALES) {
    const copy = APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale];
    // A decline says nothing about a diploma: never the words of an invalid diploma.
    assert.ok(copy.declinedTitle.length > 5 && copy.declinedBody.length > 20 && copy.newCodeNote.length > 10 && copy.touchNoApp.length > 20, locale);
    assert.notEqual(copy.declinedBody, copy.failedFinalHint, locale);
  }
});

test('LG-33: the wallet link is not printed as text; the open and copy buttons stay, and a data attribute carries the link', () => {
  const href = 'openid4vp://?client_id=x509_hash%3AAAAA&request_uri=https%3A%2F%2Fapi.example%2Foid4vp%2Frequest%2Fabc';
  const html = renderToStaticMarkup(createElement(IdentraWalletLink, { href, openLabel: 'Mở trong ví Identra', linkLabel: 'Liên kết yêu cầu', copyLabel: 'Sao chép liên kết', copiedLabel: 'Đã sao chép liên kết', emphasizeOpen: true }));
  const shown = text(html);
  assert.ok(!shown.includes('openid4vp') && !shown.includes('client_id'), 'the raw link is not on screen');
  assert.ok(shown.includes('Mở trong ví Identra') && shown.includes('Sao chép liên kết'));
  assert.ok(html.includes('data-wallet-link="openid4vp://?client_id=x509_hash%3AAAAA'), 'a stable attribute carries it');
});

// ---- UX-004: one name for one thing (docs: awncorp/tmp/uiux-triage/THUAT-NGU.md) -------------------------------------

test('UX-004: the Vietnamese demo copy keeps one name per thing; the footer names a page as the menu does', () => {
  const strings = (value: unknown): string[] => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(strings) : []);
  const viCopy = [
    APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi, DEMO_WALLET_PANEL_TRANSLATIONS.vi, DIPLOMA_GUIDED_DEMO_PAGE_TRANSLATIONS.vi,
    SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi, PRODUCT_PAGE_TRANSLATIONS.vi, PRODUCT_JOURNEY_DEMO_PAGE_TRANSLATIONS.vi,
  ].flatMap(strings);
  // Retired names: "tạm ngưng" (is "tạm dừng"), Identra does not confirm for the issuer, "Đã bị thu hồi" (is "Đã thu hồi"),
  // "bên yêu cầu" (is "bên kiểm tra"), "Nơi gửi"/"Ai ký" (is "Máy chủ gửi"/"Nơi cấp"), "chặng" (is "công đoạn"), "Gửi lại" (is "Chia sẻ lại").
  for (const retired of [/tạm ngưng/i, /Đã được Identra xác nhận/, /Đã bị thu hồi/, /Không qua kiểm tra/, /[Bb]ên yêu cầu/, /Nơi gửi/, /Ai ký/, /chặng/, /Gửi lại/, /Bỏ qua/, /Chưa kiểm được/]) {
    assert.deepEqual(viCopy.filter((sentence) => retired.test(sentence)), [], String(retired));
  }
  // The same line carries the same name in the summary and in the list of steps: "not checked" is one string per language.
  for (const locale of LOCALES) {
    const copy = APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS[locale];
    assert.equal(copy.checkSkipped, copy.groupNotChecked, locale);
    assert.ok(copy.subtitle.includes(IDENTRA_ORGANISATION_NAME_TRANSLATIONS[locale]['VATVN-0100000005']), `${locale}: the sample verifier is named by the trust list's name`);
  }
  for (const locale of ['vi', 'en'] as const) {
    assert.equal(DIPLOMA_GUIDED_DEMO_PAGE_TRANSLATIONS[locale].employerName, IDENTRA_ORGANISATION_NAME_TRANSLATIONS[locale]['VATVN-0100000005'], locale);
  }
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.failedTitle, 'Bằng này không hợp lệ');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.statuses.suspended, 'Đang tạm dừng');
  // Footer link = menu entry for the same page, in every language (the overview link is the section's own, not a menu entry).
  const menuKey: Record<string, string> = { aboutUs: 'about', contactUs: 'contact', kyb: 'knowYourBusinessKyb' };
  const headerKeys = HEADER_COPY_KEYS as Record<string, string>;
  const differing: string[] = [];
  for (const section of FOOTER_SECTIONS) {
    for (const link of section.links) {
      if (link.key === 'platformOverview') continue;
      const menuLabel = headerKeys[menuKey[link.key] ?? link.key];
      assert.ok(menuLabel, `the menu has an entry for the footer link ${link.key}`);
      for (const locale of LOCALES) {
        if (FOOTER_TRANSLATIONS[locale][link.key] !== MENU_TRANSLATIONS[locale][menuLabel]) differing.push(`${locale}/${link.key}`);
      }
    }
  }
  assert.deepEqual(differing, []);
});

test('UX-004: a row the service did not answer for reads "could not check", a step not run reads "not checked" (two names, two meanings)', async () => {
  const { readFileSync } = await import('node:fs');
  for (const [lang, copy] of Object.entries(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS)) {
    assert.notEqual(copy.groupCouldNotCheck, copy.groupNotChecked, lang);
  }
  assert.equal(APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS.vi.groupCouldNotCheck, 'Chưa kiểm tra được');
  const src = readFileSync(new URL('../src/components/demo/ApplyJobVerifierDialog.tsx', import.meta.url), 'utf8');
  assert.match(src, /unchecked \? copy\.groupCouldNotCheck/);
  assert.match(src, /group\.outcome === 'unchecked' \? copy\.groupCouldNotCheck/);
});
