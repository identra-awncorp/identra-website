/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The verifier step's state machine: live states, server clock, recovery, expiry, problems from codes,
// and no polling or updates after abort.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createVerifierClient,
  PRESENTATION_CHECK_IDS,
  VerifierClientError,
  type SessionResult,
  type VerificationSession,
  type VerifierClient,
} from '@identra/sdk-client';
import {
  createSessionFollower,
  failureHintFor,
  INITIAL_VERIFIER_STEP_STATE,
  isFinalFailure,
  isSessionLockedResult,
  problemFor,
  readApplySession,
  runVerifierSession,
  secondsUntil,
  toCheckRows,
  toSharedFields,
  truncateText,
  verifierStepReducer,
  type VerifierStepEvent,
  type VerifierStepState,
} from '../src/identra/verifierSession';

const INPUT = { verifier: 'nha-tuyen-dung-mau', scenario: 'ung-tuyen' };
const FUTURE = '2099-01-01T00:00:00.000Z';
const NOW_ISO = () => new Date().toISOString();
const ID = 'sess_0123456789abcdef';
const QR = `openid4vp://?client_id=${encodeURIComponent(`x509_hash:${'A'.repeat(43)}`)}&request_uri=${encodeURIComponent('https://api-identra.awncorp.vn/oid4vp/request/req_0123456789abcdef')}`;
const okChecks = PRESENTATION_CHECK_IDS.map((id) => ({ id, ok: true, code: null }));

const passedResult: SessionResult = {
  ok: true,
  checks: okChecks,
  claims: { ho_ten: 'Nguyễn Minh Mẫu', nganh: 'Công nghệ thông tin' },
  issuer: { maToChuc: 'truong-mau', ten: 'Trường Đại học Mẫu (DEMO)' },
  verifiedAt: '2026-11-19T01:00:00.000Z',
};

const failedWith = (code: string): SessionResult => ({
  ok: false,
  checks: okChecks.map((check) => (check.id === 'status' ? { id: 'status', ok: false, code: code as never } : check)),
  verifiedAt: '2026-11-19T01:00:00.000Z',
});
const revokedResult = failedWith('REVOKED');

const session = (status: VerificationSession['status'], result?: SessionResult): VerificationSession => ({
  id: ID,
  status,
  verifier: { name: 'Nhà tuyển dụng mẫu (DEMO)' },
  expiresAt: FUTURE,
  serverTime: NOW_ISO(),
  ...(result ? { result } : {}),
});

const update = (s: VerificationSession, clockOffsetMs = 0): VerifierStepEvent => ({ type: 'update', session: s, clockOffsetMs });
const created: VerifierStepEvent = { type: 'created', sessionId: ID, qr: QR, expiresAt: FUTURE, clockOffsetMs: 0 };
const reduce = (events: VerifierStepEvent[]) => events.reduce(verifierStepReducer, INITIAL_VERIFIER_STEP_STATE);

const recorder = () => {
  const states: VerifierStepState[] = [];
  let state = INITIAL_VERIFIER_STEP_STATE;
  return {
    states,
    dispatch: (event: VerifierStepEvent) => {
      state = verifierStepReducer(state, event);
      states.push(state);
    },
    get state() { return state; },
  };
};

const fakeClient = (overrides: Partial<VerifierClient>): VerifierClient => ({
  createSession: async () => ({ id: ID, qr: QR, expiresAt: FUTURE, serverTime: NOW_ISO() }),
  getSession: async () => session('pending'),
  watchSession: async () => session('pending'),
  cancelSession: async () => undefined,
  ...overrides,
});

test('reducer: pending → request_retrieved → verified, keeping the server clock offset', () => {
  const state = reduce([{ type: 'start' }, created, update(session('pending')), update(session('request_retrieved'), -660_000)]);
  assert.equal(state.phase, 'waiting');
  assert.equal(state.phase === 'waiting' && state.status, 'request_retrieved');
  assert.equal(state.phase === 'waiting' && state.clockOffsetMs, -660_000);
  assert.equal(verifierStepReducer(state, update(session('verified', passedResult))).phase, 'verified');
});

test('reducer: the result decides, failures and expiry end the wait', () => {
  const waiting = reduce([{ type: 'start' }, created]);
  assert.equal(verifierStepReducer(waiting, update(session('failed', revokedResult))).phase, 'failed');
  assert.equal(verifierStepReducer(waiting, update(session('expired'))).phase, 'expired');
});

test('reducer: "reconnecting" clears on recovery and on any answer; late events are ignored', () => {
  const waiting = reduce([{ type: 'start' }, created]);
  const retrying = verifierStepReducer(waiting, { type: 'retrying' });
  assert.equal(retrying.phase === 'waiting' && retrying.reconnecting, true);
  const recovered = verifierStepReducer(retrying, { type: 'recovered' });
  assert.equal(recovered.phase === 'waiting' && recovered.reconnecting, false);
  const answered = verifierStepReducer(retrying, update(session('pending')));
  assert.equal(answered.phase === 'waiting' && answered.reconnecting, false);
  assert.equal(verifierStepReducer(waiting, update({ ...session('verified', passedResult), id: 'other_0123456789ab' })), waiting);
  assert.equal(verifierStepReducer(INITIAL_VERIFIER_STEP_STATE, { type: 'retrying' }), INITIAL_VERIFIER_STEP_STATE);
  const expired = verifierStepReducer(waiting, { type: 'expired' });
  assert.equal(verifierStepReducer(expired, update(session('verified', passedResult))), expired);
});

test('problems come from the error kind and status, never from a message', () => {
  const cases: Array<[VerifierClientError, string]> = [
    [new VerifierClientError('network', 'x'), 'network'],
    [new VerifierClientError('timeout', 'x'), 'network'],
    [new VerifierClientError('rate_limited', 'x', { status: 429, code: 'RATE_LIMITED' }), 'rate_limited'],
    [new VerifierClientError('http', 'x', { status: 400, code: 'VALIDATION_FAILED' }), 'rejected'],
    [new VerifierClientError('http', 'x', { status: 403, code: 'FORBIDDEN' }), 'rejected'],
    [new VerifierClientError('http', 'x', { status: 409, code: 'CONFLICT' }), 'rejected'],
    [new VerifierClientError('http', 'x', { status: 500, code: 'INTERNAL_ERROR' }), 'unavailable'],
    [new VerifierClientError('http', 'x', { status: 503, code: 'UNAVAILABLE' }), 'unavailable'],
    [new VerifierClientError('malformed', 'x'), 'unreadable'],
  ];
  for (const [error, problem] of cases) assert.equal(problemFor(error), problem, `${error.kind} ${error.status}`);
});

test('final failures (revoked, suspended, untrusted) differ from ones that may pass later', () => {
  assert.equal(isFinalFailure(toCheckRows(revokedResult)), true);
  assert.equal(isFinalFailure(toCheckRows(failedWith('SUSPENDED'))), true);
  assert.equal(isFinalFailure(toCheckRows(failedWith('STATUS_UNAVAILABLE'))), false);
  assert.equal(isFinalFailure(toCheckRows(passedResult)), false);
});

test('run: follows the session to a verified result and hands the creation clock to the watch', async () => {
  const log = recorder();
  let watchOptions: Record<string, unknown> = {};
  await runVerifierSession(fakeClient({
    createSession: async () => ({ id: ID, qr: QR, expiresAt: FUTURE, serverTime: '2026-11-19T00:00:00.000Z' }),
    watchSession: async (_id, options) => {
      watchOptions = { expiresAt: options?.expiresAt, serverTime: options?.serverTime };
      options?.onUpdate?.(session('pending'));
      options?.onError?.(new VerifierClientError('network', 'x'), { attempt: 1, retryInMs: 2 });
      options?.onRecover?.();
      options?.onUpdate?.(session('request_retrieved'));
      return session('verified', passedResult);
    },
  }), INPUT, { signal: new AbortController().signal, dispatch: log.dispatch, now: () => Date.parse('2026-11-19T00:11:00.000Z') });
  assert.deepEqual(log.states.map((state) => state.phase), ['creating', 'waiting', 'waiting', 'waiting', 'waiting', 'waiting', 'verified']);
  assert.deepEqual(watchOptions, { expiresAt: FUTURE, serverTime: '2026-11-19T00:00:00.000Z' });
  // The local clock is 11 minutes ahead of the server.
  const createdState = log.states[1]!;
  assert.equal(createdState.phase === 'waiting' && createdState.clockOffsetMs, -660_000);
  const recoveredState = log.states[4]!;
  assert.equal(recoveredState.phase === 'waiting' && recoveredState.reconnecting, false);
});

test('run: a revoked diploma ends in the failed phase with the status check failing', async () => {
  const log = recorder();
  await runVerifierSession(fakeClient({ watchSession: async () => session('failed', revokedResult) }), INPUT, {
    signal: new AbortController().signal,
    dispatch: log.dispatch,
  });
  assert.equal(log.state.phase, 'failed');
  assert.equal(log.state.phase === 'failed' && log.state.result.checks.find((c) => c.id === 'status')?.code, 'REVOKED');
});

test('run: a 429 records when a retry makes sense; a vanished session is expired', async () => {
  const log = recorder();
  await runVerifierSession(fakeClient({
    createSession: async () => { throw new VerifierClientError('rate_limited', 'HTTP 429', { status: 429, code: 'RATE_LIMITED', retryAfterSeconds: 30 }); },
  }), INPUT, { signal: new AbortController().signal, dispatch: log.dispatch, now: () => 1_000 });
  assert.deepEqual(log.state, { phase: 'error', problem: 'rate_limited', retryAt: 31_000 });

  const gone = recorder();
  await runVerifierSession(fakeClient({
    watchSession: async () => { throw new VerifierClientError('not_found', 'HTTP 404', { status: 404, code: 'NOT_FOUND' }); },
  }), INPUT, { signal: new AbortController().signal, dispatch: gone.dispatch });
  assert.equal(gone.state.phase, 'expired');
});

test('run: nothing is dispatched once aborted (dialog closed or page left)', async () => {
  const controller = new AbortController();
  const log = recorder();
  await runVerifierSession(fakeClient({
    createSession: async () => {
      controller.abort();
      return { id: ID, qr: QR, expiresAt: FUTURE, serverTime: NOW_ISO() };
    },
    watchSession: async (_id, options) => {
      options?.onUpdate?.(session('verified', passedResult));
      return session('verified', passedResult);
    },
  }), INPUT, { signal: controller.signal, dispatch: log.dispatch });
  assert.deepEqual(log.states.map((state) => state.phase), ['creating']);
});

const realClient = (respond: (url: string) => unknown, counter: { requests: number }) => createVerifierClient({
  baseUrl: 'https://api.example.test',
  fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
    counter.requests += 1;
    if (init?.signal?.aborted) throw init.signal.reason;
    return new Response(JSON.stringify(respond(String(input))), { status: String(input).endsWith('/sessions') ? 201 : 200 });
  }) as typeof fetch,
});

test('run with the real SDK client: no request and no state update after abort (unmount)', async () => {
  const counter = { requests: 0 };
  const client = realClient((url) => (url.endsWith('/v1/verification/sessions')
    ? { id: ID, qr: QR, expiresAt: FUTURE, serverTime: NOW_ISO() }
    : session('pending')), counter);
  const controller = new AbortController();
  const log = recorder();

  const run = runVerifierSession(client, INPUT, { signal: controller.signal, dispatch: log.dispatch, intervalMs: 5 });
  await new Promise((resolve) => setTimeout(resolve, 40));
  controller.abort();
  await run;
  const requestsAtAbort = counter.requests;
  const statesAtAbort = log.states.length;
  assert.ok(requestsAtAbort >= 2, 'it polled while open');
  await new Promise((resolve) => setTimeout(resolve, 60));
  assert.equal(counter.requests, requestsAtAbort, 'no polling after abort');
  assert.equal(log.states.length, statesAtAbort, 'no state update after abort');
});

test('run with the real SDK client: expiry follows the server clock, never polled past it', async () => {
  // The device clock is 31 minutes ahead; the session has 30 ms left on the server.
  for (const skewMs of [31 * 60_000, -11 * 60_000, 6 * 60_000]) {
    const counter = { requests: 0 };
    const serverNow = () => Date.now() - skewMs;
    const expiresAt = new Date(serverNow() + 30).toISOString();
    const client = createVerifierClient({
      baseUrl: 'https://api.example.test',
      now: () => Date.now(),
      fetch: (async (input: RequestInfo | URL) => {
        counter.requests += 1;
        const body = String(input).endsWith('/v1/verification/sessions')
          ? { id: ID, qr: QR, expiresAt, serverTime: new Date(serverNow()).toISOString() }
          : { ...session('pending'), expiresAt, serverTime: new Date(serverNow()).toISOString() };
        return new Response(JSON.stringify(body), { status: 200 });
      }) as typeof fetch,
    });
    const log = recorder();
    await runVerifierSession(client, INPUT, { signal: new AbortController().signal, dispatch: log.dispatch, intervalMs: 5 });
    assert.equal(log.state.phase, 'expired', `skew ${skewMs}`);
    const waitingStates = log.states.filter((state) => state.phase === 'waiting');
    assert.ok(waitingStates.length >= 1, `it waited first (skew ${skewMs})`);
    const requestsAtExpiry = counter.requests;
    await new Promise((resolve) => setTimeout(resolve, 40));
    assert.equal(counter.requests, requestsAtExpiry);
  }
});

test('shared fields: known claims first with labels, others kept as text, every value capped at 500 characters', () => {
  const fields = toSharedFields({ nganh: 'Kinh tế', extra_field: 'x'.repeat(900), ho_ten: 'Trần Thu Mẫu', nam_tot_nghiep: '2026' });
  assert.deepEqual(fields.map((field) => field.key), ['ho_ten', 'nganh', 'nam_tot_nghiep', null]);
  assert.equal(fields[2]?.value, '2026');
  assert.equal(Array.from(fields[3]!.value).length, 500);
  assert.equal(truncateText('ắ'.repeat(600)).length, 500);
  assert.equal(secondsUntil('2026-01-01T00:00:10Z', Date.parse('2026-01-01T00:00:00Z')), 10);
  assert.equal(secondsUntil('2026-01-01T00:00:00Z', Date.parse('2026-01-01T00:00:10Z')), 0);
});

test('run with a fake clock: the dialog reaches "expired" without waiting five minutes, and stops polling', async () => {
  // Each exchange takes two minutes of the fake clock (server and device agree); the session expires
  // five minutes after the start.
  let fakeNow = Date.parse('2026-11-19T10:00:00.000Z');
  const expiresAt = new Date(fakeNow + 5 * 60_000).toISOString();
  const requests: number[] = [];
  const client = createVerifierClient({
    baseUrl: 'https://api.example.test',
    now: () => fakeNow,
    fetch: (async (input: RequestInfo | URL) => {
      requests.push(fakeNow); // when the request leaves
      fakeNow += 2 * 60_000;
      const serverTime = new Date(fakeNow).toISOString();
      const body = String(input).endsWith('/v1/verification/sessions')
        ? { id: ID, qr: QR, expiresAt, serverTime }
        : { ...session('pending'), expiresAt, serverTime };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch,
  });
  const log = recorder();
  await runVerifierSession(client, INPUT, { signal: new AbortController().signal, dispatch: log.dispatch, intervalMs: 1, now: () => fakeNow });
  assert.equal(log.state.phase, 'expired');
  assert.ok(requests.every((at) => at < Date.parse(expiresAt)), 'no request at or after expiry');
  const count = requests.length;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(requests.length, count);
});

// ---- LG-01: a locked code is a problem of the code, never of a diploma ----------------------------------------

const lockedResult: SessionResult = {
  ok: false,
  checks: [{ id: 'holder_binding', ok: false, code: 'TOO_MANY_ATTEMPTS' }],
  verifiedAt: '2026-11-19T01:00:00.000Z',
};

test('LG-01 classifier: only a result whose single failing step is holder_binding TOO_MANY_ATTEMPTS is a locked session', () => {
  assert.equal(isSessionLockedResult(toCheckRows(lockedResult)), true);
  // Other single failures, and a lock mixed with a real failure, are not "locked".
  assert.equal(isSessionLockedResult(toCheckRows(revokedResult)), false);
  assert.equal(isSessionLockedResult(toCheckRows(failedWith('TOO_MANY_ATTEMPTS'))), false);
  assert.equal(isSessionLockedResult(toCheckRows({ ...lockedResult, checks: [...lockedResult.checks, { id: 'status', ok: false, code: 'REVOKED' }] })), false);
  assert.equal(isSessionLockedResult(toCheckRows(passedResult)), false);
});

// ---- LG-32: a suspension or an unrecognised issuer is not the last word -------------------------------------------

test('LG-32: the hint under a failure says which cases may change (suspended, untrusted issuer)', () => {
  assert.equal(failureHintFor(toCheckRows(failedWith('REVOKED'))), 'final');
  assert.equal(failureHintFor(toCheckRows(failedWith('SUSPENDED'))), 'suspended');
  assert.equal(failureHintFor(toCheckRows({ checks: okChecks.map((c) => (c.id === 'issuer_trust' ? { id: 'issuer_trust', ok: false, code: 'ISSUER_NOT_TRUSTED' as never } : c)) })), 'untrusted');
  assert.equal(failureHintFor(toCheckRows({ trustPath: 'did', checks: [{ id: 'did_resolution', ok: true, code: null }, { id: 'issuer_trust', ok: false, code: 'ISSUER_NOT_TRUSTED' as never }] })), 'untrusted');
  assert.equal(failureHintFor(toCheckRows(failedWith('STATUS_UNAVAILABLE'))), 'retry');
});

// ---- LG-14 and LG-04: a decline is final without a result; the first final answer of any followed session wins ----

test('LG-14: a declined session ends the wait without a result', () => {
  const waiting = reduce([{ type: 'start' }, created]);
  const declined = verifierStepReducer(waiting, update(session('declined')));
  assert.deepEqual(declined, { phase: 'declined', sessionId: ID });
  // A decline is final: nothing after it changes it.
  assert.equal(verifierStepReducer(declined, update(session('verified', passedResult))), declined);
});

test('LG-04: an answer of another followed session wins until a first final answer is shown; later ones are dropped', () => {
  const OLD = 'old_0123456789abcdef';
  const waiting = reduce([{ type: 'start' }, created]);
  const oldVerified: VerificationSession = { ...session('verified', passedResult), id: OLD };
  const shown = verifierStepReducer(waiting, { type: 'answer', session: oldVerified });
  assert.equal(shown.phase, 'verified');
  assert.equal(shown.phase === 'verified' && shown.sessionId, OLD);
  // First wins: the current session's later result, or another answer, does not replace it.
  assert.equal(verifierStepReducer(shown, { type: 'answer', session: { ...session('failed', revokedResult) } }), shown);
  assert.equal(verifierStepReducer(shown, update(session('failed', revokedResult))), shown);
  // It also wins over a new code that could not be made (error) or already ended (expired).
  const errored = verifierStepReducer(reduce([{ type: 'start' }]), { type: 'error', problem: 'rate_limited' });
  assert.equal(verifierStepReducer(errored, { type: 'answer', session: oldVerified }).phase, 'verified');
  assert.equal(verifierStepReducer(reduce([{ type: 'start' }]), { type: 'answer', session: { ...session('declined'), id: OLD } }).phase, 'declined');
  // Not an answer (still waiting, or expired): ignored.
  assert.equal(verifierStepReducer(waiting, { type: 'answer', session: { ...session('request_retrieved'), id: OLD } }), waiting);
  assert.equal(verifierStepReducer(waiting, { type: 'answer', session: { ...session('expired'), id: OLD } }), waiting);
  assert.equal(verifierStepReducer(INITIAL_VERIFIER_STEP_STATE, { type: 'answer', session: oldVerified }), INITIAL_VERIFIER_STEP_STATE);
});

// ---- LG-04, LG-15, LG-26: the codes of one dialog -----------------------------------------------------------------

const tick = () => new Promise<void>((resolve) => setImmediate(resolve));
const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => { items.set(key, value); },
    removeItem: (key: string) => { items.delete(key); },
  };
};
const codeId = (n: number) => `code_${String(n).padStart(12, '0')}`;

/** A server in memory: codes are created with ids code_1, code_2...; the test says what each one is told next. */
const fakeServer = () => {
  let count = 0;
  const watchers = new Map<string, { onUpdate: (s: VerificationSession) => void; resolve: (s: VerificationSession) => void; reject: (e: unknown) => void }>();
  const known = new Map<string, VerificationSession>();
  const cancelled: string[] = [];
  const answerOf = (id: string, status: VerificationSession['status'], result?: SessionResult): VerificationSession =>
    ({ ...session(status, result), id });
  const client: VerifierClient = {
    createSession: async () => {
      count += 1;
      const id = codeId(count);
      known.set(id, answerOf(id, 'pending'));
      return { id, qr: QR, expiresAt: FUTURE, serverTime: NOW_ISO() };
    },
    getSession: async (id) => {
      const found = known.get(id);
      if (!found) throw new VerifierClientError('not_found', 'gone');
      return found;
    },
    cancelSession: async (id) => { cancelled.push(id); known.set(id, answerOf(id, 'expired')); },
    watchSession: (id, options = {}) => new Promise((resolve, reject) => {
      watchers.set(id, { onUpdate: options.onUpdate ?? (() => undefined), resolve, reject });
      options.signal?.addEventListener('abort', () => reject(options.signal?.reason ?? new Error('aborted')));
      const first = known.get(id);
      if (first) {
        options.onUpdate?.(first);
        if (first.status === 'verified' || first.status === 'failed' || first.status === 'declined' || first.status === 'expired') resolve(first);
      }
    }),
  };
  /** The server tells the page about a code: the next poll answers with it. */
  const tell = (id: string, status: VerificationSession['status'], result?: SessionResult) => {
    const next = answerOf(id, status, result);
    known.set(id, next);
    const watcher = watchers.get(id);
    watcher?.onUpdate(next);
    if (status === 'verified' || status === 'failed' || status === 'declined' || status === 'expired') watcher?.resolve(next);
  };
  return { client, tell, cancelled, known };
};

const dialog = () => {
  const server = fakeServer();
  const storage = memoryStorage();
  const log = recorder();
  const follower = createSessionFollower(server.client, INPUT, { dispatch: log.dispatch, storage, intervalMs: 1 });
  return { ...server, storage, log, follower };
};

test('LG-26: closing the dialog cancels a code nobody scanned, and forgets it', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  assert.equal(d.log.state.phase, 'waiting');
  assert.ok(d.storage.items.has('identra-apply-session'));
  d.follower.close();
  await tick();
  assert.deepEqual(d.cancelled, [codeId(1)]);
  assert.equal(d.storage.items.has('identra-apply-session'), false);
});

test('LG-26 and LG-15: closing the dialog does not cancel a code a phone scanned, and the tab keeps it', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.tell(codeId(1), 'request_retrieved');
  d.follower.close();
  await tick();
  assert.deepEqual(d.cancelled, []);
  assert.equal(JSON.parse(d.storage.items.get('identra-apply-session') ?? '{}').id, codeId(1));
});

test('LG-26: «Tạo mã mới» over a code nobody scanned cancels the old one; the new one is on screen', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.follower.start();
  await tick();
  assert.deepEqual(d.cancelled, [codeId(1)]);
  const state = d.log.state;
  assert.equal(state.phase === 'waiting' && state.sessionId, codeId(2));
});

test('LG-04: «Tạo mã mới» over a scanned code keeps following it; its result shows and stops the new one', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.tell(codeId(1), 'request_retrieved');
  d.follower.start();
  await tick();
  assert.deepEqual(d.cancelled, []);
  assert.equal(d.log.state.phase === 'waiting' && d.log.state.sessionId, codeId(2));
  // The phone answers the OLD code.
  d.tell(codeId(1), 'verified', passedResult);
  await tick();
  const state = d.log.state;
  assert.equal(state.phase, 'verified');
  assert.equal(state.phase === 'verified' && state.sessionId, codeId(1));
  // The new code, nobody scanned, is cancelled; what the tab remembers is the answered one.
  assert.deepEqual(d.cancelled, [codeId(2)]);
  assert.equal(JSON.parse(d.storage.items.get('identra-apply-session') ?? '{}').id, codeId(1));
  // A late answer of the new code changes nothing.
  d.tell(codeId(2), 'failed', revokedResult);
  await tick();
  assert.equal(d.log.state.phase, 'verified');
});

test('LG-04: at most two codes are live: a third drops the oldest scanned one; a decline is a final answer too', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.tell(codeId(1), 'request_retrieved');
  d.follower.start();
  await tick();
  d.tell(codeId(2), 'request_retrieved');
  d.follower.start();
  await tick();
  assert.deepEqual(d.cancelled, []);
  // Code 1 is no longer followed: its answer does not reach the page. Code 2's does.
  d.tell(codeId(1), 'verified', passedResult);
  await tick();
  assert.equal(d.log.state.phase, 'waiting');
  d.tell(codeId(2), 'declined');
  await tick();
  assert.equal(d.log.state.phase, 'declined');
});

test('LG-15: a reopened dialog goes straight to the waiting state or the result of the remembered session', async () => {
  const first = dialog();
  first.follower.start();
  await tick();
  const stored = JSON.parse(first.storage.items.get('identra-apply-session') ?? '{}') as Record<string, unknown>;
  assert.deepEqual(Object.keys(stored).sort(), ['expiresAt', 'id', 'qr']);
  assert.ok(!/ho_ten|Nguyễn/.test(JSON.stringify(stored)), 'no claims are stored');
  first.tell(codeId(1), 'request_retrieved');

  // Reopened: the same server and tab, a new dialog.
  const log = recorder();
  const second = createSessionFollower(first.client, INPUT, { dispatch: log.dispatch, storage: first.storage, intervalMs: 1 });
  second.resume();
  await tick();
  assert.equal(log.state.phase === 'waiting' && log.state.status, 'request_retrieved');
  assert.equal(log.state.phase === 'waiting' && log.state.qr, QR);
  // The phone answered while the dialog was closed: reopened, the result is there.
  first.known.set(codeId(1), { ...session('verified', passedResult), id: codeId(1) });
  const third = recorder();
  createSessionFollower(first.client, INPUT, { dispatch: third.dispatch, storage: first.storage, intervalMs: 1 }).resume();
  await tick();
  assert.equal(third.state.phase, 'verified');
  second.close();
});

test('LG-15: closing the dialog after its result was shown forgets the session; a reopened dialog starts afresh (the next visitor does not see it)', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.tell(codeId(1), 'verified', passedResult);
  await tick();
  assert.equal(d.log.state.phase, 'verified');
  assert.ok(d.storage.items.has('identra-apply-session'), 'kept while the result is on screen (a reload shows it again)');
  d.follower.close();
  assert.equal(d.storage.items.has('identra-apply-session'), false);
  const log = recorder();
  createSessionFollower(d.client, INPUT, { dispatch: log.dispatch, storage: d.storage, intervalMs: 1 }).resume();
  await tick();
  assert.notEqual(log.state.phase, 'verified');
});

test('LG-15: «Tạo mã mới» forgets the remembered session; a gone or expired one is forgotten and the start screen stays', async () => {
  const d = dialog();
  d.follower.start();
  await tick();
  d.tell(codeId(1), 'request_retrieved');
  d.follower.close();
  d.follower.start();
  await tick();
  assert.equal(JSON.parse(d.storage.items.get('identra-apply-session') ?? '{}').id, codeId(2));

  const gone = memoryStorage();
  gone.setItem('identra-apply-session', JSON.stringify({ id: codeId(9), expiresAt: FUTURE, qr: QR }));
  const log = recorder();
  createSessionFollower(d.client, INPUT, { dispatch: log.dispatch, storage: gone, intervalMs: 1 }).resume();
  await tick();
  assert.equal(log.state.phase, 'idle');
  assert.equal(gone.items.has('identra-apply-session'), false);
});

test('LG-15: the remembered session is read only while it is well formed and not older than the server keeps it', () => {
  const key = 'identra-apply-session';
  const at = (expiresAt: string, extra: Record<string, unknown> = {}) => {
    const storage = memoryStorage();
    storage.setItem(key, JSON.stringify({ id: codeId(1), expiresAt, ...extra }));
    return storage;
  };
  const expiry = Date.parse('2026-12-04T10:05:00.000Z');
  // Created at 10:00, so the server keeps it until 10:30: 25 minutes after the code's own expiry.
  assert.equal(readApplySession(at('2026-12-04T10:05:00.000Z'), expiry + 24 * 60_000)?.id, codeId(1));
  assert.equal(readApplySession(at('2026-12-04T10:05:00.000Z'), expiry + 25 * 60_000), null);
  assert.equal(readApplySession(at('2026-12-04T10:05:00.000Z', { qr: 'https://evil.example/x' }), expiry)?.qr, null);
  assert.equal(readApplySession(at('2026-12-04T10:05:00.000Z', { qr: QR }), expiry)?.qr, QR);
  for (const bad of ['not json', '"text"', '{"id":"short","expiresAt":"2026-12-04T10:05:00.000Z"}', `{"id":"${codeId(1)}","expiresAt":"never"}`, 'null']) {
    const storage = memoryStorage();
    storage.setItem(key, bad);
    assert.equal(readApplySession(storage, expiry), null, bad);
  }
  assert.equal(readApplySession(null, expiry), null);
});
