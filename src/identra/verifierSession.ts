/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  isTerminalStatus,
  isValidVerifierQr,
  serverClockOffset,
  type CheckId,
  type ClaimValue,
  type CreatedSession,
  type ErrorCode,
  type SessionResult,
  type SessionStatus,
  type VerificationSession,
  type VerifierClient,
  type VerifierClientError,
} from '@identra/sdk-client';
import { sanitizeIssuerDisplayName } from '@identra/sdk-core/text';
import { MAX_FIELD_LENGTH } from './schoolPortalClient';

// The verifier step of the apply-job demo as a small state machine (vc-api.md section 6).
// Stable keys only: every sentence is chosen at render time from the translations.
// Countdowns use the server clock: `clockOffsetMs` = serverTime - local time when the answer arrived.

export type VerifierProblem = 'network' | 'rate_limited' | 'unavailable' | 'rejected' | 'unreadable';

export type VerifierStepState =
  | { phase: 'idle' }
  | { phase: 'creating' }
  | {
      phase: 'waiting';
      sessionId: string;
      qr: string;
      expiresAt: string;
      clockOffsetMs: number;
      status: 'pending' | 'request_retrieved';
      reconnecting: boolean;
    }
  | { phase: 'verified' | 'failed'; sessionId: string; verifierName: string; result: SessionResult }
  /** A phone that scanned the code answered "do not share" (LG-14): nothing was checked, there is no result. */
  | { phase: 'declined'; sessionId: string }
  | { phase: 'expired' }
  | { phase: 'error'; problem: VerifierProblem; retryAt: number | null };

export type VerifierStepEvent =
  | { type: 'start' }
  | { type: 'created'; sessionId: string; qr: string; expiresAt: string; clockOffsetMs: number }
  | { type: 'update'; session: VerificationSession; clockOffsetMs: number }
  /** A final answer of another session the dialog still follows (an older code a phone had scanned): the first one wins. */
  | { type: 'answer'; session: VerificationSession }
  | { type: 'retrying' }
  | { type: 'recovered' }
  | { type: 'expired' }
  /** `retryAt`: local time before which a retry is pointless (from a 429's Retry-After). */
  | { type: 'error'; problem: VerifierProblem; retryAt?: number }
  | { type: 'reset' };

export const INITIAL_VERIFIER_STEP_STATE: VerifierStepState = { phase: 'idle' };

/** The final state a session's answer leads to (a result, or a decline), or null while it has none. */
const answerState = (session: VerificationSession): VerifierStepState | null => {
  if (session.status === 'declined') return { phase: 'declined', sessionId: session.id };
  if ((session.status === 'verified' || session.status === 'failed') && session.result) {
    // The result decides the outcome; the client already rejects a status that disagrees with it.
    return {
      phase: session.result.ok ? 'verified' : 'failed',
      sessionId: session.id,
      verifierName: session.verifier.name,
      result: session.result,
    };
  }
  return null;
};

export const isAnswered = (session: VerificationSession): boolean => answerState(session) !== null;

export const verifierStepReducer = (state: VerifierStepState, event: VerifierStepEvent): VerifierStepState => {
  switch (event.type) {
    case 'reset':
      return INITIAL_VERIFIER_STEP_STATE;
    case 'start':
      return { phase: 'creating' };
    case 'created':
      return state.phase === 'creating'
        ? {
            phase: 'waiting',
            sessionId: event.sessionId,
            qr: event.qr,
            expiresAt: event.expiresAt,
            clockOffsetMs: event.clockOffsetMs,
            status: 'pending',
            reconnecting: false,
          }
        : state;
    case 'expired':
      if (state.phase === 'creating') return { phase: 'error', problem: 'unavailable', retryAt: null };
      return state.phase === 'waiting' ? { phase: 'expired' } : state;
    case 'retrying':
      return state.phase === 'waiting' ? { ...state, reconnecting: true } : state;
    case 'recovered':
      return state.phase === 'waiting' && state.reconnecting ? { ...state, reconnecting: false } : state;
    case 'error':
      return state.phase === 'creating' || state.phase === 'waiting'
        ? { phase: 'error', problem: event.problem, retryAt: event.retryAt ?? null }
        : state;
    case 'update': {
      if (state.phase !== 'waiting' || event.session.id !== state.sessionId) return state;
      const { session } = event;
      if (session.status === 'expired') return { phase: 'expired' };
      const answered = answerState(session);
      if (answered) return answered;
      if (session.status === 'pending' || session.status === 'request_retrieved') {
        return {
          ...state,
          status: session.status,
          expiresAt: session.expiresAt,
          clockOffsetMs: event.clockOffsetMs,
          reconnecting: false,
        };
      }
      return state;
    }
    case 'answer': {
      if (state.phase === 'idle' || state.phase === 'verified' || state.phase === 'failed' || state.phase === 'declined') return state;
      return answerState(event.session) ?? state;
    }
    default:
      return state;
  }
};

/** Branches on the client error's kind and code, never on a message. */
export const problemFor = (error: unknown): VerifierProblem => {
  const { kind, status } = (error as Partial<VerifierClientError> | null) ?? {};
  if (kind === 'network' || kind === 'timeout') return 'network';
  if (kind === 'rate_limited') return 'rate_limited';
  if (kind === 'malformed') return 'unreadable';
  if (kind === 'http' && status !== undefined && status >= 400 && status < 500) return 'rejected';
  return 'unavailable';
};

/**
 * Creates a session and follows it to its end. Every dispatch is dropped once `signal` is aborted,
 * so a closed dialog or an unmounted page never receives a late state update.
 *
 * `resume`: follow a session the page made earlier (LG-15) instead of creating one. When it cannot be picked up
 * (gone, expired, or still waiting without its QR) the state goes back to idle and `onResumeFailed` is called.
 */
export const runVerifierSession = async (
  client: VerifierClient,
  input: { verifier: string; scenario: string },
  options: {
    signal: AbortSignal;
    dispatch: (event: VerifierStepEvent) => void;
    intervalMs?: number;
    now?: () => number;
    resume?: { id: string; qr: string | null };
    onResumeFailed?: () => void;
  },
): Promise<void> => {
  const { signal, resume } = options;
  const now = options.now ?? Date.now;
  const dispatch = (event: VerifierStepEvent) => {
    if (!signal.aborted) options.dispatch(event);
  };

  dispatch({ type: 'start' });
  try {
    let created: CreatedSession;
    if (resume) {
      const found = await client.getSession(resume.id, { signal }).catch((error: unknown) => {
        if (signal.aborted) throw error;
        return null;
      });
      if (!found || found.status === 'expired' || (!resume.qr && !isTerminalStatus(found.status))) {
        dispatch({ type: 'reset' });
        if (!signal.aborted) options.onResumeFailed?.();
        return;
      }
      created = { id: found.id, qr: resume.qr ?? '', expiresAt: found.expiresAt, serverTime: found.serverTime };
      dispatch({ type: 'created', sessionId: created.id, qr: created.qr, expiresAt: created.expiresAt, clockOffsetMs: serverClockOffset(created.serverTime, now()) });
      dispatch({ type: 'update', session: found, clockOffsetMs: serverClockOffset(found.serverTime, now()) });
    } else {
      created = await client.createSession(input, { signal });
      dispatch({
        type: 'created',
        sessionId: created.id,
        qr: created.qr,
        expiresAt: created.expiresAt,
        clockOffsetMs: serverClockOffset(created.serverTime, now()),
      });
    }
    const final = await client.watchSession(created.id, {
      signal,
      intervalMs: options.intervalMs ?? 1000,
      expiresAt: created.expiresAt,
      serverTime: created.serverTime,
      onUpdate: (session) => dispatch({ type: 'update', session, clockOffsetMs: serverClockOffset(session.serverTime, now()) }),
      onError: () => dispatch({ type: 'retrying' }),
      onRecover: () => dispatch({ type: 'recovered' }),
    });
    dispatch({ type: 'update', session: final, clockOffsetMs: serverClockOffset(final.serverTime, now()) });
  } catch (error) {
    if (signal.aborted) return;
    // A session that disappeared from the server has expired from the user's point of view.
    if ((error as Partial<VerifierClientError> | null)?.kind === 'not_found') {
      dispatch({ type: 'expired' });
      return;
    }
    const retryAfterSeconds = (error as Partial<VerifierClientError> | null)?.retryAfterSeconds;
    dispatch({
      type: 'error',
      problem: problemFor(error),
      ...(retryAfterSeconds !== undefined && { retryAt: now() + retryAfterSeconds * 1000 }),
    });
  }
};

// ---- The session a reloaded or reopened dialog picks up again (LG-15) --------------------------------------

export const APPLY_SESSION_KEY = 'identra-apply-session';
/** The server keeps a session and its result 30 minutes from creation; a code lives 5, so that is 25 after `expiresAt`. */
const APPLY_SESSION_KEPT_AFTER_EXPIRY_MS = 25 * 60_000;
const SESSION_ID = /^[A-Za-z0-9_-]{16,256}$/;

/** What the tab remembers: the id and times of a session, and its QR while it may still be waiting. Never a claim. */
export interface StoredApplySession { id: string; expiresAt: string; qr: string | null }
export type SessionStorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/** The tab's sessionStorage, or null when the browser refuses it (private mode, blocked storage). */
export const tabStorage = (): SessionStorageLike | null => {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
};

export const writeApplySession = (storage: SessionStorageLike | null, value: StoredApplySession): void => {
  try {
    storage?.setItem(APPLY_SESSION_KEY, JSON.stringify({ id: value.id, expiresAt: value.expiresAt, ...(value.qr ? { qr: value.qr } : {}) }));
  } catch {
    // No storage: the dialog simply cannot be picked up again.
  }
};

/** Forgets the stored session; with `onlyId`, only when it is that session. */
export const clearApplySession = (storage: SessionStorageLike | null, onlyId?: string): void => {
  try {
    if (!storage) return;
    if (onlyId !== undefined && readApplySession(storage, Number.NEGATIVE_INFINITY)?.id !== onlyId) return;
    storage.removeItem(APPLY_SESSION_KEY);
  } catch {
    // Nothing to clear.
  }
};

/** The stored session when it is well formed and not older than the server keeps it (30 minutes from creation), else null. */
export const readApplySession = (storage: SessionStorageLike | null, now: number, apiOrigin?: string): StoredApplySession | null => {
  try {
    const raw = storage?.getItem(APPLY_SESSION_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return null;
    const { id, expiresAt, qr } = value as Record<string, unknown>;
    if (typeof id !== 'string' || !SESSION_ID.test(id) || typeof expiresAt !== 'string') return null;
    const expiry = Date.parse(expiresAt);
    if (Number.isNaN(expiry) || now - expiry >= APPLY_SESSION_KEPT_AFTER_EXPIRY_MS) return null;
    return { id, expiresAt, qr: typeof qr === 'string' && isValidVerifierQr(qr, apiOrigin) ? qr : null };
  } catch {
    return null;
  }
};

/** A code the dialog still follows. `status` is what the server last said ('unknown' until a resumed session was read). */
interface FollowedRun {
  controller: AbortController;
  id: string | null;
  status: SessionStatus | 'unknown';
}

export interface SessionFollower {
  /** A new code («Tạo mã mới»): forgets the stored session; a code nobody scanned is cancelled, one a phone scanned stays followed. */
  start(): void;
  /** Picks up the session the tab remembers, when the server still keeps it (LG-15). */
  resume(): void;
  /**
   * The dialog closes or the page is left: stops polling; a code nobody scanned is cancelled, a scanned one is kept (LG-26).
   * After a final answer was shown, the stored session is forgotten too: a reopened dialog starts with a new code.
   */
  close(): void;
}

/**
 * The codes of one dialog. The last one is on screen; a code that a phone has already scanned (`request_retrieved`) stays
 * followed when a new one is made, so at most two are live, and the first final answer of either wins and stops the other
 * (LG-04). A code nobody scanned is cancelled on the server when replaced or when the dialog closes, best effort (LG-26).
 * The tab remembers the session on screen (id, times, QR; never a claim) so a reopened or reloaded dialog finds it (LG-15).
 */
export const createSessionFollower = (
  client: VerifierClient,
  input: { verifier: string; scenario: string },
  options: {
    dispatch: (event: VerifierStepEvent) => void;
    storage: SessionStorageLike | null;
    apiOrigin?: string;
    intervalMs?: number;
    now?: () => number;
  },
): SessionFollower => {
  const { dispatch, storage } = options;
  const now = options.now ?? Date.now;
  let runs: FollowedRun[] = [];
  /** A final answer was put on screen: closing the dialog afterwards forgets it (the next visitor of this tab starts afresh). */
  let answerShown = false;

  const end = (run: FollowedRun) => {
    run.controller.abort();
    runs = runs.filter((other) => other !== run);
    if (run.id && run.status === 'pending') {
      void client.cancelSession(run.id).catch(() => undefined);
      clearApplySession(storage, run.id);
    }
  };

  const follow = (resume?: { id: string; qr: string | null }) => {
    const run: FollowedRun = { controller: new AbortController(), id: resume?.id ?? null, status: resume ? 'unknown' : 'pending' };
    for (const older of runs) {
      if (resume || older.status !== 'request_retrieved' || older !== runs[runs.length - 1]) end(older);
    }
    runs = [...runs, run];
    const forget = () => { runs = runs.filter((other) => other !== run); };
    const onEvent = (event: VerifierStepEvent) => {
      const onScreen = runs[runs.length - 1] === run;
      if (event.type === 'created') {
        run.id = event.sessionId;
        if (!resume) writeApplySession(storage, { id: event.sessionId, expiresAt: event.expiresAt, qr: event.qr });
      } else if (event.type === 'update') {
        run.status = event.session.status;
        if (isAnswered(event.session)) {
          for (const other of runs) if (other !== run) end(other);
          writeApplySession(storage, { id: event.session.id, expiresAt: event.session.expiresAt, qr: null });
          dispatch({ type: 'answer', session: event.session });
          answerShown = true;
          return;
        }
        if (event.session.status === 'expired') {
          forget();
          clearApplySession(storage, event.session.id);
        }
      } else if (event.type === 'expired' || event.type === 'error' || event.type === 'reset') {
        forget();
        if (event.type === 'expired' && run.id) clearApplySession(storage, run.id);
      }
      if (onScreen) dispatch(event);
    };
    void runVerifierSession(client, input, {
      signal: run.controller.signal,
      dispatch: onEvent,
      ...(options.intervalMs !== undefined && { intervalMs: options.intervalMs }),
      now,
      ...(resume && { resume, onResumeFailed: () => clearApplySession(storage, resume.id) }),
    });
  };

  return {
    start() {
      clearApplySession(storage);
      answerShown = false;
      follow();
    },
    resume() {
      const stored = readApplySession(storage, now(), options.apiOrigin);
      if (stored) follow({ id: stored.id, qr: stored.qr });
    },
    close() {
      for (const run of [...runs]) end(run);
      if (answerShown) clearApplySession(storage);
    },
  };
};

// ---- What the result screen shows -------------------------------------------------------------

export const KNOWN_CHECK_IDS = [
  'structure',
  'algorithm',
  'certificate_chain',
  // Step 3 of the CertNet path (ADR-0020), where the X.509 path has certificate_chain.
  'did_resolution',
  'signature',
  'validity_time',
  'credential_type',
  'issuer_trust',
  'status',
  'holder_binding',
  'product_chain',
  'query',
] as const satisfies readonly CheckId[];

export type KnownCheckId = typeof KNOWN_CHECK_IDS[number];
/** `issuer_trust_certnet`: issuer_trust of the CertNet path, which asks CertNet, not Identra's trust list. */
export type CheckLabelKey = KnownCheckId | 'issuer_trust_certnet' | 'other';
/**
 * SDK codes, plus the page's own sentences for the CertNet path's issuer_trust codes (the same codes mean
 * CertNet there, not Identra's trust list).
 */
export type FailureReasonKey = ErrorCode | 'CERTNET_ISSUER_NOT_TRUSTED' | 'CERTNET_REGISTRY_UNAVAILABLE' | 'UNKNOWN';

export const ALL_ERROR_CODES = [
  'MALFORMED', 'TYP_INVALID', 'TOO_LARGE', 'ALG_NOT_ALLOWED',
  'CERT_CHAIN_MALFORMED', 'CERT_CHAIN_UNTRUSTED', 'CERT_NOT_YET_VALID', 'CERT_EXPIRED',
  'CERT_CONSTRAINT_INVALID', 'CERT_KEY_NOT_ALLOWED', 'ISSUER_MISMATCH', 'SIGNATURE_INVALID',
  'NOT_YET_VALID', 'EXPIRED', 'VCT_UNSUPPORTED', 'ISSUER_NOT_TRUSTED', 'TRUST_LIST_UNAVAILABLE',
  'REVOKED', 'SUSPENDED', 'STATUS_UNAVAILABLE', 'DISCLOSURE_INVALID', 'KB_INVALID',
  'NONCE_MISMATCH', 'AUD_MISMATCH', 'CHAIN_BROKEN', 'CLIENT_ID_MISMATCH', 'VERIFIER_NOT_TRUSTED',
  'DID_RESOLUTION_FAILED', 'DID_RESOLUTION_UNAVAILABLE', 'KEY_NOT_FOUND', 'SKIPPED',
  // Wallet operation codes (SDK architecture section 8): never in a verifier result, but every code has a sentence.
  'OFFER_INVALID', 'TRUST_PATH_UNSUPPORTED', 'URL_NOT_ALLOWED', 'TX_CODE_WRONG', 'TX_CODE_REQUIRED', 'OFFER_EXPIRED', 'NETWORK_ERROR', 'ISSUER_ERROR',
  'CREDENTIAL_INVALID', 'CNF_MISMATCH', 'CLAIMS_INCOMPLETE', 'STORAGE_ERROR', 'CREDENTIAL_NOT_FOUND',
  'QUERY_NOT_SATISFIED', 'TOO_MANY_ATTEMPTS', 'REQUEST_INVALID', 'REQUEST_EXPIRED', 'VERIFIER_ERROR', 'KEY_INVALIDATED',
  'USER_CANCELLED', 'DEVICE_LOCKED', 'OFFER_LOCKED', 'REQUEST_ANSWERED', 'ACCESS_DENIED',
] as const satisfies readonly ErrorCode[];

/** Failures that may pass on a later try (a service did not answer); every other failure is final for this diploma. */
export const RETRYABLE_REASONS: ReadonlySet<FailureReasonKey> = new Set([
  'STATUS_UNAVAILABLE',
  'TRUST_LIST_UNAVAILABLE',
  'DID_RESOLUTION_UNAVAILABLE',
  'CERTNET_REGISTRY_UNAVAILABLE',
]);

const isKnownCheckId = (id: string): id is KnownCheckId => (KNOWN_CHECK_IDS as readonly string[]).includes(id);
const isKnownErrorCode = (code: string): code is ErrorCode => (ALL_ERROR_CODES as readonly string[]).includes(code);

export interface CheckRow {
  labelKey: CheckLabelKey;
  outcome: 'passed' | 'failed' | 'skipped';
  /** Only for failed checks: chosen from the code, never from a message. */
  reasonKey: FailureReasonKey | null;
}

/**
 * A service did not answer (trust list, status list, CertNet's resolver or registry, on either path):
 * nothing was proven about the diploma, so the step reads "not checked" (amber, as on the product page),
 * never as a failure of the diploma. The same reasons are the ones a new try may settle.
 */
export const isUncheckedRow = (row: CheckRow): boolean => row.outcome === 'failed' && RETRYABLE_REASONS.has(row.reasonKey ?? 'UNKNOWN');

/** Failed only because a service did not answer: no proven problem among the checks. */
export const isUncheckedResult = (rows: CheckRow[]): boolean => {
  const failed = rows.filter((row) => row.outcome === 'failed');
  return failed.length > 0 && failed.every(isUncheckedRow);
};

/** The issuer was (or was to be) recognised through CertNet: a success says so, a failure has that path's step 3. */
export const isCertNetResult = (result: Pick<SessionResult, 'checks' | 'trustPath'>): boolean =>
  result.trustPath === 'did' || result.checks.some((check) => check.id === 'did_resolution');

const CERTNET_TRUST_REASONS: Partial<Record<ErrorCode, FailureReasonKey>> = {
  ISSUER_NOT_TRUSTED: 'CERTNET_ISSUER_NOT_TRUSTED',
  TRUST_LIST_UNAVAILABLE: 'CERTNET_REGISTRY_UNAVAILABLE',
};

export const toCheckRows = (result: Pick<SessionResult, 'checks' | 'trustPath'>): CheckRow[] => {
  const certnet = isCertNetResult(result);
  return result.checks.map((check) => {
    const outcome = check.ok ? 'passed' : check.skipped || check.code === 'SKIPPED' ? 'skipped' : 'failed';
    const code: FailureReasonKey = check.code !== null && isKnownErrorCode(check.code) ? check.code : 'UNKNOWN';
    const certnetTrust = certnet && check.id === 'issuer_trust';
    return {
      labelKey: certnetTrust ? 'issuer_trust_certnet' : isKnownCheckId(check.id) ? check.id : 'other',
      outcome,
      reasonKey: outcome !== 'failed' ? null : certnetTrust ? CERTNET_TRUST_REASONS[code as ErrorCode] ?? code : code,
    };
  });
};

/**
 * The checks in four plain statements: who signed (and is the signer recognised), unchanged since issued,
 * still valid, sent by the holder for this request. A group fails if any of its checks failed, is "not
 * checked" if any was skipped, and passes only when all of its checks passed.
 */
export const CHECK_GROUPS = {
  signer: ['certificate_chain', 'did_resolution', 'issuer_trust', 'issuer_trust_certnet'],
  unchanged: ['structure', 'algorithm', 'signature', 'product_chain', 'other'],
  valid: ['validity_time', 'status'],
  holder: ['holder_binding', 'credential_type', 'query'],
} as const satisfies Record<string, readonly CheckLabelKey[]>;

export type CheckGroupId = keyof typeof CHECK_GROUPS;

export interface CheckGroup {
  id: CheckGroupId;
  /** `unchecked`: its only failures are CertNet not answering. */
  outcome: 'passed' | 'failed' | 'unchecked' | 'skipped';
  rows: CheckRow[];
}

export const groupCheckRows = (rows: CheckRow[]): CheckGroup[] =>
  (Object.keys(CHECK_GROUPS) as CheckGroupId[]).flatMap((id) => {
    const members = rows.filter((row) => (CHECK_GROUPS[id] as readonly CheckLabelKey[]).includes(row.labelKey));
    if (members.length === 0) return [];
    const outcome = members.some((row) => row.outcome === 'failed' && !isUncheckedRow(row)) ? 'failed'
      : members.some(isUncheckedRow) ? 'unchecked'
        : members.some((row) => row.outcome === 'skipped') ? 'skipped' : 'passed';
    return [{ id, outcome, rows: members }];
  });

/** The first failed check, which is what the result's headline explains. */
export const firstFailure = (rows: CheckRow[]): CheckRow | null => rows.find((row) => row.outcome === 'failed') ?? null;

/** True when trying again with the same diploma cannot help (revoked, suspended, untrusted issuer, ...). */
export const isFinalFailure = (rows: CheckRow[]): boolean => {
  const failure = firstFailure(rows);
  return failure !== null && !RETRYABLE_REASONS.has(failure.reasonKey ?? 'UNKNOWN');
};

/**
 * A result whose only failing step is `holder_binding: TOO_MANY_ATTEMPTS`: ten invalid answers reached the code (anyone
 * holding its QR can send them), so the session is locked. No diploma was ever presented: it is a problem of the
 * session, never of a diploma (LG-01).
 */
export const isSessionLockedResult = (rows: CheckRow[]): boolean => {
  const failed = rows.filter((row) => row.outcome === 'failed');
  return failed.length === 1 && failed[0]!.labelKey === 'holder_binding' && failed[0]!.reasonKey === 'TOO_MANY_ATTEMPTS';
};

/** Which sentence follows a failed result: the issuer or the recognising body can still change SUSPENDED and untrusted (LG-32). */
export const failureHintFor = (rows: CheckRow[]): 'retry' | 'suspended' | 'untrusted' | 'final' => {
  if (!isFinalFailure(rows)) return 'retry';
  const reason = firstFailure(rows)?.reasonKey;
  return reason === 'SUSPENDED' ? 'suspended' : reason === 'ISSUER_NOT_TRUSTED' || reason === 'CERTNET_ISSUER_NOT_TRUSTED' ? 'untrusted' : 'final';
};

export const DIPLOMA_CLAIM_KEYS = ['ho_ten', 'nganh', 'hang_tot_nghiep', 'nam_tot_nghiep'] as const;
export type DiplomaClaimKey = typeof DIPLOMA_CLAIM_KEYS[number];

export interface SharedField {
  /** A known claim gets a translated label; any other claim name is shown as received, as text. */
  key: DiplomaClaimKey | null;
  rawName: string;
  value: string;
}

/** Cuts a value to `max` characters (by code point) so no API string can flood the layout. */
export const truncateText = (value: string, max = MAX_FIELD_LENGTH): string => {
  const characters = Array.from(value);
  return characters.length <= max ? value : `${characters.slice(0, max - 1).join('')}…`;
};

const claimText = (value: ClaimValue): string => truncateText(String(value));

export const toSharedFields = (claims: Record<string, ClaimValue> | undefined): SharedField[] => {
  if (!claims) return [];
  const known = DIPLOMA_CLAIM_KEYS
    .filter((key) => Object.prototype.hasOwnProperty.call(claims, key))
    .map<SharedField>((key) => ({ key, rawName: key, value: claimText(claims[key] as ClaimValue) }));
  const others = Object.keys(claims)
    .filter((name) => !(DIPLOMA_CLAIM_KEYS as readonly string[]).includes(name))
    .map<SharedField>((name) => ({ key: null, rawName: truncateText(name, 64), value: claimText(claims[name] as ClaimValue) }));
  return [...known, ...others];
};

// ---- A CertNet issuer's identifier (ADR-0020: that path has no name, the identifier stands for it) ----

// The SDK's own form (sdk-core isCertNetDid, sdk-client's result check), with no length cap of its own: a passing
// CertNet result always carries an identifier of this form, so it is always shown (wrapped), never a nameless success.
const CERTNET_ID = /^did:certnet:(local|testnet|mainnet):[A-Za-z0-9_-]+$/;

/** The identifier when it has the CertNet form (the SDK checked it), else null: nothing else is shown as one. */
export const certNetIssuerId = (value: unknown): string | null => (typeof value === 'string' && CERTNET_ID.test(value) ? value : null);
// Shown complete wherever it appears (IdentraIssuerId): never shortened, since a registrant picks its own id.

/**
 * The name the recognising body wrote for a CertNet issuer (ADR-0020 decision 13), as text to show: only a string the
 * SDK's own rule for such names lets through unchanged (the SDK already applied it; this keeps the page safe on its
 * own), else null and the identifier stands alone. Never a name from the issuer's metadata or from the credential.
 */
export const certNetIssuerName = (value: unknown): string | null => {
  const name = sanitizeIssuerDisplayName(value);
  return name !== null && name === value ? name : null;
};

/**
 * The DIDs of verifiers identified on CertNet, by session id (ADR-0020 addendum 2026-12-12). The API names a session's
 * verifier with `verifier.did` beside its name (null on X.509); the SDK client keeps only the name, so the page reads the
 * DID from the same answer on its way through `fetch` (never changing it). Only a DID of the CertNet form is kept.
 */
export const createVerifierDidRecorder = (doFetch: typeof fetch = (...args) => globalThis.fetch(...args)) => {
  const dids = new Map<string, string>();
  const observing: typeof fetch = async (input, init) => {
    const response = await doFetch(input, init);
    const url = input instanceof Request ? input.url : String(input);
    if (response.ok && /\/v1\/verification\/sessions\/[^/?]+$/.test(new URL(url, 'https://x.invalid').pathname)) {
      try {
        const body = (await response.clone().json()) as { id?: unknown; verifier?: { did?: unknown } } | null;
        const did = certNetIssuerId(body?.verifier?.did);
        if (did && typeof body?.id === 'string') dids.set(body.id, did);
      } catch {
        // Not JSON: the client reports it; there is no DID to keep.
      }
    }
    return response;
  };
  return { fetch: observing, didOf: (sessionId: string): string | null => dids.get(sessionId) ?? null };
};

/** Whole seconds left until an ISO instant, never negative. */
export const secondsUntil = (isoInstant: string, now: number): number => {
  const target = Date.parse(isoInstant);
  return Number.isNaN(target) ? 0 : Math.max(0, Math.floor((target - now) / 1000));
};

export const formatCountdown = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
