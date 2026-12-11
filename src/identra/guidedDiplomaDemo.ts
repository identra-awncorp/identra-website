/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { DiplomaGuidedDemoPageCopy } from '../translations/demo/DiplomaGuidedDemoPageTranslations';
import { SCHOOL_PORTAL_SAMPLE_ACCOUNTS } from '../translations/SchoolPortalPageTranslations';
import { CERTNET_ACCOUNT_PREFIX, CERTNET_CONFIG, SAMPLE_CERTNET_ISSUER, SAMPLE_CERTNET_VERIFIER, SAMPLE_ISSUER, SAMPLE_VERIFIER } from './config';
import { firstFailure, toCheckRows, type FailureReasonKey, type VerifierStepState } from './verifierSession';

// Progress of the guided diploma demo (/{locale}/demo/diploma): receive the diploma into the web trial
// wallet, apply with it, revoke it and try again. Facts only (what has really happened on the server and
// in the wallet); the current step and every sentence are derived from them at render time.

// ---- Which school runs the demo ------------------------------------------------------------------

/**
 * `x509`: the first sample school, recognised through Identra's list. `certnet`: the sample school recognised through
 * CertNet, only in a build with CertNet. A build with CertNet opens the CertNet run by default and the X.509 one with
 * `?truong=x509` (its switch); a build without CertNet always runs `x509` and ignores the parameter, as before.
 * `?truong=certnet` (links shared before CertNet became the default) still opens the CertNet run.
 */
export type GuidedRun = 'x509' | 'certnet';

export const GUIDED_RUN_PARAM = 'truong';

/** `verifier`: the employer of the run; on CertNet the one identified by its DID, recognised through CertNet as well. */
export const GUIDED_RUNS: Record<GuidedRun, { issuer: string; account: string; verifier: string }> = {
  x509: { issuer: SAMPLE_ISSUER, account: SCHOOL_PORTAL_SAMPLE_ACCOUNTS[0], verifier: SAMPLE_VERIFIER },
  certnet: { issuer: SAMPLE_CERTNET_ISSUER, account: `${CERTNET_ACCOUNT_PREFIX}${SCHOOL_PORTAL_SAMPLE_ACCOUNTS[0]}`, verifier: SAMPLE_CERTNET_VERIFIER },
};

/** The run the address asks for: in a build with CertNet, CertNet unless `?truong=x509`; without CertNet always `x509`. */
export const guidedRunFor = (search: URLSearchParams, certnet: boolean): GuidedRun =>
  certnet && search.get(GUIDED_RUN_PARAM) !== 'x509' ? 'certnet' : 'x509';

/**
 * The query string that opens a run: always explicit in a build with CertNet (a link keeps meaning the same run),
 * empty without CertNet (there is only one run).
 */
export const guidedRunSearch = (run: GuidedRun, certnet: boolean = CERTNET_CONFIG !== null): string =>
  certnet ? `?${GUIDED_RUN_PARAM}=${run}` : '';

/** The page's copy for a run: the CertNet run replaces the sentences about Identra's list and the certificate. */
export const guidedCopyFor = (copy: DiplomaGuidedDemoPageCopy, run: GuidedRun): DiplomaGuidedDemoPageCopy => {
  if (run === 'x509') return copy;
  const { receiveInstructions, registry: _registry, ...sentences } = copy.certnetRun;
  return { ...copy, ...sentences, steps: { ...copy.steps, receive: { ...copy.steps.receive, instructions: receiveInstructions } } };
};

/** "What just happened" after the receipt: only what the wallet established (valid, or saved but not checked yet). */
export const happenedReceiveLines = (copy: DiplomaGuidedDemoPageCopy, state: Pick<GuidedState, 'receivedChecked'>): readonly string[] =>
  state.receivedChecked ? copy.happenedReceive : copy.happenedReceiveUnchecked;

/**
 * Whether the employer's side offers «Kiểm tra lại» (a new request; the trial wallet stays): after a check that did not
 * pass, and after the revocation also when the check still passed. Not after the employer's refusal that ends the
 * run (REVOKED) and not after a pass in step 2, which has its own «next» button (LG-06).
 */
export const offersRecheck = (variant: 'apply' | 'again', state: VerifierStepState): boolean =>
  state.phase === 'failed'
    ? !(variant === 'again' && firstFailure(toCheckRows(state.result))?.reasonKey === 'REVOKED')
    : state.phase === 'verified' && variant === 'again';

export const GUIDED_STEPS = ['receive', 'apply', 'revoke'] as const;
export type GuidedStepId = typeof GUIDED_STEPS[number];

/**
 * What to press: the step's instructions, or, while the employer's request on screen (`waitingQr`) holds a share
 * it could not check yet (`deliveredQr`), the "Send again" ones: the wallet then offers nothing else for it.
 */
export const instructionsFor = (copy: DiplomaGuidedDemoPageCopy, step: GuidedStepId, waitingQr: string | null, deliveredQr: string | null): readonly string[] =>
  waitingQr !== null && waitingQr === deliveredQr ? copy.deliveredInstructions : copy.steps[step].instructions;
export type GuidedPosition = GuidedStepId | 'done';

/** Why the run cannot go on as it is and has to start again. */
export type GuidedNotice = 'reloaded' | 'sessionLost';

export interface GuidedState {
  /** The trial wallet saved the diploma the school issued in this run. */
  received: boolean;
  /** At that receipt the wallet confirmed it all (status valid); false: saved as "not checked yet". */
  receivedChecked: boolean;
  /** The employer's check of that diploma passed. */
  applied: boolean;
  /** The school confirmed the revocation. */
  revoked: boolean;
  /**
   * After the revocation, who refused the diploma: the employer's check (it failed at the status step)
   * or the wallet itself (it already knew and would not share, as the Identra app does).
   */
  refusedBy: 'employer' | 'wallet' | null;
  /** When the wallet refused: the status it knew (revoked, suspended, or no longer valid). */
  walletStatus: 'revoked' | 'suspended' | 'invalid' | null;
  /** The last check after the revocation failed for another reason (for example the list was unreachable). */
  lastFailure: FailureReasonKey | null;
  /** The step on screen: the current one, or an earlier one the visitor went back to. */
  viewing: GuidedPosition;
  notice: GuidedNotice | null;
}

export type GuidedEvent =
  | { type: 'received'; checked: boolean }
  /** A verification session ended with a result. `reason`: the first failed check's code. */
  | { type: 'verified'; ok: boolean; reason: FailureReasonKey | null }
  | { type: 'revoked' }
  | { type: 'walletRefused'; status: 'revoked' | 'suspended' | 'invalid' }
  | { type: 'view'; position: GuidedPosition }
  | { type: 'notice'; notice: GuidedNotice }
  /** The visitor started again (signed in): the notice about the earlier reload or lost session no longer applies (LG-34). */
  | { type: 'clearNotice' }
  | { type: 'restart' };

export const GUIDED_START: GuidedState = {
  received: false,
  receivedChecked: false,
  applied: false,
  revoked: false,
  refusedBy: null,
  walletStatus: null,
  lastFailure: null,
  viewing: 'receive',
  notice: null,
};

/** The first step not done yet, or `done`. */
export const currentPosition = (state: GuidedState): GuidedPosition => {
  if (!state.received) return 'receive';
  if (!state.applied) return 'apply';
  if (!state.refusedBy) return 'revoke';
  return 'done';
};

const ORDER: readonly GuidedPosition[] = [...GUIDED_STEPS, 'done'];

export const stepStatus = (state: GuidedState, step: GuidedStepId): 'done' | 'current' | 'upcoming' => {
  const current = ORDER.indexOf(currentPosition(state));
  const index = ORDER.indexOf(step);
  return index < current ? 'done' : index === current ? 'current' : 'upcoming';
};

/** A step the visitor may open: one already done, or the current one. */
export const canView = (state: GuidedState, position: GuidedPosition): boolean =>
  ORDER.indexOf(position) <= ORDER.indexOf(currentPosition(state));

export const guidedReducer = (state: GuidedState, event: GuidedEvent): GuidedState => {
  switch (event.type) {
    case 'restart':
      return GUIDED_START;
    case 'notice':
      return { ...state, notice: event.notice };
    case 'clearNotice':
      return state.notice === null ? state : { ...state, notice: null };
    case 'view':
      return canView(state, event.position) ? { ...state, viewing: event.position } : state;
    case 'received':
      // Step 1 is done the moment the diploma is in the wallet: move on to step 2 by itself.
      return state.received ? state : { ...state, received: true, receivedChecked: event.checked, viewing: 'apply' };
    case 'verified': {
      if (!state.received) return state;
      if (!state.applied) {
        // Before the revocation only a passing check moves the run on; a failure is shown and retried.
        // The step stays on screen so the result can be read; the visitor moves on with a button.
        return event.ok ? { ...state, applied: true } : state;
      }
      if (!state.revoked || state.refusedBy) return state;
      if (event.ok) return { ...state, lastFailure: null };
      return event.reason === 'REVOKED'
        ? { ...state, refusedBy: 'employer', lastFailure: null, viewing: 'done' }
        : { ...state, lastFailure: event.reason };
    }
    case 'revoked':
      return state.applied ? { ...state, revoked: true } : state;
    case 'walletRefused':
      return state.revoked && !state.refusedBy ? { ...state, refusedBy: 'wallet', walletStatus: event.status, viewing: 'done' } : state;
    default:
      return state;
  }
};
