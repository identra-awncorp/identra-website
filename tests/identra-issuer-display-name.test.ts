/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// ADR-0020 decision 13 on the site: the name the recognising body wrote on CertNet for a did:certnet issuer is the
// primary line wherever that issuer's identity is shown (the employer's result, the wallet after receipt, a
// document's detail, the sharing screen, a re-check), always with the COMPLETE identifier and one line saying who
// wrote it; no name means exactly the identifier alone. Never a name for a failed result or a failed document,
// never one taken from the issuer's own metadata or the credential, never markup, never a remembered name: the
// wallet shows only what the lookup made for the screen returned, and says so while it waits.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DID_PRESENTATION_CHECK_IDS, type SessionResult } from '@identra/sdk-client';
import type { AcceptFailure, CredentialDetails, CredentialSummary, ResolvedOffer, ResolvedPresentation } from '@identra/sdk-app';
import { ApplyJobVerifierResult } from '../src/components/demo/ApplyJobVerifierDialog';
import { IssuerLine, RequestConsent, SavedIssuer, SlowNote } from '../src/components/demo/DemoWalletPanel';
import {
  acceptProblemFor,
  checkNoteFor,
  consentView,
  createWalletController,
  issuerView,
  walletReducer,
  WALLET_HOME,
  WALLET_PROBLEMS,
  type WalletLike,
  type WalletScreen,
} from '../src/identra/demoWalletModel';
import { certNetIssuerName, isFinalFailure, toCheckRows } from '../src/identra/verifierSession';
import { APPLY_JOB_VERIFIER_DIALOG_TRANSLATIONS as T } from '../src/translations/demo/ApplyJobVerifierDialogTranslations';
import { DEMO_WALLET_PANEL_TRANSLATIONS as W } from '../src/translations/demo/DemoWalletPanelTranslations';
import { DIPLOMA_GUIDED_DEMO_PAGE_TRANSLATIONS as G } from '../src/translations/demo/DiplomaGuidedDemoPageTranslations';
import { X509_CASES } from './fixtures/verifier-results/x509-cases';

const LOCALES = ['vi', 'en', 'es', 'ja', 'de'] as const;
const DID = 'did:certnet:testnet:7Hk2XaQ9mLp3Rt8vWz4bNc6dEf';
const NAME = 'Trường Đại học Bách khoa Mẫu';
const VCT = 'https://identra.awncorp.vn/vct/bang-tot-nghiep/v1';
const verifiedAt = '2026-12-04T01:00:00.000Z';

/** What a visitor reads: the text, without tags and attributes, with the page's escapes undone. */
const textOf = (html: string) => html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&');
const squash = (text: string) => text.replace(/\s+/g, ' ').trim();

// ---- The employer's result ---------------------------------------------------------------------------

const success = (extra: Record<string, unknown> = {}): SessionResult => ({
  ok: true,
  checks: DID_PRESENTATION_CHECK_IDS.map((id) => ({ id, ok: true, code: null })),
  claims: { ho_ten: 'Nguyễn Minh Mẫu', nganh: 'Công nghệ thông tin' },
  trustPath: 'did',
  issuerDid: DID,
  verifiedAt,
  ...extra,
});
const failure = (id: string, code: string, extra: Record<string, unknown> = {}): SessionResult => {
  const index = DID_PRESENTATION_CHECK_IDS.indexOf(id as never);
  return {
    ok: false,
    checks: DID_PRESENTATION_CHECK_IDS.map((checkId, i) => (
      i < index ? { id: checkId, ok: true, code: null }
        : i === index ? { id: checkId, ok: false, code: code as never }
          : { id: checkId, ok: false, code: 'SKIPPED' as const, skipped: true })),
    verifiedAt,
    ...extra,
  } as SessionResult;
};
const employer = (result: SessionResult, locale: typeof LOCALES[number] = 'vi') =>
  renderToStaticMarkup(createElement(ApplyJobVerifierResult, { result, copy: T[locale], language: locale, verifierName: 'Nhà tuyển dụng mẫu (DEMO)' }));
const employer2 = (result: SessionResult, props: Record<string, unknown>) =>
  renderToStaticMarkup(createElement(ApplyJobVerifierResult, { result, copy: T.vi, language: 'vi', verifierName: 'Nhà tuyển dụng mẫu (DEMO)', ...props }));
const issuerBlock = (html: string) => html.match(/data-testid="verifier-issuer-certnet"[\s\S]*?<\/dd>/)?.[0] ?? '';

test('employer: a name is the primary line, with the complete DID in the same place and one line saying who wrote it, in every language', () => {
  for (const locale of LOCALES) {
    const html = employer(success({ issuerDisplayName: NAME }), locale);
    const block = issuerBlock(html);
    const text = squash(textOf(block));
    assert.ok(text.includes(NAME), `${locale}: the name`);
    assert.ok(text.includes(DID), `${locale}: the complete DID, in the same block`);
    assert.ok(text.indexOf(NAME) < text.indexOf(DID), `${locale}: the name comes first`);
    assert.ok(text.includes(T[locale].issuerNamedNote), `${locale}: says the recognising body wrote it on CertNet`);
    assert.ok(!text.includes(T[locale].issuerIdNote), `${locale}: no "CertNet records no name"`);
    assert.match(block, new RegExp(`data-did="${DID}"`));
    assert.ok(!text.includes('…'), `${locale}: nothing cut`);
    // The signer row still names the complete DID.
    assert.ok(textOf(html.match(/data-group="signer"[\s\S]*?<\/li>/)![0]).includes(DID), `${locale}: signer row`);
  }
});

test('employer: the "Check on CertNet" links only for an issuer DID of the network of this build', () => {
  const links = (did: string, network: string) => employer2(success({ issuerDid: did }), { certnetNetwork: network, certnetGatewayUrl: 'https://api-certnet.awncorp.vn' });
  assert.match(links(DID, 'testnet'), /data-testid="certnet-record-links"/);
  assert.match(links(DID, 'testnet'), /vcType=https%3A%2F%2Fidentra\.awncorp\.vn%2Fvct%2Fbang-tot-nghiep%2Fv1/, 'the diploma type by default');
  assert.doesNotMatch(links(DID, 'mainnet'), /certnet-record-links/);
  assert.doesNotMatch(links(DID.replace(':testnet:', ':local:'), 'testnet'), /certnet-record-links/);
  assert.match(employer2(success(), { certnetNetwork: 'testnet', certnetGatewayUrl: 'https://api-certnet.awncorp.vn', vcType: 'urn:other' }), /vcType=urn%3Aother/);
  // The block names itself by its visible heading, not by a second copy of its text.
  const html = links(DID, 'testnet');
  const id = html.match(/<section aria-labelledby="([^"]+)" class="[^"]*" data-testid="certnet-record-links"/)?.[1];
  assert.ok(id && html.includes(`<p id="${id}"`), html.slice(0, 300));
  assert.doesNotMatch(html, /<section aria-label="[^"]*"[^>]*certnet-record-links/);
});

test('employer: no name (null, absent, or one the rules refuse) is exactly the DID alone, with today\'s note', () => {
  const alone = employer(success());
  assert.equal(employer(success({ issuerDisplayName: null })), alone, 'null reads as absent');
  for (const bad of ['', '   ', 'Tên\u202Eđảo', 'Tên\u200Bẩn', 'Tên\u2060ẩn', 'x'.repeat(121), 42, {}, ['a']]) {
    assert.equal(employer(success({ issuerDisplayName: bad })), alone, `refused: ${JSON.stringify(bad)}`);
  }
  assert.ok(!alone.includes('issuer-display-name'));
  for (const locale of LOCALES) assert.ok(textOf(employer(success(), locale)).includes(T[locale].issuerIdNote), locale);
});

test('a name the SDK\'s rule would change (spaces around it, another Unicode form) or refuse (direction marks) is not shown, not even tidied up: the identifier stands alone', () => {
  const alone = employer(success());
  const changed = [` ${NAME}`, `${NAME} `, `\u00a0${NAME}`, NAME.normalize('NFD')];
  const refused = [`${NAME}\u202E`, `\u200F${NAME}`, `${NAME}\u2066x\u2069`];
  assert.ok(changed.every((name) => name !== NAME), 'each differs from the clean name');
  for (const bad of [...changed, ...refused]) {
    const shown = JSON.stringify(bad);
    assert.equal(certNetIssuerName(bad), null, shown);
    assert.equal(employer(success({ issuerDisplayName: bad })), alone, `employer: ${shown}`);
    assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: bad, status: 'valid' }), { trustPath: 'did', did: DID }, `wallet: ${shown}`);
  }
  assert.equal(certNetIssuerName(NAME), NAME, 'the clean name itself still is');
});

test('employer: a failed result never shows a name, whatever it carries; an X.509 result never shows one', () => {
  const failures = [
    failure('issuer_trust', 'ISSUER_NOT_TRUSTED', { issuerDisplayName: NAME, issuerDid: DID }),
    failure('issuer_trust', 'TRUST_LIST_UNAVAILABLE', { issuerDisplayName: NAME, issuerDid: DID }),
    failure('status', 'REVOKED', { issuerDisplayName: NAME, issuerDid: DID, trustPath: 'did' }),
    failure('signature', 'SIGNATURE_INVALID', { issuerDisplayName: NAME, issuerDid: DID, trustPath: 'did' }),
  ];
  for (const result of failures) {
    const html = employer(result);
    assert.ok(!html.includes(NAME), `${result.checks.find((c) => !c.ok)?.code}: no name`);
    assert.ok(!html.includes('issuer-display-name') && !html.includes(DID), 'no issuer at all');
  }
  for (const [name, result] of Object.entries(X509_CASES)) {
    assert.ok(!employer({ ...result, issuerDisplayName: NAME } as SessionResult).includes(NAME), `x509/${name}`);
  }
});

test('employer: the name is text, never markup; a 120-character name is shown whole and wraps, as does an unbroken one', () => {
  const hostile = '<img src=x onerror=alert(1)> & "quote" <script>1</script>';
  const html = employer(success({ issuerDisplayName: hostile }));
  assert.ok(!html.includes('<img') && !html.includes('<script'), 'no element made from the name');
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'), 'the name as escaped text');
  assert.ok(squash(textOf(issuerBlock(html))).includes(hostile), 'and read as the same characters');

  const longest = 'Trường Đại học Công nghệ và Quản trị Kinh doanh Quốc tế Mẫu '.repeat(2).slice(0, 120).trim();
  const wordy = `${longest}${'a'.repeat(120 - [...longest].length)}`;
  assert.equal([...wordy].length, 120);
  assert.ok(squash(textOf(issuerBlock(employer(success({ issuerDisplayName: wordy }))))).includes(wordy), 'all 120 characters');
  const unbroken = 'Đ'.repeat(120);
  const wide = issuerBlock(employer(success({ issuerDisplayName: unbroken })));
  assert.ok(textOf(wide).includes(unbroken));
  assert.match(wide, /<bdi class="\[overflow-wrap:anywhere\]" translate="no" data-testid="issuer-display-name">/, 'the name wraps anywhere');
  assert.match(wide, /<bdi class="font-mono \[overflow-wrap:anywhere\]/, 'and so does the DID');
  assert.equal(certNetIssuerName('x'.repeat(121)), null);
  assert.equal(certNetIssuerName('x'.repeat(120)), 'x'.repeat(120));
});

test('employer: ISSUER_NOT_TRUSTED on the CertNet path reads as "not recognised for this kind of document", final, not as a network problem', () => {
  const result = failure('issuer_trust', 'ISSUER_NOT_TRUSTED');
  assert.equal(isFinalFailure(toCheckRows(result)), true, 'no "try again later"');
  for (const locale of LOCALES) {
    const text = textOf(employer(result, locale));
    assert.ok(text.includes(T[locale].reasons.CERTNET_ISSUER_NOT_TRUSTED), locale);
    assert.ok(text.includes(T[locale].failedUntrustedHint), locale);
    assert.ok(!text.includes(T[locale].reasons.CERTNET_REGISTRY_UNAVAILABLE) && !text.includes(T[locale].uncheckedTitle), `${locale}: not "could not be checked"`);
  }
  assert.match(T.vi.reasons.CERTNET_ISSUER_NOT_TRUSTED, /không được công nhận.*loại bằng này/);
});

// ---- The wallet's views ----------------------------------------------------------------------------------

const nameOfView = (source: Parameters<typeof issuerView>[0]) => (issuerView(source) as { name?: string }).name;

test('wallet view: a name only on the DID path, only a usable one, never for a document the wallet knows failed', () => {
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: NAME }), { trustPath: 'did', did: DID, name: NAME });
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: null }), { trustPath: 'did', did: DID });
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID }), { trustPath: 'did', did: DID });
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: 'a\u202Eb' }), { trustPath: 'did', did: DID });
  for (const status of ['revoked', 'suspended', 'invalid'] as const) {
    assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: NAME, status }), { trustPath: 'did', did: DID }, status);
  }
  for (const status of ['valid', 'unknown', null] as const) assert.equal(nameOfView({ trustPath: 'did', issuerDid: DID, issuerDisplayName: NAME, status }), NAME, String(status));
  // X.509 keeps the trust-list name and ignores a CertNet name.
  assert.deepEqual(issuerView({ trustPath: 'x509', issuerName: 'Trường Mẫu', issuerDisplayName: NAME }), { trustPath: 'x509', name: 'Trường Mẫu' });
});

const line = (issuer: Parameters<typeof IssuerLine>[0]['issuer'], locale: 'vi' | 'en' = 'vi', extra: { pending?: boolean; compact?: boolean } = {}) =>
  renderToStaticMarkup(createElement(IssuerLine, { issuer, copy: W[locale], ...extra }));

test('wallet card: the name above the complete DID with the note; no name is exactly the DID alone; while asking, a lookup line and the DID', () => {
  for (const locale of ['vi', 'en'] as const) {
    const named = squash(textOf(line({ trustPath: 'did', did: DID, name: NAME }, locale)));
    assert.ok(named.indexOf(NAME) >= 0 && named.indexOf(NAME) < named.indexOf(DID), locale);
    assert.ok(named.includes(W[locale].issuerNameNote) && named.includes(W[locale].issuerCertNet), locale);
    const alone = line({ trustPath: 'did', did: DID }, locale);
    assert.equal(line({ trustPath: 'did', did: DID, name: undefined }, locale), alone);
    assert.ok(!alone.includes('wallet-issuer-lookup') && !alone.includes('issuer-display-name') && !textOf(alone).includes(W[locale].issuerNameNote));
    const pending = line({ trustPath: 'did', did: DID }, locale, { pending: true });
    assert.ok(textOf(pending).includes(W[locale].lookingUpName) && textOf(pending).includes(DID), `${locale}: asking, the DID is already there`);
    assert.ok(pending.includes('role="status"'));
    // Today's element is kept inside: the line "looked up through CertNet" and the complete DID.
    assert.match(alone, /data-testid="wallet-issuer-certnet"/);
  }
});

test('wallet card: the name is text; the 120-character and unbroken names wrap; nothing shortens the DID', () => {
  const html = line({ trustPath: 'did', did: DID, name: '<b onmouseover=alert(1)>Mẫu</b>' });
  assert.ok(!html.includes('<b ') && html.includes('&lt;b onmouseover=alert(1)&gt;'));
  const unbroken = 'W'.repeat(120);
  const wide = line({ trustPath: 'did', did: DID, name: unbroken });
  assert.ok(textOf(wide).includes(unbroken));
  assert.match(wide, /break-words \[overflow-wrap:anywhere\]/, 'the name\'s block wraps');
  assert.ok(textOf(wide).includes(DID) && !textOf(wide).includes('…'));
});

const savedScreen = (extra: Partial<Extract<WalletScreen, { name: 'offerSaved' }>> = {}): Extract<WalletScreen, { name: 'offerSaved' }> =>
  ({ name: 'offerSaved', credentialId: 'c1', checked: true, issuerName: null, issuerDid: DID, ...extra });

test('wallet after receipt: the name from the accept result, with the DID and the note; null is today\'s screen', () => {
  const accepted = (result: object) => walletReducer(
    walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkOffer' }), { type: 'offerResolved', offer: {} as ResolvedOffer }), { type: 'accept' }),
    { type: 'accepted', result: { ok: true, credentialId: 'c1', vct: VCT, status: 'valid', ...result } as never },
  );
  const reduce = (issuerDisplayName?: string | null) => accepted({ issuerName: null, issuerDid: DID, ...(issuerDisplayName === undefined ? {} : { issuerDisplayName }) });
  assert.deepEqual(reduce(NAME), savedScreen({ issuerDisplayName: NAME }));
  assert.deepEqual(reduce(null), savedScreen());
  assert.deepEqual(reduce(undefined), savedScreen());
  assert.deepEqual(reduce('a\u200Bb'), savedScreen(), 'an unusable name is no name');
  for (const locale of ['vi', 'en'] as const) {
    const named = squash(textOf(renderToStaticMarkup(createElement(SavedIssuer, { screen: savedScreen({ issuerDisplayName: NAME }), copy: W[locale] }))));
    assert.ok(named.includes(NAME) && named.includes(DID) && named.includes(W[locale].issuerNameNote), locale);
    assert.ok(named.indexOf(NAME) < named.indexOf(DID), locale);
    const alone = renderToStaticMarkup(createElement(SavedIssuer, { screen: savedScreen(), copy: W[locale] }));
    assert.ok(!alone.includes('wallet-saved-issuer-named') && !textOf(alone).includes(W[locale].issuerNameNote), locale);
    assert.ok(textOf(alone).includes(DID));
  }
  // The X.509 screen does not change.
  assert.deepEqual(accepted({ issuerName: 'Trường Mẫu' }), { name: 'offerSaved', credentialId: 'c1', checked: true, issuerName: 'Trường Mẫu', issuerDid: null });
});

// The sharing screen ---------------------------------------------------------------------------------------------

const summary = (status: CredentialSummary['status'] = 'valid'): CredentialSummary =>
  ({ id: 'c1', vct: VCT, issuerUri: 'https://api-identra.awncorp.vn/issuers/truong-mau-certnet', trustPath: 'did', issuerDid: DID, status, statusCheckedAt: null, createdAt: '2026-12-04T00:00:00Z' });
const request = (issuerDisplayName?: string | null): ResolvedPresentation => ({
  clientId: 'x509_hash:abc',
  verifier: { trusted: true, ten: 'Nhà tuyển dụng Mẫu (DEMO)', maToChuc: 'VATVN-0100000005' },
  purpose: { vi: 'Ứng tuyển', en: 'Application' },
  matches: [{ credentialId: 'c1', vct: VCT, issuerName: null, trustPath: 'did', issuerDid: DID, ...(issuerDisplayName === undefined ? {} : { issuerDisplayName }), claimSets: [{ index: 0, claims: ['ho_ten', 'nganh'] }] }],
  expiresAt: '2030-01-01T00:00:00Z',
} as ResolvedPresentation);
const consent = (req: ResolvedPresentation, status: CredentialSummary['status'] = 'valid', locale: 'vi' | 'en' = 'vi') => {
  const held = [{ summary: summary(status), details: null }];
  const screen = { name: 'requestConsent', request: req, optionIndex: 0, busy: false, problem: null, delivered: null } as Extract<WalletScreen, { name: 'requestConsent' }>;
  const view = consentView(req, held, 0, locale, null);
  return renderToStaticMarkup(createElement(RequestConsent, { screen, view, held, copy: W[locale], fieldList: (f: readonly string[]) => f.join(', '), documentName: () => 'Bằng tốt nghiệp', time: new Intl.DateTimeFormat('vi-VN'), clockOffsetMs: 0 }));
};

test('wallet consent step: the name from this resolve above the complete DID; none for a document known to have failed; null is today\'s', () => {
  const named = squash(textOf(consent(request(NAME))));
  assert.ok(named.includes(NAME) && named.includes(DID) && named.includes(W.vi.issuerNameNote));
  assert.ok(named.indexOf(NAME) < named.indexOf(DID));
  assert.equal(consent(request(null)), consent(request()), 'null reads as absent');
  assert.ok(!consent(request(null)).includes('issuer-display-name'));
  for (const status of ['revoked', 'suspended', 'invalid'] as const) {
    const html = consent(request(NAME), status);
    assert.ok(!html.includes(NAME), `${status}: no name`);
    assert.ok(textOf(html).includes(DID));
  }
});

// The controller: lookups, hangs, re-checks --------------------------------------------------------------------------

type Answers = Array<{ promise: Promise<{ ok: true; credential: CredentialDetails }>; resolve: (value: { ok: true; credential: CredentialDetails }) => void }>;
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
};
const tick = () => new Promise((r) => setTimeout(r, 0));

const details = (name?: string | null): CredentialDetails =>
  ({ ...summary(), issuerName: null, iat: 1, claims: { ho_ten: 'Nguyễn Văn A' }, ...(name === undefined ? {} : { issuerDisplayName: name }) });

/** A scripted SDK wallet holding one CertNet document; each `get` and `refreshStatus` waits for the test to answer it. */
const certnetWallet = () => {
  const gets: Answers = [];
  const refreshes: Array<ReturnType<typeof deferred<unknown>>> = [];
  const wallet = {
    offers: { resolve: async () => ({ ok: false as const, code: 'OFFER_INVALID' as const }), accept: async () => ({ ok: false as const, code: 'OFFER_INVALID' as const }), discard: async () => undefined },
    credentials: {
      list: async () => [summary()],
      get: () => { const answer = deferred<{ ok: true; credential: CredentialDetails }>(); gets.push(answer); return answer.promise; },
      refreshStatus: () => { const answer = deferred<unknown>(); refreshes.push(answer); return answer.promise; },
      remove: async () => ({ ok: true as const }),
    },
    presentations: { resolve: async () => ({ ok: true as const, request: request(NAME) }), submit: async () => ({ ok: true as const }), decline: () => ({ ok: true as const }) },
  } as unknown as WalletLike;
  return { wallet, gets, refreshes };
};
const answerAll = (list: Answers, name?: string | null) => {
  for (const answer of list.splice(0)) answer.resolve({ ok: true, credential: details(name) });
};

test('wallet detail: the document shows at once, the name arrives with the lookup made for this visit and is not kept for the next', async () => {
  const { wallet, gets } = certnetWallet();
  const controller = createWalletController(wallet, () => undefined, () => 'vi');
  const refreshing = controller.refresh();
  await tick();
  assert.equal(controller.getState().held.length, 1, 'listed before its claims are read: a slow CertNet never makes the wallet look empty');
  assert.equal(controller.getState().held[0]!.details, null);
  answerAll(gets, 'Tên cũ');
  await refreshing;
  assert.equal(controller.getState().held[0]!.details?.issuerDisplayName, undefined, 'the wallet keeps no name');
  assert.deepEqual(controller.getState().held[0]!.details?.claims, { ho_ten: 'Nguyễn Văn A' });

  controller.openDetail('c1');
  assert.equal(controller.getState().screen.name, 'detail');
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'loading' }, 'asking: no name yet, the screen is already there');
  assert.equal(gets.length, 1, 'one CertNet question for the visit');
  answerAll(gets, NAME);
  await tick();
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'done', name: NAME });

  controller.home();
  controller.openDetail('c1');
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'loading' }, 'the next visit asks again and shows no remembered name');
  answerAll(gets, null);
  await tick();
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'done', name: null }, 'CertNet no longer confirms it: the identifier alone');
});

test('wallet detail with CertNet hanging: the document stays on screen, the lookup stays "loading" until it answers, a late answer for a finished visit is not shown', async () => {
  const { wallet, gets } = certnetWallet();
  const controller = createWalletController(wallet, () => undefined, () => 'vi');
  const refreshing = controller.refresh();
  await tick();
  answerAll(gets);
  await refreshing;
  controller.openDetail('c1');
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(controller.getState().lookup?.state, 'loading', 'still waiting, not failed, not frozen');
  assert.equal(controller.getState().screen.name, 'detail');
  assert.equal(controller.getState().held.length, 1);
  // Leaving while it hangs, then its answer arrives: the next visit still starts with a new lookup and shows no name.
  controller.home();
  answerAll(gets, 'Tên muộn');
  await tick();
  controller.openDetail('c1');
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'loading' });
});

test('wallet re-check: the name shown is the one this check returned; null removes it; the wait is "loading"', async () => {
  const { wallet, gets, refreshes } = certnetWallet();
  const controller = createWalletController(wallet, () => undefined, () => 'vi');
  const refreshing = controller.refresh();
  await tick();
  answerAll(gets);
  await refreshing;
  controller.openDetail('c1');
  answerAll(gets, NAME);
  await tick();
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'done', name: NAME });

  const checking = controller.checkAgain('c1');
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'loading' }, 'the earlier name is not shown while the check runs');
  refreshes[0]!.resolve({ ok: true, status: 'valid', checks: [], checkedAt: '', lastValidAt: null, issuerDisplayName: 'Tên mới do bên công nhận ghi' });
  await checking;
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'done', name: 'Tên mới do bên công nhận ghi' });

  const again = controller.checkAgain('c1');
  refreshes[1]!.resolve({ ok: true, status: 'invalid', checks: [{ id: 'issuer_trust', ok: false, code: 'ISSUER_NOT_TRUSTED' }], checkedAt: '', lastValidAt: null, issuerDisplayName: null });
  await again;
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'done', name: null }, 'no longer recognised: no name');
  assert.equal(controller.getState().notes['c1'], 'issuerNotRecognised');
});

test('UX-014: CertNet not answering is "failed", not "done without a name": for the visit\'s lookup and for a re-check', async () => {
  const { wallet, gets, refreshes } = certnetWallet();
  const controller = createWalletController(wallet, () => undefined, () => 'vi');
  const refreshing = controller.refresh();
  await tick();
  answerAll(gets);
  await refreshing;
  const credentials = wallet.credentials as unknown as { get: unknown };
  credentials.get = async () => ({ ok: false as const, code: 'DID_RESOLUTION_UNAVAILABLE' });
  controller.openDetail('c1');
  await tick();
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'failed' }, 'the lookup got no answer');

  const checking = controller.checkAgain('c1');
  refreshes[0]!.resolve({ ok: true, status: 'unknown', checks: [{ id: 'did_resolution', ok: false, code: 'DID_RESOLUTION_UNAVAILABLE' }], checkedAt: '', lastValidAt: null, issuerDisplayName: null });
  await checking;
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'failed' }, 'a check that CertNet could not answer is not "no name recorded"');
  const again = controller.checkAgain('c1');
  refreshes[1]!.resolve({ ok: false, code: 'NETWORK_ERROR' });
  await again;
  assert.deepEqual(controller.getState().lookup, { id: 'c1', state: 'failed' });
  for (const locale of ['vi', 'en'] as const) assert.ok(W[locale].issuerNameFailed.includes('CertNet') && !/chưa ghi tên|records no name/.test(W[locale].issuerNameFailed));
  assert.equal(W.vi.issuerNameFailed, 'Chưa tra được tên nơi cấp: CertNet chưa trả lời. Mã định danh vẫn đúng.');
});

// "Not recognised" ---------------------------------------------------------------------------------------------------

test('wallet: ISSUER_NOT_TRUSTED on the CertNet path is its own final answer at receipt and on a re-check, not a network or "could not check" problem', () => {
  const checks = [
    { id: 'structure', ok: true, code: null },
    { id: 'did_resolution', ok: true, code: null },
    { id: 'issuer_trust', ok: false, code: 'ISSUER_NOT_TRUSTED' },
  ];
  const refused = { ok: false, code: 'CREDENTIAL_INVALID', retryable: false, checks } as unknown as AcceptFailure;
  assert.equal(acceptProblemFor(refused), 'issuerNotRecognised');
  assert.equal(acceptProblemFor({ ...refused, checks: checks.filter((c) => c.id !== 'did_resolution') } as unknown as AcceptFailure), 'credentialInvalid', 'X.509: as before');
  assert.equal(checkNoteFor('did', checks as never), 'issuerNotRecognised');
  assert.ok((WALLET_PROBLEMS as readonly string[]).includes('issuerNotRecognised'));
  assert.equal(acceptProblemFor({ ...refused, checks: [{ id: 'did_resolution', ok: false, code: 'DID_RESOLUTION_UNAVAILABLE' }] } as unknown as AcceptFailure), 'certnetUnavailable');
  // Reads as "not recognised for this kind of document", with no words of a network or an outage.
  for (const locale of ['vi', 'en'] as const) {
    for (const text of [W[locale].problems.issuerNotRecognised, W[locale].checkNotes.issuerNotRecognised]) {
      assert.ok(!/mạng|chưa trả lời|chưa kiểm|thử lại|network|not answering|try again|could not check/i.test(text), `${locale}: ${text}`);
    }
  }
  assert.match(W.vi.problems.issuerNotRecognised, /không được CertNet công nhận cho loại giấy tờ này/);
  assert.match(W.vi.checkNotes.issuerNotRecognised, /không được CertNet công nhận cho loại giấy tờ này/);
  assert.ok(!/không còn/.test(W.vi.checkNotes.issuerNotRecognised), '"no longer" was true only of a lapsed recognition');
});

// Words ---------------------------------------------------------------------------------------------------------------

test('every new sentence exists in every language of its file, reads plainly and says who wrote the name', () => {
  const JARGON = /\b(?:DID|resolver|did:certnet|X\.509|JWT|SD-JWT|TIR|hash|gateway|API)\b/i;
  for (const locale of LOCALES) {
    const note = T[locale].issuerNamedNote;
    assert.ok(note.trim().length > 20 && note.includes('CertNet') && !JARGON.test(note.replace(/\(DID\)/g, '')), `${locale}: ${note}`);
    assert.notEqual(note, T[locale].issuerIdNote);
    if (locale !== 'en' && locale !== 'vi') assert.notEqual(note, T.en.issuerNamedNote, `${locale}: translated`);
  }
  assert.match(T.vi.issuerNamedNote, /Tên nơi cấp do bên công nhận ghi trên CertNet/);
  for (const locale of ['vi', 'en'] as const) {
    for (const text of [W[locale].issuerNameNote, W[locale].lookingUpName, W[locale].slowCertNet, W[locale].certnetAboutNamed]) {
      assert.ok(text.trim().length > 10 && !JARGON.test(text.replace(/\(DID\)/g, '')), `${locale}: ${text}`);
    }
    assert.ok(W[locale].issuerNameNote.includes('CertNet'));
    assert.ok(!/chưa ghi tên|records no name/.test(W[locale].certnetAboutNamed), `${locale}: the named sentence never says there is no name`);
  }
  for (const text of [W.vi.issuerNameNote, W.vi.lookingUpName, W.vi.slowCertNet, W.vi.certnetAboutNamed, W.vi.problems.issuerNotRecognised, W.vi.checkNotes.issuerNotRecognised, T.vi.issuerNamedNote]) {
    assert.match(text, /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹà-ỹ]/i, 'Vietnamese with diacritics');
  }
});

test('the guided CertNet run no longer says CertNet has no name; it says what the wallet shows either way', () => {
  for (const locale of ['vi', 'en'] as const) {
    const copy = G[locale].certnetRun;
    for (const line of [...copy.happenedReceive, ...copy.happenedReceiveUnchecked]) {
      assert.ok(!/chưa ghi tên|records no name/.test(line), `${locale}: ${line}`);
    }
    const nameLine = copy.happenedReceive.find((candidate) => (locale === 'vi' ? /do bên công nhận ghi/ : /body that recognises it/).test(candidate));
    assert.ok(nameLine, `${locale}: says who writes the name`);
    assert.ok((locale === 'vi' ? /nếu chưa có.*mã định danh, không có tên/ : /if not.*identifier, without a name/).test(nameLine!), `${locale}: and what is shown without one`);
  }
});

test('while the wallet waits, the slow-answer note is not on screen at first (it appears after a few seconds, inside the wait only)', () => {
  assert.equal(renderToStaticMarkup(createElement(SlowNote, { text: W.vi.slowCertNet })), '');
});
