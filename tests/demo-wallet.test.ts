/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The web trial wallet's adapter: the browser HttpFetch it gives the SDK wallet (no redirect, timeout,
// size cap, no cookies) and the wallet it assembles (only the canonical API origin, mapped to the
// configured API address; the SDK's own error codes come back unchanged).
import assert from 'node:assert/strict';
import { X509Certificate } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createBrowserFetch, createCertNetPath, createDemoWallet, createGatewayFetch } from '../src/identra/demoWallet';
import { resolveCertNetConfig } from '../src/identra/config';
import {
  acceptProblemFor,
  checkNoteFor,
  chooseMatch,
  consentView,
  displayName,
  issuerView,
  offerProblemFor,
  requestProblemFor,
  requiredFields,
  resolveProblemFor,
  safeText,
  sharingOptions,
  WALLET_HOME,
  WALLET_PROBLEMS,
  walletReducer,
  type WalletScreen,
} from '../src/identra/demoWalletModel';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { OfferSender, RequestConsent, RequestConsentActions } from '../src/components/demo/DemoWalletPanel';
import { DEMO_WALLET_PANEL_TRANSLATIONS } from '../src/translations/demo/DemoWalletPanelTranslations';
import {
  createCredentialVault,
  createInMemoryCredentialRepository,
  createInMemorySecretStorage,
  NotSentError,
  WalletErrorCodes,
  type CredentialRow,
  type CredentialSummary,
  type ResolvedOffer,
  type ResolvedPresentation,
} from '@identra/sdk-app';

const CANONICAL = 'https://api-identra.awncorp.vn';
const LOCAL = 'http://127.0.0.1:47410';

type Call = { url: string; init: RequestInit };

const recordingFetch = (answer: (call: Call) => Response | Promise<Response>) => {
  const calls: Call[] = [];
  const doFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = { url: String(input), init: init ?? {} };
    calls.push(call);
    return answer(call);
  }) as typeof fetch;
  return { calls, doFetch };
};

test('browser fetch: no redirect following, no cookies, no cache, the body read whole', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{"ok":true}', { status: 200 }));
  const response = await createBrowserFetch(doFetch)('https://api-identra.awncorp.vn/trust-list', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'a=1',
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), '{"ok":true}');
  assert.equal(calls[0]!.init.redirect, 'manual');
  assert.equal(calls[0]!.init.credentials, 'omit');
  assert.equal(calls[0]!.init.cache, 'no-store');
  assert.equal(calls[0]!.init.method, 'POST');
  assert.equal(calls[0]!.init.body, 'a=1');
});

test('browser fetch: a redirect the browser withheld is reported as a 3xx, never followed', async () => {
  const opaque = { type: 'opaqueredirect', status: 0, headers: new Headers(), body: null } as unknown as Response;
  const response = await createBrowserFetch(async () => opaque)('https://api-identra.awncorp.vn/x');
  assert.equal(response.status, 302);
});

test('browser fetch: a body over maxBytes is not read further and comes back declaring its size (the guard calls it the server\'s fault)', async () => {
  const declared = await createBrowserFetch(async () => new Response('x'.repeat(10), { headers: { 'content-length': '5000' } }))('https://api-identra.awncorp.vn/x', { maxBytes: 100 });
  assert.equal(declared.headers.get('content-length'), '5000');
  assert.equal(await declared.text(), '');

  const streamed = await createBrowserFetch(async () => new Response('x'.repeat(200)))('https://api-identra.awncorp.vn/x', { maxBytes: 100 });
  assert.ok(Number(streamed.headers.get('content-length')) > 100);

  const multibyte = await createBrowserFetch(async () => new Response('đ'.repeat(60)))('https://api-identra.awncorp.vn/x', { maxBytes: 100 });
  assert.ok(Number(multibyte.headers.get('content-length')) > 100, 'bytes, not characters');
});

test('browser fetch: aborts at timeoutMs', async () => {
  const hanging = (async (_input: RequestInfo | URL, init?: RequestInit) => new Promise<Response>((_, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  })) as typeof fetch;
  const started = Date.now();
  await assert.rejects(createBrowserFetch(hanging)('https://api-identra.awncorp.vn/x', { timeoutMs: 50 }));
  assert.ok(Date.now() - started < 2000);
});

// The DEMO root the site pins (the same file the root plugin publishes).
const trustedRoots = [new Uint8Array(new X509Certificate(readFileSync('src/identra/trust/root-ca.pem')).raw)];

test('wallet: a QR naming another origin is refused before any request', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{}'));
  const wallet = createDemoWallet({ apiOrigin: CANONICAL, apiUrl: CANONICAL, trustedRoots, fetch: doFetch });

  const offer = await wallet.offers.resolve(
    `openid-credential-offer://?credential_offer_uri=${encodeURIComponent('https://evil.example.com/issuers/truong-mau/offers/abc')}`,
  );
  assert.deepEqual(offer, { ok: false, code: 'URL_NOT_ALLOWED' });

  const request = await wallet.presentations.resolve(
    `openid4vp://?client_id=x509_hash:${'A'.repeat(43)}&request_uri=${encodeURIComponent('https://evil.example.com/oid4vp/request/abc')}`,
  );
  assert.equal(request.ok, false);
  assert.equal(calls.length, 0);
});

test('wallet: canonical URLs go to the configured API address; an expired offer is OFFER_EXPIRED', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{"error":"not_found"}', { status: 404 }));
  const wallet = createDemoWallet({ apiOrigin: CANONICAL, apiUrl: LOCAL, trustedRoots, fetch: doFetch });

  const result = await wallet.offers.resolve(
    `openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${CANONICAL}/issuers/truong-mau/offers/abc`)}`,
  );
  assert.deepEqual(result, { ok: false, code: 'OFFER_EXPIRED' });
  assert.equal(calls[0]!.url, `${LOCAL}/issuers/truong-mau/offers/abc`);
  assert.equal(calls[0]!.init.redirect, 'manual');
});

test('wallet: an oversized answer is ISSUER_ERROR (the server\'s fault), not a network problem', async () => {
  const wallet = createDemoWallet({
    apiOrigin: CANONICAL,
    apiUrl: CANONICAL,
    trustedRoots,
    fetch: (async () => new Response('x'.repeat(70_000))) as typeof fetch,
  });
  const result = await wallet.offers.resolve(
    `openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${CANONICAL}/issuers/truong-mau/offers/abc`)}`,
  );
  assert.deepEqual(result, { ok: false, code: 'ISSUER_ERROR' });
});

test('wallet: an unreachable API is NETWORK_ERROR; a fresh wallet holds nothing', async () => {
  const wallet = createDemoWallet({
    apiOrigin: CANONICAL,
    apiUrl: CANONICAL,
    trustedRoots,
    fetch: (async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch,
  });
  const result = await wallet.offers.resolve(
    `openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${CANONICAL}/issuers/truong-mau/offers/abc`)}`,
  );
  assert.deepEqual(result, { ok: false, code: 'NETWORK_ERROR' });
  assert.deepEqual(await wallet.credentials.list(), []);
});

// ---- What the trial wallet shows (src/identra/demoWalletModel.ts) ----------------------------------

test('every SDK error code maps to a problem with a sentence in both languages', () => {
  for (const code of Object.values(WalletErrorCodes)) {
    for (const problem of [offerProblemFor(code), requestProblemFor(code, 'resolve'), requestProblemFor(code, 'submit')]) {
      assert.ok((WALLET_PROBLEMS as readonly string[]).includes(problem), `${code} -> ${problem}`);
      for (const locale of ['vi', 'en'] as const) assert.ok(DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems[problem].trim());
    }
  }
  assert.equal(offerProblemFor('TX_CODE_WRONG'), 'pinWrong');
  assert.equal(offerProblemFor('OFFER_EXPIRED'), 'offerExpired');
  assert.equal(offerProblemFor('NETWORK_ERROR'), 'network');
  assert.equal(requestProblemFor('VERIFIER_NOT_TRUSTED', 'resolve'), 'verifierUntrusted');
  assert.equal(requestProblemFor('TRUST_LIST_UNAVAILABLE', 'resolve'), 'trustListUnavailable');
  assert.equal(requestProblemFor('NETWORK_ERROR', 'submit'), 'submitNetwork', 'a lost answer may have been delivered');
  assert.equal(requestProblemFor('DID_RESOLUTION_UNAVAILABLE', 'submit'), 'verifierCouldNotCheck');
  assert.equal(requestProblemFor('VERIFIER_ERROR', 'submit'), 'submitVerifierError', 'a verifier error is still its own case');
});

test('text from an issuer or verifier: control and direction characters refused, long text cut', () => {
  assert.equal(safeText('Trường Đại học Mẫu (DEMO)'), 'Trường Đại học Mẫu (DEMO)');
  assert.equal(safeText('evil‮name'), null);
  assert.equal(safeText(''), null);
  assert.equal(safeText(42), null);
  assert.equal(Array.from(safeText('x'.repeat(500))!).length, 200);
  assert.equal(displayName([{ name: 'Sample University', locale: 'en' }, { name: 'Trường Mẫu', locale: 'vi-VN' }], 'vi'), 'Trường Mẫu');
  assert.equal(displayName([{ name: 'Sample University', locale: 'en' }], 'vi'), 'Sample University');
  assert.equal(displayName([], 'vi'), null);
});

const match = {
  credentialId: 'c1',
  vct: 'https://identra.awncorp.vn/vct/bang-tot-nghiep/v1',
  issuerName: 'Trường Đại học Mẫu (DEMO)',
  trustPath: 'x509' as const,
  issuerDid: null,
  claimSets: [
    { index: 1, claims: ['nganh', 'ho_ten'] },
    { index: 0, claims: ['nam_tot_nghiep', 'ho_ten', 'hang_tot_nghiep', 'nganh'] },
  ],
};

test('sharing options: fullest first, fields in display order, required = in every option', () => {
  const options = sharingOptions(match);
  assert.deepEqual(options.map((option) => option.index), [0, 1]);
  assert.deepEqual(options[0]!.fields, ['ho_ten', 'nganh', 'hang_tot_nghiep', 'nam_tot_nghiep']);
  assert.deepEqual(options[0]!.withheld, []);
  assert.deepEqual(options[1]!.withheld, ['hang_tot_nghiep', 'nam_tot_nghiep']);
  assert.deepEqual(requiredFields(options), ['ho_ten', 'nganh']);
});

const summary = (id: string, createdAt: string, status: CredentialSummary['status']): CredentialSummary =>
  ({ id, vct: match.vct, issuerUri: 'https://api-identra.awncorp.vn/issuers/truong-mau', trustPath: 'x509', issuerDid: null, status, statusCheckedAt: null, createdAt });

test('the credential to answer with: the newest one not known to be revoked; a revoked one only when nothing else', () => {
  const matches = [{ ...match, credentialId: 'old' }, { ...match, credentialId: 'new' }];
  assert.equal(chooseMatch(matches, [summary('old', '2026-11-01T00:00:00Z', 'valid'), summary('new', '2026-11-02T00:00:00Z', 'valid')])?.match.credentialId, 'new');
  assert.equal(chooseMatch(matches, [summary('old', '2026-11-01T00:00:00Z', 'valid'), summary('new', '2026-11-02T00:00:00Z', 'revoked')])?.match.credentialId, 'old');
  const onlyRevoked = chooseMatch([matches[1]!], [summary('new', '2026-11-02T00:00:00Z', 'revoked')]);
  assert.equal(onlyRevoked?.summary?.status, 'revoked');
  assert.equal(chooseMatch([], []), null);
});

const offer = { issuerUri: 'https://api-identra.awncorp.vn/issuers/truong-mau', codeRedeemed: false } as unknown as ResolvedOffer;
const request = { clientId: 'x509_hash:abc', verifier: { trusted: true, ten: 'Nhà tuyển dụng Mẫu (DEMO)', maToChuc: 'X' }, matches: [match], expiresAt: '2030-01-01T00:00:00Z' } as ResolvedPresentation;

test('wallet screens: a wrong PIN stays on the offer, an expired offer ends it, a saved credential is shown', () => {
  let screen: WalletScreen = walletReducer(WALLET_HOME, { type: 'checkOffer' });
  screen = walletReducer(screen, { type: 'offerResolved', offer });
  assert.equal(screen.name, 'offerConsent');
  screen = walletReducer(screen, { type: 'accept' });
  assert.equal(screen.name === 'offerConsent' && screen.busy, true);
  assert.equal(walletReducer(screen, { type: 'accept' }), screen, 'no second accept while one runs');

  const wrong = walletReducer(screen, { type: 'accepted', result: { ok: false, code: 'TX_CODE_WRONG', retryable: true, codeRedeemed: false } });
  assert.equal(wrong.name, 'offerConsent');
  assert.equal(wrong.name === 'offerConsent' && wrong.problem, 'pinWrong');
  assert.equal(wrong.name === 'offerConsent' && wrong.busy, false);

  const expired = walletReducer(screen, { type: 'accepted', result: { ok: false, code: 'OFFER_EXPIRED', retryable: false, codeRedeemed: false } });
  assert.deepEqual(expired, { name: 'offerFailed', problem: 'offerExpired' });

  const saved = walletReducer(screen, { type: 'accepted', result: { ok: true, credentialId: 'c1', vct: match.vct, issuerName: 'X', status: 'valid' } });
  assert.deepEqual(saved, { name: 'offerSaved', credentialId: 'c1', checked: true, issuerName: 'X', issuerDid: null });
});

test('wallet screens: an offer refused while checking, and late answers after leaving, are handled', () => {
  const refused = walletReducer({ name: 'offerChecking' }, { type: 'offerRefused', code: 'URL_NOT_ALLOWED' });
  assert.deepEqual(refused, { name: 'offerFailed', problem: 'notAllowed' });
  assert.deepEqual(walletReducer(WALLET_HOME, { type: 'offerResolved', offer }), WALLET_HOME, 'a late answer does not reopen a screen the visitor left');
  assert.deepEqual(walletReducer(WALLET_HOME, { type: 'requestResolved', request }), WALLET_HOME);
});

// What the first send carried (option 1 = claim set 1).
const attempt = { credentialId: 'c1', claimSetIndex: 1, fields: ['ho_ten', 'nganh'] };

test('wallet screens: share, decline, and a submit failure that needs a new request', () => {
  let screen: WalletScreen = walletReducer(walletReducer(WALLET_HOME, { type: 'checkRequest' }), { type: 'requestResolved', request });
  assert.equal(screen.name, 'requestConsent');
  screen = walletReducer(screen, { type: 'chooseOption', optionIndex: 1 });
  assert.equal(screen.name === 'requestConsent' && screen.optionIndex, 1);
  assert.deepEqual(walletReducer(screen, { type: 'declined' }), { name: 'requestDeclined', delivered: null });

  const sending = walletReducer(screen, { type: 'submit' });
  assert.equal(walletReducer(sending, { type: 'chooseOption', optionIndex: 0 }), sending, 'the choice is frozen while sending');
  assert.deepEqual(
    walletReducer(sending, { type: 'submitted', verifierName: 'Nhà tuyển dụng Mẫu (DEMO)', fields: ['ho_ten', 'nganh'] }),
    { name: 'requestSent', verifierName: 'Nhà tuyển dụng Mẫu (DEMO)', fields: ['ho_ten', 'nganh'] },
  );
  assert.deepEqual(walletReducer(sending, { type: 'submitFailed', code: 'REQUEST_INVALID', attempt }), { name: 'requestFailed', problem: 'requestClosed', delivered: null });
  const storage = walletReducer(sending, { type: 'submitFailed', code: 'STORAGE_ERROR', attempt });
  assert.equal(storage.name === 'requestConsent' && storage.problem, 'storage', 'a failure before sending leaves the request usable');

  // The verifier could not check now: the same request stays open with the same choice, and sending again is possible.
  const chosen = walletReducer(screen, { type: 'submit' });
  const unchecked = walletReducer(chosen, { type: 'submitFailed', code: 'DID_RESOLUTION_UNAVAILABLE', attempt });
  assert.equal(unchecked.name, 'requestConsent');
  assert.equal(unchecked.name === 'requestConsent' && unchecked.problem, 'verifierCouldNotCheck');
  assert.equal(unchecked.name === 'requestConsent' && unchecked.busy, false);
  assert.equal(unchecked.name === 'requestConsent' && unchecked.optionIndex, 1, 'the choice is kept');
  const again = walletReducer(unchecked, { type: 'submit' });
  assert.equal(again.name === 'requestConsent' && again.busy, true);
  assert.equal(again.name === 'requestConsent' && again.problem, null, 'the old message goes while sending again');
});

test('after "the verifier could not check right now": locked to what was sent; send again or stop; an ended request says what stays sent', () => {
  const chosen = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkRequest' }), { type: 'requestResolved', request }), { type: 'chooseOption', optionIndex: 1 });
  const locked = walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code: 'DID_RESOLUTION_UNAVAILABLE', attempt });
  assert.deepEqual(locked.name === 'requestConsent' && locked.delivered, attempt, 'pinned to the share that reached the verifier');
  assert.equal(walletReducer(locked, { type: 'chooseOption', optionIndex: 0 }), locked, 'no other option can be picked');

  // A second "could not check" keeps the first share (the SDK pins the request to it).
  const twice = walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitFailed', code: 'DID_RESOLUTION_UNAVAILABLE', attempt: { ...attempt, claimSetIndex: 0 } });
  assert.deepEqual(twice.name === 'requestConsent' && twice.delivered, attempt);

  // The SDK's ends of a pinned request: another choice (REQUEST_INVALID) and expiry.
  for (const code of ['REQUEST_INVALID', 'REQUEST_EXPIRED'] as const) {
    assert.deepEqual(
      walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitFailed', code, attempt }),
      { name: 'requestFailed', problem: 'requestUsedUp', delivered: ['ho_ten', 'nganh'] },
      `${code}: the request cannot be used again and what was sent stays sent`,
    );
  }
  // LG-16: an error answer or a lost answer leaves the SDK keeping the request for the same answer again: the screen stays locked
  // to the first share, "Send again" is still there, and nothing is called used up before the SDK says so (REQUEST_INVALID).
  for (const [code, problem] of [['VERIFIER_ERROR', 'submitVerifierError'], ['NETWORK_ERROR', 'submitNetwork']] as const) {
    const again = walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitFailed', code, attempt });
    assert.equal(again.name === 'requestConsent' && again.problem, problem, code);
    assert.deepEqual(again.name === 'requestConsent' && again.delivered, attempt, `${code}: still locked to the share first sent`);
    assert.equal(again.name === 'requestConsent' && again.busy, false);
  }
  // A failure before sending leaves the pinned request as it was.
  const storage = walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitFailed', code: 'STORAGE_ERROR', attempt });
  assert.equal(storage.name === 'requestConsent' && storage.problem, 'storage');
  assert.deepEqual(storage.name === 'requestConsent' && storage.delivered, attempt);
  // Stopping is not "nothing was sent".
  assert.deepEqual(walletReducer(locked, { type: 'declined' }), { name: 'requestDeclined', delivered: ['ho_ten', 'nganh'] });

  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    assert.ok(!/chưa có gì được gửi|nothing (?:was|has been) sent/i.test(copy.problems.requestUsedUp + copy.stoppedBody + copy.deliveredNote), `${locale}: never "nothing was sent"`);
    assert.ok(copy.deliveredBefore.includes('{fields}'), locale);
    assert.ok(copy.problems.verifierCouldNotCheck.includes(copy.shareAgain), `${locale}: names the button it means`);
  }
  assert.ok(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.verifierCouldNotCheck.includes('Bạn không cần chọn lại'), 'not "chưa phải" (reads as "not yet")');
  assert.ok(!DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.verifierCouldNotCheck.includes('chưa phải'));
});

test('the locked share screen as rendered: the pinned share only, "send again" or "stop", the document\'s status labelled as the wallet\'s own check', () => {
  const held = [{ summary: { ...summary('c1', '2026-11-19T00:00:00Z', 'valid'), id: match.credentialId }, details: null }];
  const render = (screen: Extract<WalletScreen, { name: 'requestConsent' }>, locale: 'vi' | 'en' = 'vi') => {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    const view = consentView(screen.request, held, screen.optionIndex, locale, screen.delivered);
    const fieldList = (fields: readonly string[]) => fields.join(', ');
    const controller = { share: async () => undefined, decline: async () => undefined, choose: () => undefined };
    return renderToStaticMarkup(createElement(RequestConsent, { screen, view, held, copy, fieldList, documentName: () => 'Bằng', time: new Intl.DateTimeFormat('vi-VN'), clockOffsetMs: 0 }))
      + renderToStaticMarkup(createElement(RequestConsentActions, { screen, view, copy, fieldList, controller }));
  };
  const open = { name: 'requestConsent', request, optionIndex: null, busy: false, problem: null, delivered: null } as const;
  // Opened again for a pinned request: the screen the first "could not check right now" left.
  const reopened = walletReducer({ name: 'requestChecking' }, { type: 'requestResolved', request, delivered: attempt });
  assert.ok(reopened.name === 'requestConsent');
  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    const locked = render(reopened, locale);
    assert.match(locked, /data-testid="wallet-request-consent" data-locked="true"/);
    assert.ok(locked.includes('data-testid="wallet-delivered-note"') && locked.includes('data-problem="verifierCouldNotCheck"'), locale);
    assert.ok(locked.includes(`>${copy.shareAgain}</button>`) && locked.includes(`>${copy.stop}</button>`), `${locale}: send again or stop`);
    assert.ok(!locked.includes('wallet-option-') && !locked.includes(`>${copy.share}</button>`) && !locked.includes(`>${copy.decline}</button>`), `${locale}: no choice, no plain share or decline`);
    assert.deepEqual([...locked.matchAll(/data-field="(\w+)"/g)].map((m) => m[1]), ['ho_ten', 'nganh'], `${locale}: what was sent`);
    assert.ok(locked.includes('data-testid="wallet-own-check"') && locked.includes(copy.ownCheckLabel.replace(/'/g, '&#x27;')), `${locale}: whose check the green status is`);
    const ordinary = render(open, locale);
    assert.ok(ordinary.includes('wallet-option-0') && ordinary.includes(`>${copy.decline}</button>`) && !ordinary.includes('data-locked'), `${locale}: the ordinary screen is unchanged`);
    assert.ok(!ordinary.includes('wallet-own-check'), `${locale}: no label where only the wallet's check is shown`);
  }
  // "Stopped" promises no more than the wallet enforces: opening the request again offers the same share again.
  assert.ok(!/không gửi lại cho yêu cầu này nữa|will not send anything more/.test(DEMO_WALLET_PANEL_TRANSLATIONS.vi.stoppedBody + DEMO_WALLET_PANEL_TRANSLATIONS.en.stoppedBody));
  assert.ok(DEMO_WALLET_PANEL_TRANSLATIONS.vi.stoppedBody.includes('mở lại') && DEMO_WALLET_PANEL_TRANSLATIONS.en.stoppedBody.includes('open this request again'));
});

test('build check: every chunk the wallet chunk imports (shared ones too) is scanned for Function/eval', async () => {
  const { cborWithoutEval } = await import('../vite.config');
  const plugin = cborWithoutEval({ scanChunk: (chunk) => chunk.moduleIds.some((id) => id.includes('/identra-sdk/packages/app/')) });
  const chunk = (fileName: string, code: string, imports: string[] = [], moduleIds: string[] = []) =>
    ({ type: 'chunk', fileName, code, imports, moduleIds });
  const run = (bundle: Record<string, unknown>) => {
    const errors: string[] = [];
    const generate = plugin.generateBundle as unknown as (this: { error: (m: string) => never }, o: unknown, b: unknown) => void;
    try {
      generate.call({ error: (message: string) => { errors.push(message); throw new Error(message); } }, {}, bundle);
    } catch {
      // The plugin stops the build at the first unknown reference.
    }
    return errors;
  };
  const wallet = chunk('wallet.js', 'export const w=1;', ['shared.js'], ['/home/x/identra-sdk/packages/app/dist/index.js']);
  const bad = 'const f=new Function("r","return r");';
  assert.match(run({ 'wallet.js': wallet, 'shared.js': chunk('shared.js', bad, ['deeper.js']), 'deeper.js': chunk('deeper.js', '') }).join(), /shared\.js/);
  assert.match(run({ 'wallet.js': wallet, 'shared.js': chunk('shared.js', '', ['deeper.js']), 'deeper.js': chunk('deeper.js', bad) }).join(), /deeper\.js/, 'transitively');
  assert.deepEqual(run({ 'wallet.js': wallet, 'shared.js': chunk('shared.js', ''), 'unrelated.js': chunk('unrelated.js', bad) }), [], 'chunks the wallet does not load are not its concern');
  assert.deepEqual(run({ 'wallet.js': wallet, 'shared.js': chunk('shared.js', 'x instanceof Function?x:y') }), [], 'a type test is allowed');
});

// ---- The CertNet path (ADR-0020) -------------------------------------------------------------------

const DID = 'did:certnet:local:7Hk2XaQ9mLp3Rt8vWz4bNc6dEf';

test('CertNet path: the gateway is reached only at its origin (mapped to the loopback address), never followed, no cookies', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{}', { status: 503 }));
  const certnet = resolveCertNetConfig('http://127.0.0.1:47460', 'local')!;
  const path = createCertNetPath(certnet, createBrowserFetch(doFetch), { now: () => new Date('2026-11-26T00:00:00Z') });

  const resolved = await path.resolver.resolve(DID);
  assert.equal(resolved.didDocument, null);
  assert.equal(resolved.didResolutionMetadata.error, 'temporarilyUnavailable', 'a 503 is "not checked yet"');
  assert.equal(calls[0]!.url, `http://127.0.0.1:47460/v1/dids/${encodeURIComponent(DID)}`);
  assert.equal(calls[0]!.init.redirect, 'manual');
  assert.equal(calls[0]!.init.credentials, 'omit');

  await assert.rejects(path.trustRegistry.lookupIssuer(DID, 'https://identra.awncorp.vn/vct/bang-tot-nghiep/v1', new Date()), /CertNet trust registry/);
  assert.match(calls[1]!.url, /^http:\/\/127\.0\.0\.1:47460\/v1\/trust-registry\/issuers\//);
  assert.equal(calls.length, 2);
});

test('CertNet path: the fetch the CertNet clients get reaches the gateway origin only: other origins refused without a request, no redirect followed, no credentials', async () => {
  for (const [gateway, network, sentTo] of [
    ['https://gateway.certnet.example/api', 'testnet', 'https://gateway.certnet.example'],
    ['http://127.0.0.1:47460', 'local', 'http://127.0.0.1:47460'],
  ] as const) {
    const { calls, doFetch } = recordingFetch(() => ({ type: 'opaqueredirect', status: 0, headers: new Headers(), body: null }) as unknown as Response);
    const gatewayFetch = createGatewayFetch(resolveCertNetConfig(gateway, network)!, createBrowserFetch(doFetch));
    const origin = new URL(resolveCertNetConfig(gateway, network)!.gatewayUrl).origin;
    for (const url of [
      'https://evil.example/v1/dids/x',
      `${origin}.evil.example/v1/dids/x`,
      `${origin}@evil.example/v1/dids/x`,
      `${origin.replace('https:', 'http:')}/v1/dids/x`,
      'https://api-identra.awncorp.vn/trust-list',
      origin,
    ]) {
      await assert.rejects(gatewayFetch(url), /not the CertNet gateway/, url);
    }
    assert.equal(calls.length, 0, `${gateway}: nothing left the page for another origin`);
    // The gateway itself: one request, a redirect handed back as a 3xx and not followed, no cookies or credentials.
    const answer = await gatewayFetch(`${origin}/v1/dids/x`);
    assert.equal(answer.status, 302);
    assert.equal(calls.length, 1, 'the redirect is not followed');
    assert.equal(calls[0]!.url, `${sentTo}/v1/dids/x`);
    assert.equal(calls[0]!.init.redirect, 'manual');
    assert.equal(calls[0]!.init.credentials, 'omit');
  }
});

test('CertNet path: the wallet is told its network, so an offer declaring an identifier of another network is refused before the PIN', async () => {
  assert.equal(createCertNetPath(resolveCertNetConfig('https://gateway.certnet.example', 'testnet')!, createBrowserFetch(async () => new Response('')), { now: () => new Date() }).network, 'testnet');
  const issuer = `${CANONICAL}/issuers/truong-mau-certnet`;
  const metadata = (issuerDid: string) => ({
    credential_issuer: issuer,
    credential_endpoint: `${issuer}/credential`,
    nonce_endpoint: `${issuer}/nonce`,
    authorization_servers: [issuer],
    identra_issuer_did: issuerDid,
    credential_request_encryption: { jwks: { keys: [{ kty: 'EC', crv: 'P-256', x: 'f83OJ3D2xF1Bg8vub9tLe1gHMzV76e8Tus9uPHvRVEU', y: 'x_FEzRu9m36HLN_tue659LNpXW6pCyStikYjKIWI5a0', alg: 'ECDH-ES', use: 'enc', kid: 'e' }] }, enc_values_supported: ['A256GCM'], encryption_required: true },
    credential_response_encryption: { alg_values_supported: ['ECDH-ES'], enc_values_supported: ['A256GCM'], encryption_required: true },
    credential_configurations_supported: {
      diploma: { format: 'dc+sd-jwt', vct: match.vct, cryptographic_binding_methods_supported: ['jwk'], proof_types_supported: { jwt: { proof_signing_alg_values_supported: ['ES256'] } } },
    },
  });
  const authorization = { issuer, token_endpoint: `${issuer}/token`, 'pre-authorized_grant_anonymous_access_supported': true };
  const offerUri = `openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${issuer}/offers/abc`)}`;
  for (const [declared, expected] of [['did:certnet:local:7Hk2XaQ9mLp3Rt8v', 'TRUST_PATH_UNSUPPORTED'], ['did:certnet:testnet:7Hk2XaQ9mLp3Rt8v', true]] as const) {
    const { calls, doFetch } = recordingFetch(({ url }) => {
      const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
      if (url.endsWith('/offers/abc')) return json({ credential_issuer: issuer, credential_configuration_ids: ['diploma'], grants: { 'urn:ietf:params:oauth:grant-type:pre-authorized_code': { 'pre-authorized_code': 'code', tx_code: { length: 6, input_mode: 'numeric' } } } });
      if (url.includes('openid-credential-issuer')) return json(metadata(declared));
      if (url.includes('oauth-authorization-server') || url.includes('openid-configuration')) return json(authorization);
      return new Response('{}', { status: 404 });
    });
    const wallet = createDemoWallet({ apiOrigin: CANONICAL, apiUrl: CANONICAL, trustedRoots, fetch: doFetch, certnet: resolveCertNetConfig('https://gateway.certnet.example', 'testnet') });
    const resolved = await wallet.offers.resolve(offerUri);
    // The stand-in gateway here answers nothing useful, so the recognition is refused: past the network check, not before it.
    assert.deepEqual(resolved, { ok: false, code: expected === true ? 'ISSUER_NOT_TRUSTED' : expected }, declared);
    // The wallet's own network: CertNet is asked, once, whether it recognises the issuer for this type (LG-02), before any PIN.
    // Another network: refused with no request to CertNet at all.
    assert.ok(calls.every((call) => !call.url.includes('/token')), 'no PIN sent');
    assert.equal(calls.some((call) => call.url.includes('gateway.certnet.example')), expected === true, `${declared}: the gateway is asked only for the wallet's own network`);
  }
});

test('CertNet path: a DID of another network is refused without a request; with an https gateway nothing is mapped', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{}', { status: 404 }));
  const path = createCertNetPath(resolveCertNetConfig('https://gateway.certnet.example/api', 'testnet')!, createBrowserFetch(doFetch), { now: () => new Date() });
  assert.equal((await path.resolver.resolve(DID)).didResolutionMetadata.error, 'invalidDid');
  assert.equal(calls.length, 0);
  assert.equal((await path.resolver.resolve('did:certnet:testnet:abc')).didResolutionMetadata.error, 'notFound');
  assert.equal(calls[0]!.url, `https://gateway.certnet.example/api/v1/dids/${encodeURIComponent('did:certnet:testnet:abc')}`);
});

test('with or without the CertNet path, an offer goes to the Identra API only, the same way', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{"error":"not_found"}', { status: 404 }));
  const offerUri = `openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${CANONICAL}/issuers/truong-mau/offers/abc`)}`;
  for (const certnet of [null, resolveCertNetConfig('https://gateway.certnet.example', 'testnet')]) {
    const wallet = createDemoWallet({ apiOrigin: CANONICAL, apiUrl: CANONICAL, trustedRoots, fetch: doFetch, certnet });
    assert.deepEqual(await wallet.offers.resolve(offerUri), { ok: false, code: 'OFFER_EXPIRED' });
  }
  assert.ok(calls.every((call) => call.url.startsWith(`${CANONICAL}/`)), 'no request to the gateway for an offer');
});

test('the trial wallet\'s storage keeps the issuer DID; a record written before the CertNet path still opens as X.509', async () => {
  const rows = new Map<string, CredentialRow>();
  const random = { bytes: (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)) };
  const vault = createCredentialVault({ repository: createInMemoryCredentialRepository(rows), secrets: createInMemorySecretStorage(), random, clock: { now: () => new Date() } });
  const issuer = 'https://api-identra.awncorp.vn/issuers/truong-mau';
  const didId = await vault.save({ compact: 'did-compact', vct: match.vct, issuer, issuerDid: DID, keyId: 'k1' });
  const oldId = await vault.save({ compact: 'old-compact', vct: match.vct, issuer, keyId: 'k2' });
  // A row from before the column existed has no issuer_did at all.
  delete (rows.get(oldId) as Partial<CredentialRow>).issuer_did;

  assert.equal(rows.get(didId)!.issuer_did, DID);
  assert.equal(await vault.open(didId), 'did-compact');
  assert.equal(await vault.open(oldId), 'old-compact');
  const listed = await vault.list();
  assert.equal(listed.find((row) => row.id === didId)?.issuer_did, DID);
  assert.equal(listed.find((row) => row.id === oldId)?.issuer_did ?? null, null);
  assert.deepEqual(issuerView({ issuerDid: listed.find((row) => row.id === oldId)?.issuer_did ?? null, issuerName: 'Trường Đại học Mẫu (DEMO)' }), { trustPath: 'x509', name: 'Trường Đại học Mẫu (DEMO)' });
});

test('a CertNet document never gets a display name: its identifier stands instead (and only the CertNet form)', () => {
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: DID, issuerName: 'Trường Giả Danh' }), { trustPath: 'did', did: DID });
  assert.deepEqual(issuerView({ issuerDid: DID, issuerName: 'Trường Giả Danh' }), { trustPath: 'did', did: DID }, 'an accept result has no trustPath');
  assert.deepEqual(issuerView({ trustPath: 'did', issuerDid: 'https://evil.example' }), { trustPath: 'did', did: null });
  assert.deepEqual(issuerView({ trustPath: 'x509', issuerDid: null, issuerName: 'evil\u202Ename' }), { trustPath: 'x509', name: null });
  assert.deepEqual(issuerView({ trustPath: 'x509', issuerDid: null, issuerName: null }), { trustPath: 'x509', name: null });
});

test('CertNet states map to their own text: saved, saved but not checked, CertNet silent at receipt, offer refused while off', () => {
  const consent = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkOffer' }), { type: 'offerResolved', offer }), { type: 'accept' });

  const saved = walletReducer(consent, { type: 'accepted', result: { ok: true, credentialId: 'c1', vct: match.vct, issuerName: 'Trường Giả Danh', issuerDid: DID, status: 'valid' } });
  assert.deepEqual(saved, { name: 'offerSaved', credentialId: 'c1', checked: true, issuerName: null, issuerDid: DID });
  const unchecked = walletReducer(consent, { type: 'accepted', result: { ok: true, credentialId: 'c1', vct: match.vct, issuerName: null, issuerDid: DID, status: 'unknown' } });
  assert.equal(unchecked.name === 'offerSaved' && unchecked.checked, false, 'never shown as checked');

  // The SDK did not store it; the same offer completes later without the PIN.
  const silent = {
    ok: false as const, code: 'NETWORK_ERROR' as const, retryable: true, codeRedeemed: true,
    checks: [{ id: 'structure' as const, ok: true, code: null }, { id: 'did_resolution' as const, ok: false, code: 'DID_RESOLUTION_UNAVAILABLE' as const }],
  };
  assert.equal(acceptProblemFor(silent), 'certnetUnavailable');
  const waiting = walletReducer(consent, { type: 'accepted', result: silent });
  assert.equal(waiting.name, 'offerConsent');
  assert.equal(waiting.name === 'offerConsent' && waiting.problem, 'certnetUnavailable');
  assert.equal(waiting.name === 'offerConsent' && waiting.busy, false);
  // LG-12: a token step that got no answer may have been taken by the issuer; after the code was redeemed it is a plain network failure.
  assert.equal(acceptProblemFor({ ok: false, code: 'NETWORK_ERROR', retryable: true, codeRedeemed: false }), 'tokenNoAnswer');
  assert.equal(acceptProblemFor({ ok: false, code: 'NETWORK_ERROR', retryable: true, codeRedeemed: true }), 'network', 'Identra unreachable stays that');
  // LG-02: CertNet asked again right before the PIN: the offer's own CertNet texts (nothing sent, the code not used).
  assert.equal(acceptProblemFor({ ok: false, code: 'ISSUER_NOT_TRUSTED', retryable: false, codeRedeemed: false }), 'offerIssuerNotRecognised');
  assert.equal(acceptProblemFor({ ok: false, code: 'TRUST_LIST_UNAVAILABLE', retryable: true, codeRedeemed: false }), 'offerCertnetUnavailable');

  const checking: WalletScreen = { name: 'offerChecking' };
  assert.deepEqual(walletReducer(checking, { type: 'offerRefused', code: 'OFFER_INVALID' }), { name: 'offerFailed', problem: 'offerInvalid' });
  assert.deepEqual(walletReducer(checking, { type: 'offerRefused', code: 'TRUST_PATH_UNSUPPORTED' }), { name: 'offerFailed', problem: 'offerNeedsCertNet' });

  for (const locale of ['vi', 'en'] as const) {
    for (const problem of WALLET_PROBLEMS) assert.ok(DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems[problem].trim(), `${locale}.${problem}`);
    assert.notEqual(DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems.certnetUnavailable, DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems.network);
    const { verifierCouldNotCheck, submitVerifierError, submitNetwork } = DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems;
    assert.ok(verifierCouldNotCheck !== submitVerifierError && verifierCouldNotCheck !== submitNetwork, `${locale}: its own sentence`);
  }
});

test('a re-check of a CertNet document: CertNet silent, issuer no longer recognised, or nothing to add; X.509 documents get no note', () => {
  const failing = (id: string, code: string) => [{ id: 'structure', ok: true, code: null }, { id, ok: false, code }] as never;
  assert.equal(checkNoteFor('did', failing('did_resolution', 'DID_RESOLUTION_UNAVAILABLE')), 'certnetUnavailable');
  assert.equal(checkNoteFor('did', failing('issuer_trust', 'TRUST_LIST_UNAVAILABLE')), 'certnetUnavailable');
  assert.equal(checkNoteFor('did', failing('issuer_trust', 'ISSUER_NOT_TRUSTED')), 'issuerNotRecognised');
  assert.equal(checkNoteFor('did', failing('status', 'STATUS_UNAVAILABLE')), null, 'the issuer\'s own list, not CertNet');
  assert.equal(checkNoteFor('did', failing('did_resolution', 'DID_RESOLUTION_FAILED')), null);
  assert.equal(checkNoteFor('did', []), null);
  assert.equal(checkNoteFor('x509', failing('issuer_trust', 'TRUST_LIST_UNAVAILABLE')), null);
  assert.equal(checkNoteFor('x509', failing('issuer_trust', 'ISSUER_NOT_TRUSTED')), null);
  for (const locale of ['vi', 'en'] as const) {
    const notes = DEMO_WALLET_PANEL_TRANSLATIONS[locale].checkNotes;
    assert.ok(notes.certnetUnavailable.includes('CertNet') && notes.issuerNotRecognised.includes('CertNet'), locale);
  }
});

// ---- The offer screen before acceptance --------------------------------------------------------------

const OFFER_DID = 'did:certnet:testnet:7Hk2XaQ9mLp3Rt8vWz4bNc6dEf';
const sender = (issuerDid: string | null, locale: 'vi' | 'en') =>
  renderToStaticMarkup(createElement(OfferSender, { offer: { issuerOrigin: 'https://api-identra.awncorp.vn', issuerDid }, copy: DEMO_WALLET_PANEL_TRANSLATIONS[locale] }));
const textOf = (html: string) => html.replace(/<\/?(?:wbr|bdi|span)\b[^>]*>/g, '').replace(/<[^>]*>/g, ' ').replace(/&#x27;/g, '\'').replace(/\s+/g, ' ');

test('a CertNet issuer\'s offer: the complete identifier, "looked up through CertNet on receipt", no promise of a name', () => {
  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    const html = sender(OFFER_DID, locale);
    const text = textOf(html);
    assert.ok(text.includes(copy.senderHintCertNet) && text.includes(copy.senderIdLabel), locale);
    assert.ok(text.includes(OFFER_DID) && html.includes(`data-did="${OFFER_DID}"`) && !text.includes('…'), `${locale}: the complete identifier`);
    assert.ok(!text.includes(copy.senderHint), `${locale}: not the certificate issuer's hint`);
    assert.ok(!/tên chính thức|official name/i.test(text), `${locale}: no name is promised`);
    assert.ok(text.includes('api-identra.awncorp.vn'), `${locale}: where it came from stays`);
  }
  // An identifier that is not of the CertNet form is not shown, but the offer is still read as CertNet's.
  const odd = sender('did:web:evil.example', 'vi');
  assert.ok(!odd.includes('evil.example') && textOf(odd).includes(DEMO_WALLET_PANEL_TRANSLATIONS.vi.senderHintCertNet));
});

test('a certificate issuer\'s offer reads as it always did', () => {
  for (const locale of ['vi', 'en'] as const) {
    const html = sender(null, locale);
    assert.equal(textOf(html).trim(), `${DEMO_WALLET_PANEL_TRANSLATIONS[locale].senderLabel} api-identra.awncorp.vn ${DEMO_WALLET_PANEL_TRANSLATIONS[locale].senderHint}`.trim());
    assert.ok(!html.includes('certnet') && !html.includes('issuer-did'));
  }
});

test('the new offer-screen and refusal sentences: plain, no protocol words, no claim that CertNet is live', () => {
  const JARGON = /\bDID\b|\bTIR\b|resolver|x5c|did:certnet/;
  const CLAIMS = /\b(?:live|audited|in production|production-ready)\b|đang vận hành|đã kiểm toán|chính thức hoạt động/i;
  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    for (const sentence of [copy.senderHintCertNet, copy.senderIdLabel, copy.problems.offerNeedsCertNet, copy.problems.offerInvalid]) {
      assert.ok(sentence.trim().length > 3 && !JARGON.test(sentence.replace(/\(DID\)/g, '')) && !CLAIMS.test(sentence), `${locale}: "${sentence}"`);
    }
    assert.ok(copy.senderHintCertNet.includes('CertNet') && copy.problems.offerNeedsCertNet.includes('CertNet'), locale);
  }
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.offerInvalid, 'Đây không phải mã nhận giấy tờ mà ví dùng được.', 'the original wording');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.en.problems.offerInvalid, 'This is not a document code the wallet can use.');
});

test('the wallet says how a CertNet issuer is looked up, never that it passed, and does not take the issuer\'s word that it is on CertNet', () => {
  const { vi, en } = DEMO_WALLET_PANEL_TRANSLATIONS;
  // The path line sits beside the status, which alone says the result (also while the check is pending).
  for (const line of [vi.issuerCertNet, vi.savedIssuerCertNetUnchecked]) assert.ok(/tra cứu qua CertNet/.test(line) && !/kiểm tra|công nhận|xác minh/.test(line), line);
  for (const line of [en.issuerCertNet, en.savedIssuerCertNetUnchecked]) assert.ok(/looked up through CertNet/.test(line) && !/checked|recogni[sz]ed|verified/i.test(line), line);
  // Refused offer: only the issuer's own statement is known.
  assert.ok(vi.problems.offerNeedsCertNet.includes('tự khai') && !/Nơi cấp được kiểm tra qua CertNet/.test(vi.problems.offerNeedsCertNet));
  assert.ok(en.problems.offerNeedsCertNet.includes('The issuer says') && !/issuer is checked through CertNet/i.test(en.problems.offerNeedsCertNet));
});

// ---- Flow fixes of 04/12/2026 (LG-07, LG-12, LG-13, LG-02, LG-30, LG-17, LG-16) ---------------------------------

test('LG-07: a browser that reports itself offline never gets the call: NotSentError, so a share is not pinned or counted', async () => {
  const { calls, doFetch } = recordingFetch(() => new Response('{}'));
  await assert.rejects(createBrowserFetch(doFetch, () => true)('https://api-identra.awncorp.vn/x'), (error: unknown) => error instanceof NotSentError);
  assert.equal(calls.length, 0, 'nothing was called');
  // Online: as before. Where the browser says nothing (no navigator.onLine), it is not "offline".
  assert.equal((await createBrowserFetch(doFetch, () => false)('https://api-identra.awncorp.vn/x')).status, 200);
  assert.equal(calls.length, 1);
  assert.equal((await createBrowserFetch(doFetch)('https://api-identra.awncorp.vn/x')).status, 200, 'default: onLine is not false in Node');
  // The same through a wallet: every call of it, including the one that carries a share.
  const wallet = createDemoWallet({ apiOrigin: CANONICAL, apiUrl: CANONICAL, trustedRoots, fetch: doFetch, isOffline: () => true });
  const before = calls.length;
  const resolved = await wallet.offers.resolve(`openid-credential-offer://?credential_offer_uri=${encodeURIComponent(`${CANONICAL}/issuers/truong-mau/offers/abc`)}`);
  assert.deepEqual(resolved.ok, false);
  assert.equal(calls.length, before, 'an offline wallet sends nothing');
});

test('LG-07: certainly not sent keeps the share screen usable and says so; it is not the locked "may have been sent" state', () => {
  const chosen = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkRequest' }), { type: 'requestResolved', request }), { type: 'chooseOption', optionIndex: 1 });
  const failed = walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code: 'NETWORK_ERROR', attempt, notSent: true });
  assert.equal(failed.name === 'requestConsent' && failed.problem, 'notSent');
  assert.equal(failed.name === 'requestConsent' && failed.delivered, null, 'nothing is pinned');
  assert.equal(failed.name === 'requestConsent' && failed.optionIndex, 1, 'the choice is kept');
  assert.equal(failed.name === 'requestConsent' && failed.busy, false);
  // The same network error without `notSent` may have reached them: locked.
  const maybe = walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code: 'NETWORK_ERROR', attempt });
  assert.equal(maybe.name === 'requestConsent' && maybe.problem, 'submitNetwork');
  assert.deepEqual(maybe.name === 'requestConsent' && maybe.delivered, { ...attempt, maybeSent: true });
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.notSent, 'Chưa gửi được: máy đang mất mạng. Chưa có gì được gửi. Bấm Chia sẻ lại khi có mạng.');
  // The button the text names says "Chia sẻ lại" on this screen, and the sentence is amber (not sent, nothing decided).
  const copy = DEMO_WALLET_PANEL_TRANSLATIONS.vi;
  const held = [{ summary: { ...summary('c1', '2026-11-19T00:00:00Z', 'valid'), id: match.credentialId }, details: null }];
  if (failed.name !== 'requestConsent') throw new Error('unreachable');
  const html = renderToStaticMarkup(createElement(RequestConsentActions, {
    screen: failed,
    view: consentView(failed.request, held, failed.optionIndex, 'vi'),
    copy,
    fieldList: (fields: readonly string[]) => fields.join(', '),
    controller: { share: async () => undefined, decline: async () => undefined, choose: () => undefined },
  }));
  assert.ok(html.includes(`>${copy.shareAgain}</button>`) && !html.includes(`>${copy.share}</button>`), 'the share button reads "Chia sẻ lại"');
  assert.ok(copy.problems.notSent.includes(copy.shareAgain));
});

test('LG-16: after an error answer or a dropped connection the screen is locked with "Send again", which sends the same answer again', () => {
  const chosen = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkRequest' }), { type: 'requestResolved', request }), { type: 'chooseOption', optionIndex: 1 });
  for (const [code, problem] of [['VERIFIER_ERROR', 'submitVerifierError'], ['NETWORK_ERROR', 'submitNetwork']] as const) {
    const locked = walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code, attempt });
    assert.equal(locked.name === 'requestConsent' && locked.problem, problem);
    assert.deepEqual(locked.name === 'requestConsent' && locked.delivered, { ...attempt, maybeSent: true });
    assert.equal(walletReducer(locked, { type: 'chooseOption', optionIndex: 0 }), locked, 'no other option');
    // Sent again and accepted: it had arrived.
    const sent = walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitted', verifierName: null, fields: attempt.fields });
    assert.equal(sent.name, 'requestSent');
    for (const locale of ['vi', 'en'] as const) {
      const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
      assert.ok(copy.problems[problem].includes(copy.shareAgain), `${locale}.${problem} names the button`);
      assert.ok(!/tạo yêu cầu mới|create a new request/i.test(copy.problems[problem]), `${locale}.${problem}: the request is not over`);
    }
  }
});

test('LG-12: a token step that got no answer says the issuer may have the code; Try again; a used code means asking for a new one', () => {
  assert.equal(acceptProblemFor({ ok: false, code: 'NETWORK_ERROR', retryable: true, codeRedeemed: false }), 'tokenNoAnswer');
  assert.equal(offerProblemFor('NETWORK_ERROR'), 'network', 'opening an offer that cannot be reached is still just the network');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.tokenNoAnswer, 'Mất kết nối khi đang gửi mã. Có thể nơi cấp đã nhận mã. Bấm Thử lại; nếu ví báo mã đã được dùng, hãy xin trường một mã mới.');
  const consent = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkOffer' }), { type: 'offerResolved', offer }), { type: 'accept' });
  const again = walletReducer(consent, { type: 'accepted', result: { ok: false, code: 'NETWORK_ERROR', retryable: true, codeRedeemed: false } });
  assert.equal(again.name === 'offerConsent' && again.problem, 'tokenNoAnswer', 'the same offer, retry stays possible');
  assert.ok(DEMO_WALLET_PANEL_TRANSLATIONS.en.problems.tokenNoAnswer.includes('Try again'));
});

test('LG-13 and LG-02: a locked code, an issuer CertNet does not recognise, CertNet out of reach: each its own sentence, the PIN not used where it was not', () => {
  assert.equal(offerProblemFor('OFFER_LOCKED'), 'offerLocked');
  assert.equal(resolveProblemFor('ISSUER_NOT_TRUSTED'), 'offerIssuerNotRecognised');
  assert.equal(resolveProblemFor('TRUST_LIST_UNAVAILABLE'), 'offerCertnetUnavailable');
  assert.equal(resolveProblemFor('OFFER_LOCKED'), 'offerLocked');
  assert.equal(resolveProblemFor('OFFER_EXPIRED'), 'offerExpired');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.offerLocked, 'Mã này bị khóa vì đã nhập sai PIN quá 5 lần. Nếu không phải bạn nhập, có thể ai đó đang dùng ảnh mã của bạn. Hãy xin trường một mã mới.');
  const checking: WalletScreen = { name: 'offerChecking' };
  assert.deepEqual(walletReducer(checking, { type: 'offerRefused', code: 'ISSUER_NOT_TRUSTED' }), { name: 'offerFailed', problem: 'offerIssuerNotRecognised' });
  assert.deepEqual(walletReducer(checking, { type: 'offerRefused', code: 'TRUST_LIST_UNAVAILABLE' }), { name: 'offerFailed', problem: 'offerCertnetUnavailable' });
  assert.deepEqual(walletReducer(checking, { type: 'offerRefused', code: 'OFFER_LOCKED' }), { name: 'offerFailed', problem: 'offerLocked' });
  // After the PIN: five wrong PINs end the offer for good (not retryable), and it says why.
  const consent = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkOffer' }), { type: 'offerResolved', offer }), { type: 'accept' });
  assert.deepEqual(
    walletReducer(consent, { type: 'accepted', result: { ok: false, code: 'OFFER_LOCKED', retryable: false, codeRedeemed: false } }),
    { name: 'offerFailed', problem: 'offerLocked' },
  );
  for (const locale of ['vi', 'en'] as const) {
    const { offerIssuerNotRecognised, offerCertnetUnavailable } = DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems;
    assert.match(offerIssuerNotRecognised, locale === 'vi' ? /PIN chưa bị dùng/ : /PIN has not been used/);
    assert.match(offerCertnetUnavailable, locale === 'vi' ? /PIN chưa bị dùng/ : /PIN has not been used/);
  }
});

test('LG-30 and LG-17: a request answered or expired, and a response that another one beat', () => {
  assert.equal(requestProblemFor('REQUEST_EXPIRED', 'resolve'), 'requestExpired');
  assert.equal(requestProblemFor('REQUEST_ANSWERED', 'submit'), 'requestAnswered');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.requestExpired, 'Yêu cầu này đã được trả lời hoặc đã hết hạn. Chưa có gì mới được gửi.');
  assert.equal(DEMO_WALLET_PANEL_TRANSLATIONS.vi.problems.requestAnswered, 'Yêu cầu này đã được trả lời trước đó (có thể từ một điện thoại khác). Thông tin bạn gửi lần này không được dùng.');
  const chosen = walletReducer(walletReducer(walletReducer(WALLET_HOME, { type: 'checkRequest' }), { type: 'requestResolved', request }), { type: 'chooseOption', optionIndex: 1 });
  assert.deepEqual(
    walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code: 'REQUEST_ANSWERED', attempt }),
    { name: 'requestFailed', problem: 'requestAnswered', delivered: null },
  );
  // Also after a locked retry: what was sent is not "still with them", so no "used up, what was sent stays".
  const locked = walletReducer(walletReducer(chosen, { type: 'submit' }), { type: 'submitFailed', code: 'NETWORK_ERROR', attempt });
  assert.deepEqual(
    walletReducer(walletReducer(locked, { type: 'submit' }), { type: 'submitFailed', code: 'REQUEST_ANSWERED', attempt }),
    { name: 'requestFailed', problem: 'requestAnswered', delivered: null },
  );
});

test('UX-012, UX-013, UX-030, UX-032: the scroll area is a labelled focusable region, the full option names its details, the PIN hint names the tab, English dates spell the month', () => {
  const panel = readFileSync(new URL('../src/components/demo/DemoWalletPanel.tsx', import.meta.url), 'utf8');
  assert.match(panel, /tabIndex=\{0\} role="region" aria-label=\{copy\.screenRegionLabel\}/, 'UX-012: keyboard and screen reader users reach the scrolling screen');
  assert.ok(/requestProblem[\s\S]{0,200}wallet-request-problem[\s\S]{0,80}scrollIntoView/.test(panel), 'UX-013: the amber line of a locked share is brought into view');
  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    assert.ok(copy.screenRegionLabel.length > 0 && copy.optionFull.includes('{fields}'), `${locale}: label and named details`);
    assert.ok(/Trường|University tab/.test(copy.pinHint), `${locale}: the PIN hint says where the PIN is on a phone`);
  }
  assert.ok(panel.includes("month: locale === 'vi' ? '2-digit' : 'short'"), 'UX-032: English spells the month, Vietnamese keeps the numbers');
});

// ---- A verifier identified by its DID on CertNet (ADR-0020 addendum 2026-12-12) ------------------------------

const VERIFIER_DID = 'did:certnet:testnet:9Qe4VerifierDid0000000000';
const didRequest = (verifier: ResolvedPresentation['verifier']) =>
  ({ ...request, clientId: `decentralized_identifier:${VERIFIER_DID}`, verifier, ...(verifier.trusted ? {} : { warning: 'VERIFIER_NOT_TRUSTED' }) } as ResolvedPresentation);
const renderConsent = (req: ResolvedPresentation, locale: 'vi' | 'en' = 'vi') => {
  const held = [{ summary: { ...summary('c1', '2026-11-19T00:00:00Z', 'valid'), id: match.credentialId }, details: null }];
  const screen = { name: 'requestConsent', request: req, optionIndex: 0, busy: false, problem: null, delivered: null } as const;
  const view = consentView(req, held, 0, locale, null);
  const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
  const fieldList = (fields: readonly string[]) => fields.join(', ');
  const controller = { share: async () => undefined, decline: async () => undefined, choose: () => undefined };
  return {
    view,
    html: renderToStaticMarkup(createElement(RequestConsent, { screen, view, held, copy, fieldList, documentName: () => 'Bằng', time: new Intl.DateTimeFormat('vi-VN'), clockOffsetMs: 0, locale }))
      + renderToStaticMarkup(createElement(RequestConsentActions, { screen, view, copy, fieldList, controller })),
  };
};

test('share screen, a recognised verifier on CertNet: its CertNet name, its complete DID and how it was recognised; sharing works as for any recognised verifier', () => {
  for (const locale of ['vi', 'en'] as const) {
    const copy = DEMO_WALLET_PANEL_TRANSLATIONS[locale];
    const { view, html } = renderConsent(didRequest({ trusted: true, ten: 'Nhà Tuyển Dụng Mẫu CertNet (DEMO)', did: VERIFIER_DID }), locale);
    assert.equal(view.verifierDid, VERIFIER_DID);
    assert.equal(view.verifierName, 'Nhà Tuyển Dụng Mẫu CertNet (DEMO)');
    assert.equal(view.canShare, true);
    assert.ok(html.includes('Nhà Tuyển Dụng Mẫu CertNet (DEMO)') && html.includes('data-testid="wallet-verifier-did"'), locale);
    assert.ok(html.replace(/<wbr\/?>/g, '').includes(VERIFIER_DID), `${locale}: the DID complete`);
    assert.ok(html.replaceAll('&#x27;', "'").includes(copy.verifierCertNetNamed) && html.includes(copy.verifiedMarkCertNet), locale);
    assert.ok(!html.includes(copy.verifiedMark), `${locale}: not "recognised by Identra"`);
  }
  // Recognised but CertNet holds no name (the SDK then gives the DID as the name): the DID alone, said so.
  const { view, html } = renderConsent(didRequest({ trusted: true, ten: VERIFIER_DID, did: VERIFIER_DID }));
  assert.equal(view.verifierName, null);
  assert.ok(html.includes(DEMO_WALLET_PANEL_TRANSLATIONS.vi.wantsToSeeUnnamed) && html.includes(DEMO_WALLET_PANEL_TRANSLATIONS.vi.verifierCertNetUnnamed));
  // The X.509 verifier: no DID, as before.
  assert.equal(renderConsent(request).view.verifierDid, null);
  assert.ok(!renderConsent(request).html.includes('wallet-verifier-certnet'));
});

test('share screen, a DID verifier CertNet does not recognise: the unknown-verifier warning exactly as for any unknown verifier, nothing to share', () => {
  const unknownDid = renderConsent(didRequest({ trusted: false }));
  const unknownX509 = renderConsent({ ...request, verifier: { trusted: false }, warning: 'VERIFIER_NOT_TRUSTED' } as ResolvedPresentation);
  assert.equal(unknownDid.html, unknownX509.html, 'the same screen');
  assert.match(unknownDid.html, /data-testid="wallet-verifier-untrusted"/);
  assert.ok(!unknownDid.html.includes(VERIFIER_DID) && !unknownDid.html.includes('wallet-share'));
  assert.equal(unknownDid.view.canShare, false);
  assert.equal(unknownDid.view.verifierDid, null);
});

test('opening a DID verifier\'s request while CertNet does not answer: "could not check who is asking, try again" in amber, nothing shared', () => {
  for (const [code, didVerifier] of [['DID_RESOLUTION_UNAVAILABLE', true], ['TRUST_LIST_UNAVAILABLE', true], ['DID_RESOLUTION_UNAVAILABLE', false]] as const) {
    const screen = walletReducer({ name: 'requestChecking' }, { type: 'requestRefused', code, didVerifier });
    assert.deepEqual(screen, { name: 'requestFailed', problem: 'requestCertnetUnavailable', delivered: null }, `${code}/${didVerifier}`);
  }
  // Identra's list not answering for an X.509 verifier stays its own sentence.
  assert.equal(requestProblemFor('TRUST_LIST_UNAVAILABLE', 'resolve'), 'trustListUnavailable');
  for (const locale of ['vi', 'en'] as const) {
    const text = DEMO_WALLET_PANEL_TRANSLATIONS[locale].problems.requestCertnetUnavailable;
    assert.match(text, /CertNet/);
    assert.match(text, locale === 'vi' ? /Chưa có gì được gửi; hãy thử lại/ : /Nothing was sent; try again/);
  }
});

test('the CertNet path gives the wallet the status lists on CertNet, read through the gateway only, whole, with the last ETag', async () => {
  let answer = () => new Response(JSON.stringify({ statusListId: 'identra-truong-mau-certnet-1', owner: 'certnet1owner', maxIndex: 1000, entries: { 7: 'revoked' } }), { headers: { etag: '"v1"' } });
  const { calls, doFetch } = recordingFetch(() => answer());
  const path = createCertNetPath(resolveCertNetConfig('https://gateway.certnet.example/api', 'testnet')!, createBrowserFetch(doFetch), { now: () => new Date() });
  const list = await path.statusLists.fetchList('identra-truong-mau-certnet-1');
  assert.equal(list?.entries.get(7), 'revoked');
  assert.equal(calls[0]!.url, 'https://gateway.certnet.example/api/v1/credential-statuses/identra-truong-mau-certnet-1', 'the whole list, never ?index=');
  assert.equal(calls[0]!.init.redirect, 'manual');
  answer = () => new Response(null, { status: 304 });
  assert.equal((await path.statusLists.fetchList('identra-truong-mau-certnet-1'))?.entries.get(7), 'revoked', 'a 304 answers the held copy');
  assert.equal(new Headers(calls[1]!.init.headers).get('if-none-match'), '"v1"');
  // The wallet accepts them (createWallet refuses anything that is not CertNetStatusLists).
  assert.doesNotThrow(() => createDemoWallet({ apiOrigin: CANONICAL, apiUrl: CANONICAL, trustedRoots, certnet: resolveCertNetConfig('https://gateway.certnet.example', 'testnet') }));
});
