/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  serverClockOffset,
  type CheckId,
  type ClaimValue,
  type ErrorCode,
  type SessionResult,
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
 */
export const runVerifierSession = async (
  client: VerifierClient,
  input: { verifier: string; scenario: string },
  options: {
    signal: AbortSignal;
    dispatch: (event: VerifierStepEvent) => void;
    intervalMs?: number;
    now?: () => number;
  },
): Promise<void> => {
  const { signal } = options;
  const now = options.now ?? Date.now;
  const dispatch = (event: VerifierStepEvent) => {
    if (!signal.aborted) options.dispatch(event);
  };

  dispatch({ type: 'start' });
  try {
    const created = await client.createSession(input, { signal });
    dispatch({
      type: 'created',
      sessionId: created.id,
      qr: created.qr,
      expiresAt: created.expiresAt,
      clockOffsetMs: serverClockOffset(created.serverTime, now()),
    });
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

/** Whole seconds left until an ISO instant, never negative. */
export const secondsUntil = (isoInstant: string, now: number): number => {
  const target = Date.parse(isoInstant);
  return Number.isNaN(target) ? 0 : Math.max(0, Math.floor((target - now) / 1000));
};

export const formatCountdown = (seconds: number): string =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
