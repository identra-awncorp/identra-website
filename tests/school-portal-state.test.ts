/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Reducers of the sample university portal: sign-in, a student's offer, and the registrar's list.
import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import type { CredentialOffer, IssuedCredential, SchoolPortalClient } from '../src/identra/schoolPortalClient';
import { PortalApiError } from '../src/identra/schoolPortalClient';
import { SCHOOL_PORTAL_PAGE_TRANSLATIONS } from '../src/translations/SchoolPortalPageTranslations';
import {
  actionsFor,
  authReducer,
  CONFIRM_IDLE,
  confirmReducer,
  countByStatus,
  CREDENTIALS_LOADING,
  loadProblemFor,
  offerProblemFor,
  pendingOfferId,
  portalIssuerFor,
  replaceOffer,
  schoolCopyFor,
  shortCredentialId,
  signInAtSchool,
  signInProblemFor,
  startAutoReload,
  AUTO_RELOAD_MS,
  statusChangeProblemFor,
  credentialsReducer,
  OFFER_IDLE,
  offerReducer,
  SIGNED_OUT,
  type ConfirmState,
  type StatusChangeProblem,
} from '../src/identra/schoolPortalState';

const offer: CredentialOffer = {
  offerId: 'o1',
  offerUri: 'openid-credential-offer://?credential_offer_uri=x',
  txCode: '123456',
  expiresAt: '2026-11-19T02:10:00Z',
  serverTime: '2026-11-19T02:00:00Z',
};

const rows: IssuedCredential[] = [
  { id: 'a', studentCode: 'SV0003', studentName: 'Lê Hoàng Mẫu', issuedAt: '2026-11-16T00:00:00Z', status: 'valid', canRevoke: true },
  { id: 'b', studentCode: 'SV0098', studentName: 'Phạm Ngọc Mẫu', issuedAt: '2026-10-31T00:00:00Z', status: 'suspended', canRevoke: true },
  { id: 'c', studentCode: 'SV0102', studentName: 'Võ Đức Mẫu', issuedAt: '2026-10-04T00:00:00Z', status: 'revoked', canRevoke: false },
];

const error = (kind: ConstructorParameters<typeof PortalApiError>[0]) => new PortalApiError(kind, 'x');

test('sign-in: submitting clears the last problem; failures keep the user signed out with a reason', () => {
  const failed = authReducer(authReducer(SIGNED_OUT, { type: 'submit' }), { type: 'signInFailed', problem: 'rate_limited', retryAt: 31_000 });
  assert.deepEqual(failed, { status: 'signedOut', notice: null, submitting: false, problem: 'rate_limited', retryAt: 31_000 });
  const retry = authReducer(failed, { type: 'submit' });
  assert.equal(retry.status === 'signedOut' && retry.problem, null);
});

test('sign-in: expiry and sign-out return to the form with the matching notice', () => {
  const session = {
    role: 'registrar' as const, token: 't', expiresAt: '2026-11-19T02:00:00Z', serverTime: '2026-11-19T01:30:00Z', profile: { hoTen: 'A', donVi: 'B' }, issuer: 'truong-mau',
  };
  const signedIn = authReducer(SIGNED_OUT, { type: 'signedIn', session, clockOffsetMs: -660_000 });
  assert.deepEqual(signedIn, { status: 'signedIn', session, clockOffsetMs: -660_000 });
  assert.deepEqual(authReducer(signedIn, { type: 'sessionExpired' }), { ...SIGNED_OUT, notice: 'session_expired' });
  assert.deepEqual(authReducer(signedIn, { type: 'signOut' }), { ...SIGNED_OUT, notice: 'signed_out' });
  // A late failure from an old attempt cannot sign the user out.
  assert.equal(authReducer(signedIn, { type: 'signInFailed', problem: 'network' }), signedIn);
});

test('offer: created → issued, and statuses for another offer are ignored', () => {
  const active = offerReducer(offerReducer(OFFER_IDLE, { type: 'create' }), { type: 'created', offer, clockOffsetMs: 360_000 });
  assert.deepEqual(active, { phase: 'active', offer, clockOffsetMs: 360_000, reconnecting: false });
  assert.equal(offerReducer(active, { type: 'status', offerId: 'other', status: 'issued' }), active);
  assert.deepEqual(offerReducer(active, { type: 'status', offerId: 'o1', status: 'issued' }), { phase: 'issued', offer });
});

test('offer: polling problems flag reconnecting until the next answer; expiry ends the offer', () => {
  const active = offerReducer(offerReducer(OFFER_IDLE, { type: 'create' }), { type: 'created', offer, clockOffsetMs: 0 });
  const reconnecting = offerReducer(active, { type: 'pollFailed', offerId: 'o1' });
  assert.equal(reconnecting.phase === 'active' && reconnecting.reconnecting, true);
  const recovered = offerReducer(reconnecting, { type: 'status', offerId: 'o1', status: 'pending' });
  assert.equal(recovered.phase === 'active' && recovered.reconnecting, false);
  assert.deepEqual(offerReducer(active, { type: 'status', offerId: 'o1', status: 'expired' }), { phase: 'expired' });
  assert.deepEqual(offerReducer(active, { type: 'expiredLocally', offerId: 'o1' }), { phase: 'expired' });
  const expired = offerReducer(active, { type: 'expiredLocally', offerId: 'o1' });
  assert.equal(offerReducer(expired, { type: 'status', offerId: 'o1', status: 'issued' }), expired);
  // LG-13: a locked code ends the offer with its own reason; a wallet cannot collect it afterwards.
  const locked = offerReducer(active, { type: 'status', offerId: 'o1', status: 'locked' });
  assert.deepEqual(locked, { phase: 'expired', locked: true });
  assert.equal(offerReducer(locked, { type: 'status', offerId: 'o1', status: 'issued' }), locked);
  assert.equal(offerReducer(active, { type: 'status', offerId: 'other', status: 'locked' }), active);
  assert.equal(pendingOfferId(locked), null);
  assert.deepEqual(
    offerReducer(offerReducer(OFFER_IDLE, { type: 'create' }), { type: 'failed', problem: 'too_many_offers', retryAt: 5_000 }),
    { phase: 'error', problem: 'too_many_offers', retryAt: 5_000 },
  );
  // A new offer is always possible, also after one was issued (a new or lost phone).
  const issued = offerReducer(active, { type: 'status', offerId: 'o1', status: 'issued' });
  assert.equal(offerReducer(issued, { type: 'create' }).phase, 'creating');
});

test('offer creation: a 429 is this network\'s share of codes, a 503 is everyone\'s cap', () => {
  assert.deepEqual(
    (['rate_limited', 'unavailable', 'network', 'timeout', 'forbidden', 'validation_failed', 'internal_error', 'malformed'] as const)
      .map((kind) => offerProblemFor(error(kind))),
    ['too_many_offers', 'busy', 'network', 'network', 'forbidden', 'rejected', 'unavailable', 'unusable'],
  );
  const creating = offerReducer(OFFER_IDLE, { type: 'create' });
  assert.deepEqual(offerReducer(creating, { type: 'failed', problem: 'busy', retryAt: 90_000 }), { phase: 'error', problem: 'busy', retryAt: 90_000 });
  assert.deepEqual(offerReducer(creating, { type: 'failed', problem: 'busy' }), { phase: 'error', problem: 'busy', retryAt: null });
});

test('offer in focus: only a code still waiting for a wallet is cancelled', () => {
  const active = offerReducer(offerReducer(OFFER_IDLE, { type: 'create' }), { type: 'created', offer, clockOffsetMs: 0 });
  assert.equal(pendingOfferId(active), 'o1');
  assert.equal(pendingOfferId(offerReducer(active, { type: 'pollFailed', offerId: 'o1' })), 'o1');
  for (const state of [
    OFFER_IDLE,
    offerReducer(OFFER_IDLE, { type: 'create' }),
    offerReducer(active, { type: 'status', offerId: 'o1', status: 'issued' }),
    offerReducer(active, { type: 'status', offerId: 'o1', status: 'expired' }),
    offerReducer(offerReducer(OFFER_IDLE, { type: 'create' }), { type: 'failed', problem: 'busy' }),
  ]) {
    assert.equal(pendingOfferId(state), null, state.phase);
  }
  // A revoked diploma ends the "issued" message; a code still waiting is not touched.
  assert.deepEqual(offerReducer(offerReducer(active, { type: 'status', offerId: 'o1', status: 'issued' }), { type: 'dismissIssued' }), OFFER_IDLE);
  assert.equal(offerReducer(active, { type: 'dismissIssued' }), active);
  // Asking for a new code while one is pending: the page moves to `creating`, so polling of the old one stops.
  assert.deepEqual(offerReducer(active, { type: 'create' }), { phase: 'creating' });
});

type Calls = string[];
const fakeOffers = (calls: Calls, cancel: () => Promise<unknown>): Pick<SchoolPortalClient, 'cancelOffer' | 'createOffer'> => ({
  cancelOffer: async (_token, offerId) => {
    calls.push(`DELETE ${offerId}`);
    await cancel();
    return { offerId, status: 'expired' };
  },
  createOffer: async () => {
    calls.push('POST');
    return { ...offer, offerId: 'o2' };
  },
});

test('a new code while one is pending: DELETE the old one, then POST, whatever the DELETE answers', async () => {
  const calls: Calls = [];
  assert.equal((await replaceOffer(fakeOffers(calls, async () => undefined), 't', 'o1')).offerId, 'o2');
  assert.deepEqual(calls, ['DELETE o1', 'POST']);

  const failing: Calls = [];
  await replaceOffer(fakeOffers(failing, async () => { throw new PortalApiError('not_found', 'x'); }), 't', 'o1');
  assert.deepEqual(failing, ['DELETE o1', 'POST'], 'a failed cancellation does not block the new code');

  const hanging: Calls = [];
  const started = Date.now();
  await replaceOffer({
    ...fakeOffers(hanging, async () => undefined),
    cancelOffer: (_token, offerId, options) => {
      hanging.push(`DELETE ${offerId}`);
      return new Promise((_, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('aborted'))));
    },
  }, 't', 'o1', undefined, 30);
  assert.deepEqual(hanging, ['DELETE o1', 'POST'], 'a cancellation that hangs is given up after the wait');
  assert.ok(Date.now() - started < 1000);

  const fresh: Calls = [];
  await replaceOffer(fakeOffers(fresh, async () => undefined), 't', null);
  assert.deepEqual(fresh, ['POST'], 'nothing to cancel without a pending code');

  const left: Calls = [];
  const controller = new AbortController();
  await assert.rejects(replaceOffer(fakeOffers(left, async () => { controller.abort(); }), 't', 'o1', controller.signal));
  assert.deepEqual(left, ['DELETE o1'], 'no new code is made for a page that is gone');
});

test('lists: a reload keeps the rows on screen; a status change applies only the server answer', () => {
  const ready = credentialsReducer(CREDENTIALS_LOADING, { type: 'loaded', items: rows, nextCursor: null, at: 1 });
  const reloading = credentialsReducer(ready, { type: 'load' });
  assert.deepEqual(reloading, { phase: 'loading', items: rows, nextCursor: null });
  const failed = credentialsReducer(reloading, { type: 'loadFailed', problem: 'network' });
  assert.deepEqual(failed, { phase: 'error', problem: 'network', items: rows, nextCursor: null });

  const changed = credentialsReducer(ready, { type: 'statusChanged', id: 'a', status: 'suspended' });
  assert.deepEqual(changed.items?.map((row) => row.status), ['suspended', 'suspended', 'revoked']);
  assert.equal(changed.items?.[0]?.canRevoke, true, 'a suspended diploma can still be revoked');
  const revoked = credentialsReducer(ready, { type: 'statusChanged', id: 'a', status: 'revoked' });
  assert.deepEqual(revoked.items?.[0], { ...rows[0], status: 'revoked', canRevoke: false });
  assert.deepEqual(rows.map((row) => row.status), ['valid', 'suspended', 'revoked'], 'input rows are not mutated');
});

test('lists: "show more" appends the next page once, and a failure keeps what is on screen', () => {
  const firstPage = credentialsReducer(CREDENTIALS_LOADING, { type: 'loaded', items: rows.slice(0, 2), nextCursor: 'p2', at: 1 });
  const loadingMore = credentialsReducer(firstPage, { type: 'loadMore' });
  assert.equal(loadingMore.phase === 'ready' && loadingMore.more, 'loading');
  const both = credentialsReducer(loadingMore, { type: 'moreLoaded', items: rows.slice(1), nextCursor: null });
  assert.deepEqual(both.items?.map((row) => row.id), ['a', 'b', 'c'], 'a row seen on both pages is listed once');
  assert.equal(both.nextCursor, null);
  assert.equal(credentialsReducer(both, { type: 'loadMore' }), both, 'nothing more after the last page');

  const failed = credentialsReducer(loadingMore, { type: 'moreFailed', problem: 'rate_limited' });
  assert.equal(failed.phase === 'ready' && failed.more, 'rate_limited');
  assert.deepEqual(failed.items, rows.slice(0, 2));
  // A reload starts again from the first page; a late page of the old list is ignored.
  const reloading = credentialsReducer(loadingMore, { type: 'load' });
  assert.equal(credentialsReducer(reloading, { type: 'moreLoaded', items: rows, nextCursor: null }), reloading);
});

test('revoke: confirm → saving → done with the server\'s answer, or failed with the reason per code', () => {
  const target = rows[0]!;
  const reduce = (state: ConfirmState<IssuedCredential>, ...events: Parameters<typeof confirmReducer<IssuedCredential>>[1][]) =>
    events.reduce((current, event) => confirmReducer(current, event), state);

  const confirm = reduce(CONFIRM_IDLE, { type: 'open', target });
  assert.deepEqual(confirm, { phase: 'confirm', target });
  const saving = reduce(confirm, { type: 'save' });
  assert.deepEqual(saving, { phase: 'saving', target });
  assert.equal(reduce(saving, { type: 'cancel' }), saving, 'the dialog cannot be dismissed while the server decides');
  assert.equal(reduce(saving, { type: 'open', target: rows[1]! }), saving);
  assert.deepEqual(reduce(saving, { type: 'saved', status: 'revoked' }), { phase: 'done', target, status: 'revoked' });

  const codes: Array<[ConstructorParameters<typeof PortalApiError>[0], StatusChangeProblem]> = [
    ['not_found', 'not_found'],
    ['conflict', 'already_revoked'],
    ['rate_limited', 'rate_limited'],
    ['unavailable', 'unavailable'],
    ['forbidden', 'forbidden'],
    ['session_expired', 'session_expired'],
    ['network', 'no_answer'],
    ['timeout', 'no_answer'],
    ['internal_error', 'no_answer'],
    ['malformed', 'no_answer'],
  ];
  for (const [kind, problem] of codes) {
    const failed = reduce(saving, { type: 'failed', problem: statusChangeProblemFor(error(kind)), retryAt: 9_000 });
    assert.deepEqual(failed, { phase: 'failed', target, problem, retryAt: 9_000 }, kind);
  }

  const busy = reduce(saving, { type: 'failed', problem: 'unavailable' });
  assert.deepEqual(busy, { phase: 'failed', target, problem: 'unavailable', retryAt: null });
  assert.deepEqual(reduce(busy, { type: 'save' }), saving, 'trying again goes back to saving');
  assert.deepEqual(reduce(busy, { type: 'cancel' }), CONFIRM_IDLE);
  // Stray answers change nothing.
  assert.equal(reduce(CONFIRM_IDLE, { type: 'saved', status: 'revoked' }), CONFIRM_IDLE);
  assert.equal(reduce(confirm, { type: 'failed', problem: 'unavailable' }), confirm);
});

test('registrar actions: revoking is final, only offered when the server allows it, counts come from the rows', () => {
  assert.deepEqual(actionsFor('valid', true), ['suspend', 'revoke']);
  assert.deepEqual(actionsFor('suspended', true), ['restore', 'revoke']);
  assert.deepEqual(actionsFor('valid', false), ['suspend']);
  assert.deepEqual(actionsFor('suspended', false), ['restore']);
  assert.deepEqual(actionsFor('revoked', false), []);
  assert.deepEqual(countByStatus(rows), { valid: 1, suspended: 1, revoked: 1 });
  assert.deepEqual(countByStatus([]), { valid: 0, suspended: 0, revoked: 0 });
});

test('every error code gets its own problem in each place it can happen', () => {
  assert.deepEqual(
    (['invalid_credentials', 'rate_limited', 'network', 'timeout', 'validation_failed', 'internal_error', 'unavailable'] as const).map((kind) => signInProblemFor(error(kind))),
    ['invalid_credentials', 'rate_limited', 'network', 'network', 'rejected', 'unavailable', 'unavailable'],
  );
  assert.deepEqual(
    (['forbidden', 'rate_limited', 'validation_failed', 'network', 'unavailable'] as const).map((kind) => loadProblemFor(error(kind))),
    ['forbidden', 'rate_limited', 'rejected', 'network', 'unavailable'],
  );
  assert.deepEqual(
    (['conflict', 'session_expired', 'forbidden', 'not_found', 'validation_failed', 'rate_limited', 'timeout', 'internal_error'] as const)
      .map((kind) => statusChangeProblemFor(error(kind))),
    ['already_revoked', 'session_expired', 'forbidden', 'not_found', 'rejected', 'rate_limited', 'no_answer', 'no_answer'],
  );
});

// ---- Which school: the signed-in account's own ---------------------------------------------------

test('an account is signed in at its own school; a CertNet-school account only in a build with CertNet', () => {
  assert.equal(portalIssuerFor('sv001', false), 'truong-mau');
  assert.equal(portalIssuerFor('sv001', true), 'truong-mau');
  assert.equal(portalIssuerFor('phongdaotao', true), 'truong-mau');
  assert.equal(portalIssuerFor('cn-sv001', true), 'truong-mau-certnet');
  assert.equal(portalIssuerFor('cn-phongdaotao', true), 'truong-mau-certnet');
  assert.equal(portalIssuerFor('cn-sv001', false), null);
});

const loginRecorder = () => {
  const calls: Array<{ issuer: string; username: string }> = [];
  const clientFor = (issuer: string): Pick<SchoolPortalClient, 'login'> => ({
    login: async (username) => {
      calls.push({ issuer, username });
      return { role: 'student', token: 't', expiresAt: '2026-11-19T02:00:00Z', serverTime: '2026-11-19T01:30:00Z', issuer, profile: {
        hoTen: 'A', ngaySinh: '2004-01-01', maSinhVien: 'S', nganh: 'N', hangTotNghiep: 'G', namTotNghiep: '2026', soHieuBang: 'B',
      } };
    },
  });
  return { calls, clientFor };
};

test('without CertNet in the build, a CertNet-school account gets the truthful message and nothing is sent or created', async () => {
  const { calls, clientFor } = loginRecorder();
  assert.equal(await signInAtSchool(clientFor, 'cn-sv001', 'Identra@2026', false), null);
  assert.deepEqual(calls, [], 'no sign-in request, so no session and no offer');
  for (const locale of ['vi', 'en'] as const) {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    const text = copy.signInProblems.school_not_here;
    assert.ok(text.includes('{school}'), `${locale}: names the school`);
    assert.ok(!text.includes(copy.signInProblems.unavailable), `${locale}: not "the server is not responding"`);
  }
  assert.match(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi.signInProblems.school_not_here, /chưa làm việc được với trường đó/);
});

test('sign-in goes through the client of the account\'s school', async () => {
  const { calls, clientFor } = loginRecorder();
  assert.equal((await signInAtSchool(clientFor, 'cn-sv001', 'p', true))?.issuer, 'truong-mau-certnet');
  assert.equal((await signInAtSchool(clientFor, 'sv001', 'p', true))?.issuer, 'truong-mau');
  assert.equal((await signInAtSchool(clientFor, 'sv001', 'p', false))?.issuer, 'truong-mau');
  assert.deepEqual(calls.map((call) => call.issuer), ['truong-mau-certnet', 'truong-mau', 'truong-mau']);
});

for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: the page shows the signed-in school's own name, never the other's`, () => {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    assert.equal(schoolCopyFor(copy, 'truong-mau'), copy, 'the first school\'s page is exactly as before');
    const certnet = schoolCopyFor(copy, 'truong-mau-certnet');
    assert.equal(certnet.universityName, copy.certnetUniversityName);
    assert.equal(certnet.crestLabel, copy.certnetCrestLabel);
    assert.notEqual(certnet.universityName, copy.universityName);
    assert.ok(!Object.values(certnet).includes(copy.universityName), 'the other school\'s name is nowhere in that copy');
  });

  test(`${locale}: an answer the page cannot use says so, never "the server is not responding"`, () => {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    const unusable = new PortalApiError('malformed', 'malformed portal response: offerUri');
    assert.equal(offerProblemFor(unusable), 'unusable');
    assert.equal(signInProblemFor(unusable), 'unusable');
    assert.equal(loadProblemFor(unusable), 'unusable');
    for (const text of [copy.offerProblems.unusable, copy.signInProblems.unusable, copy.loadProblems.unusable]) {
      assert.ok(text.trim().length > 20);
      assert.ok(!text.includes(copy.offerProblems.unavailable) && !text.includes(copy.loadProblems.unavailable));
    }
    assert.match(copy.offerProblems.unusable, locale === 'vi' ? /đã trả lời/ : /answered/);
  });
}

test('the new portal texts are filled in both languages, Vietnamese with its diacritics', () => {
  const pick = (copy: (typeof SCHOOL_PORTAL_PAGE_TRANSLATIONS)['vi']) => [
    copy.certnetUniversityName, copy.certnetCrestLabel, copy.signInProblems.unusable, copy.signInProblems.school_not_here,
    copy.offerProblems.unusable, copy.loadProblems.unusable,
  ];
  const vi = pick(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi);
  const en = pick(SCHOOL_PORTAL_PAGE_TRANSLATIONS.en);
  for (const text of [...vi, ...en]) assert.ok(text.trim().length > 0);
  for (const text of vi.slice(2)) assert.match(text, /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i);
  vi.forEach((text, index) => assert.notEqual(text, en[index], 'translated, not copied'));
});

// LG-03, LG-05, LG-19, LG-20: the demo says what it does not do (no data-model or API change behind these).
for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: the page states the demo limits of PIN next to QR, revoking within one sign-in, and one revoke ending one copy`, () => {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    const vi = locale === 'vi';
    assert.match(copy.issuedNotMine, vi ? /PIN hiện ngay cạnh mã QR/ : /PIN is shown next to the QR/);
    assert.match(copy.issuedNotMine, vi ? /Không phải bạn nhận\? Hãy thu hồi bản này ở danh sách bên dưới\./ : /not you who collected it\? Revoke this copy in the list below/);
    for (const text of [copy.reissueHint, copy.myDiplomasNote, copy.sharedAccountsNote]) {
      assert.match(text, vi ? /phòng đào tạo/ : /registrar/, 'after signing in again, ask the registrar');
    }
    assert.match(copy.reissueHint, vi ? /chỉ trong lần đăng nhập này/ : /only during this sign-in/);
    assert.match(copy.reissueHint, vi ? /không tự thay bản cũ/ : /does not replace the old one/, 'every collection is a new copy');
    assert.match(copy.revokePoints[2] ?? '', vi ? /Chỉ bản này bị thu hồi/ : /Only this copy is revoked/);
    assert.match(copy.confirmBody.revoke, vi ? /sinh viên vẫn nhận được một bản mới/ : /student can still collect a new one/);
  });
}

for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: a locked code says why and what to do (LG-13)`, () => {
    const copy = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale];
    assert.match(copy.lockedTitle, locale === 'vi' ? /Mã bị khóa vì đã nhập sai PIN quá 5 lần\./ : /locked.*more than 5 times/);
    assert.match(copy.lockedBody, locale === 'vi' ? /ai đó đang dùng ảnh mã của bạn\. Hãy tạo mã mới\./ : /picture of your code\. Create a new code\./);
  });
}

for (const locale of ['vi', 'en'] as const) {
  test(`${locale}: the 429 text names this sign-in, with the network only as a second possibility (LG-26)`, () => {
    const text = SCHOOL_PORTAL_PAGE_TRANSLATIONS[locale].offerProblems.too_many_offers;
    assert.match(text, locale === 'vi' ? /^Lần đăng nhập này đang giữ nhiều mã nhận bằng chưa dùng \(hoặc mạng bạn đang dùng đã giữ quá nhiều\)\. Hãy hủy mã cũ hoặc chờ vài phút\.$/ : /^This sign-in is holding many unused diploma codes \(or the network you are on is holding too many\)\. Cancel an old code or wait a few minutes\.$/);
    assert.doesNotMatch(text, /\b5\b|100/, 'no fixed network limit is promised');
  });
}

test('registrar list: copies of one student are told apart by the time and the last 6 characters of the id (LG-35)', () => {
  assert.equal(shortCredentialId('cm9x2k4abcDEF123456'), '123456');
  assert.equal(shortCredentialId('abc'), 'abc');
  assert.notEqual(shortCredentialId('same-student-aaaaaa'), shortCredentialId('same-student-bbbbbb'));
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi.columnIssued, 'Cấp lúc');
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.vi.columnCode, 'Mã');
  assert.equal(SCHOOL_PORTAL_PAGE_TRANSLATIONS.en.columnCode, 'Code');
});

test('lists reread themselves when the tab is visible again and every 30 s while visible, never with a dialog open (LG-21)', () => {
  mock.timers.enable({ apis: ['setInterval'] });
  try {
    const source = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    let reloads = 0;
    let dialogOpen = false;
    const stop = startAutoReload(() => { reloads += 1; }, () => dialogOpen, source as unknown as Document);

    mock.timers.tick(AUTO_RELOAD_MS - 1);
    assert.equal(reloads, 0);
    mock.timers.tick(1);
    assert.equal(reloads, 1, 'every 30 s while visible');

    dialogOpen = true;
    mock.timers.tick(AUTO_RELOAD_MS);
    assert.equal(reloads, 1, 'not while a confirmation dialog is open');
    dialogOpen = false;

    source.visibilityState = 'hidden';
    source.dispatchEvent(new Event('visibilitychange'));
    mock.timers.tick(AUTO_RELOAD_MS * 3);
    assert.equal(reloads, 1, 'nothing while the tab is hidden');

    source.visibilityState = 'visible';
    source.dispatchEvent(new Event('visibilitychange'));
    assert.equal(reloads, 2, 'at once when the tab is visible again');
    mock.timers.tick(AUTO_RELOAD_MS);
    assert.equal(reloads, 3, 'and every 30 s from then on');

    stop();
    mock.timers.tick(AUTO_RELOAD_MS * 2);
    source.dispatchEvent(new Event('visibilitychange'));
    assert.equal(reloads, 3, 'stopped');
  } finally {
    mock.timers.reset();
  }
});

test('a revocation on CertNet: "revoked" only once CertNet confirmed it; pending (also before any write is reported) and failed never claim it', async () => {
  const { awaitsCertNet, certNetRevocation, CERTNET_PENDING_RELOAD_MS } = await import('../src/identra/schoolPortalState');
  assert.equal(certNetRevocation({ status: 'revoked' }), null, 'X.509 rows keep their wording');
  assert.equal(certNetRevocation({ status: 'revoked', certnet: null }), 'pending');
  for (const state of ['pending', 'confirmed', 'failed'] as const) assert.equal(certNetRevocation({ status: 'revoked', certnet: state }), state);
  assert.equal(certNetRevocation({ status: 'valid', certnet: null }), null, 'only a revocation');
  assert.equal(awaitsCertNet([{ status: 'revoked', certnet: 'confirmed' }, { status: 'revoked', certnet: null }]), true);
  assert.equal(awaitsCertNet([{ status: 'revoked', certnet: 'confirmed' }, { status: 'revoked', certnet: 'failed' }, { status: 'revoked' }]), false);
  assert.equal(awaitsCertNet(null), false);
  // The answer to a status change sets the row's CertNet state; a 409 (no state given) keeps the one it had.
  const loaded = credentialsReducer(CREDENTIALS_LOADING, { type: 'loaded', items: [{ id: 'a', studentCode: 's', studentName: 'n', issuedAt: '2026-12-12T00:00:00.000Z', status: 'valid', canRevoke: true, certnet: null }], nextCursor: null, at: 0 });
  const revoked = credentialsReducer(loaded, { type: 'statusChanged', id: 'a', status: 'revoked', certnet: 'pending' });
  assert.equal(revoked.items?.[0]?.certnet, 'pending');
  assert.equal(credentialsReducer(revoked, { type: 'statusChanged', id: 'a', status: 'revoked' }).items?.[0]?.certnet, 'pending');
  // While one waits, the list rereads itself every few seconds (and, as any list, not while the tab is hidden).
  assert.ok(CERTNET_PENDING_RELOAD_MS >= 2_000 && CERTNET_PENDING_RELOAD_MS <= 10_000);
  mock.timers.enable({ apis: ['setInterval'] });
  try {
    const source = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState });
    let reloads = 0;
    const stop = startAutoReload(() => { reloads += 1; }, () => false, source as unknown as Document, CERTNET_PENDING_RELOAD_MS);
    mock.timers.tick(CERTNET_PENDING_RELOAD_MS * 2);
    assert.equal(reloads, 2);
    source.visibilityState = 'hidden';
    source.dispatchEvent(new Event('visibilitychange'));
    mock.timers.tick(CERTNET_PENDING_RELOAD_MS * 5);
    assert.equal(reloads, 2, 'nothing while hidden');
    stop();
  } finally {
    mock.timers.reset();
  }
});
