/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { Check } from '@identra/sdk-core';
import type {
  AcceptFailure,
  AcceptResult,
  CredentialDetails,
  CredentialSummary,
  DisplayEntry,
  PresentationMatch,
  ResolvedOffer,
  ResolvedPresentation,
  Wallet,
  WalletCredentialStatus,
  WalletErrorCode,
} from '@identra/sdk-app';
import { certNetIssuerId, certNetIssuerName, truncateText } from './verifierSession';
import { UNSAFE_TEXT } from './schoolPortalClient';

// What the web trial wallet shows, as stable keys and plain data: the screens it moves through, the
// problem behind each SDK error code, and the fields a request would take off the "phone". Type-only
// imports from the SDK: this module ships with the page, the wallet itself loads later.

export type WalletLocale = 'vi' | 'en';

export const DIPLOMA_VCT = 'https://identra.awncorp.vn/vct/bang-tot-nghiep/v1';

/** The diploma's claims in the order the app shows them (identra-app wallet.claims). */
export const DIPLOMA_FIELDS = [
  'ho_ten',
  'ngay_sinh',
  'ma_sinh_vien',
  'nganh',
  'hang_tot_nghiep',
  'nam_tot_nghiep',
  'so_hieu_bang',
] as const;
export type DiplomaField = typeof DIPLOMA_FIELDS[number];

export const isDiplomaField = (name: string): name is DiplomaField => (DIPLOMA_FIELDS as readonly string[]).includes(name);

const fieldRank = (name: string) => {
  const index = (DIPLOMA_FIELDS as readonly string[]).indexOf(name);
  return index === -1 ? DIPLOMA_FIELDS.length : index;
};

/** Field names in display order, unknown names last (as received). */
export const orderFields = (names: readonly string[]): string[] => [...names].sort((a, b) => fieldRank(a) - fieldRank(b));

/** Text from an issuer or a verifier, fit to show: a non-empty string without control or direction characters, cut to `max`. */
export const safeText = (value: unknown, max = 200): string | null =>
  typeof value === 'string' && value.trim() !== '' && !UNSAFE_TEXT.test(value) ? truncateText(value.trim(), max) : null;

/** The issuer's own display name for the locale (then Vietnamese, then any). Unverified: the metadata says so. */
export const displayName = (entries: readonly DisplayEntry[], locale: WalletLocale): string | null => {
  const byLocale = (prefix: string) => entries.find((entry) => entry.locale?.toLowerCase().startsWith(prefix));
  return safeText((byLocale(locale) ?? byLocale('vi') ?? entries[0])?.name);
};

export const purposeText = (purpose: ResolvedPresentation['purpose'], locale: WalletLocale): string | null => {
  if (typeof purpose === 'string') return safeText(purpose, 300);
  if (!purpose) return null;
  return safeText(purpose[locale] ?? purpose.vi ?? purpose.en, 300);
};

// ---- How the issuer was checked ------------------------------------------------------------------

/**
 * How a document's issuer was recognised, for display. `x509`: through its certificate and Identra's
 * trust list, with the trust-list name when the wallet could confirm it. `did`: through CertNet, shown by its
 * identifier, complete, and, when the lookup made for this very screen returned one, by the name the recognising
 * body wrote on CertNet (`name`, ADR-0020 decision 13: always with the identifier, since names are not unique).
 * Neither the issuer's own display name nor its web address is ever shown as a name, and a name is never kept:
 * the wallet asks CertNet each time.
 */
export type IssuerView =
  | { trustPath: 'x509'; name: string | null }
  | { trustPath: 'did'; did: string | null; name?: string };

/** A document the wallet already knows failed its check: it shows no name for its issuer, only the identifier. */
const FAILED_STATUSES: readonly (WalletCredentialStatus | null | undefined)[] = ['revoked', 'suspended', 'invalid'];

/** The CertNet name to show, as the one key `name` (absent, not null, when there is none: the view is then today's). */
const nameOf = (source: { issuerDisplayName?: string | null; status?: WalletCredentialStatus | null }): { name?: string } => {
  const name = FAILED_STATUSES.includes(source.status) ? null : certNetIssuerName(source.issuerDisplayName);
  return name === null ? {} : { name };
};

/** `issuerDisplayName` and `status` matter on the DID path only; `issuerName` (the trust list's) on the X.509 path only. */
export const issuerView = (source: {
  trustPath?: 'x509' | 'did';
  issuerDid?: string | null;
  issuerName?: string | null;
  issuerDisplayName?: string | null;
  status?: WalletCredentialStatus | null;
}): IssuerView =>
  source.trustPath === 'did' || source.issuerDid
    ? { trustPath: 'did', did: certNetIssuerId(source.issuerDid), ...nameOf(source) }
    : { trustPath: 'x509', name: safeText(source.issuerName) };

/** Why the last check of a CertNet document did not settle it, when the reason is CertNet's. X.509 documents get none. */
export type WalletCheckNote = 'certnetUnavailable' | 'issuerNotRecognised';

export const checkNoteFor = (trustPath: 'x509' | 'did', checks: readonly Check[]): WalletCheckNote | null => {
  if (trustPath !== 'did') return null;
  const failing = (id: string, code: string) => checks.some((check) => check.id === id && !check.ok && check.code === code);
  if (failing('did_resolution', 'DID_RESOLUTION_UNAVAILABLE') || failing('issuer_trust', 'TRUST_LIST_UNAVAILABLE')) return 'certnetUnavailable';
  if (failing('issuer_trust', 'ISSUER_NOT_TRUSTED')) return 'issuerNotRecognised';
  return null;
};

// ---- Problems ---------------------------------------------------------------------------------------

/** Every failure the trial wallet explains, one sentence each in the translations. */
export const WALLET_PROBLEMS = [
  'pinWrong',
  'pinRequired',
  'offerExpired',
  'offerInvalid',
  /** An offer whose issuer is checked through CertNet while the wallet has no CertNet configuration (TRUST_PATH_UNSUPPORTED). */
  'offerNeedsCertNet',
  /** Five wrong PINs ended the offer (OFFER_LOCKED): someone holding a picture of the code may be guessing (LG-13). */
  'offerLocked',
  /** At the opening of an offer on the CertNet path: CertNet does not recognise the issuer; the PIN is not used yet (LG-02). */
  'offerIssuerNotRecognised',
  /** At the opening of an offer on the CertNet path: CertNet did not answer; nothing is spent (LG-02). */
  'offerCertnetUnavailable',
  'notAllowed',
  'network',
  /** At receipt: the token step got no answer, so the issuer may have taken the code (NETWORK_ERROR, code not redeemed; LG-12). */
  'tokenNoAnswer',
  /** At receipt: CertNet did not answer, so the issuer is not checked yet; nothing stored, retry without the PIN. */
  'certnetUnavailable',
  'issuerError',
  /** At receipt, on the CertNet path: CertNet does not recognise the issuer for this kind of document (or the recognition has lapsed): a final answer, nothing stored. */
  'issuerNotRecognised',
  'credentialInvalid',
  'storage',
  'requestInvalid',
  'requestExpired',
  'verifierUntrusted',
  'trustListUnavailable',
  /** At opening a request of a verifier identified on CertNet: CertNet did not answer, so who asks is not known; nothing can be shared, try again. */
  'requestCertnetUnavailable',
  'certificateInvalid',
  'submitNetwork',
  'submitVerifierError',
  /** At sending: the verifier got the document but could not check it now (CertNet out of reach); nothing concluded, the same request can be sent again. */
  'verifierCouldNotCheck',
  'requestClosed',
  /** The verifier says another response already answered this request: what this wallet sent was not used (LG-17). */
  'requestAnswered',
  /** The device is offline and nothing left it: the same request can be sent again (LG-07). */
  'notSent',
  /** After a 'verifierCouldNotCheck' send: the request cannot be sent again (used up, expired, closed or lost); what was sent stays sent. */
  'requestUsedUp',
  /**
   * The request opened again after a send that may have reached the verifier (it answered with an error, or the
   * connection dropped): locked to that same share, like 'verifierCouldNotCheck', but nobody said it arrived.
   */
  'sentMaybeBefore',
  'other',
] as const;
export type WalletProblem = typeof WALLET_PROBLEMS[number];

export const offerProblemFor = (code: WalletErrorCode): WalletProblem => {
  switch (code) {
    case 'TX_CODE_WRONG': return 'pinWrong';
    case 'TX_CODE_REQUIRED': return 'pinRequired';
    case 'OFFER_EXPIRED': return 'offerExpired';
    case 'OFFER_LOCKED': return 'offerLocked';
    case 'OFFER_INVALID': return 'offerInvalid';
    case 'TRUST_PATH_UNSUPPORTED': return 'offerNeedsCertNet';
    case 'URL_NOT_ALLOWED': return 'notAllowed';
    case 'NETWORK_ERROR': return 'network';
    case 'ISSUER_ERROR': return 'issuerError';
    case 'CREDENTIAL_INVALID':
    case 'ISSUER_MISMATCH':
    case 'CNF_MISMATCH':
    case 'CLAIMS_INCOMPLETE': return 'credentialInvalid';
    case 'STORAGE_ERROR':
    case 'KEY_NOT_FOUND': return 'storage';
    default: return 'other';
  }
};

/**
 * Why an offer could not be opened (before any PIN): CertNet's own answers about the issuer are said as such, with the
 * PIN not used; every other code is as for an accept.
 */
export const resolveProblemFor = (code: WalletErrorCode): WalletProblem => {
  if (code === 'ISSUER_NOT_TRUSTED') return 'offerIssuerNotRecognised';
  if (code === 'TRUST_LIST_UNAVAILABLE') return 'offerCertnetUnavailable';
  return offerProblemFor(code);
};

/**
 * A failed accept: an issuer CertNet could not resolve is "not checked yet", not a network failure of Identra; an issuer
 * CertNet answered about (`ISSUER_NOT_TRUSTED` at the CertNet path's trust step, wrong kind of document or outside its
 * recognition period) is "not recognised for this kind of document", a final answer.
 */
export const acceptProblemFor = (result: AcceptFailure): WalletProblem => {
  const checks = result.checks ?? [];
  if (checks.some((check) => check.code === 'DID_RESOLUTION_UNAVAILABLE')) return 'certnetUnavailable';
  if (checks.some((check) => check.id === 'did_resolution') && checks.some((check) => check.id === 'issuer_trust' && !check.ok && check.code === 'ISSUER_NOT_TRUSTED')) return 'issuerNotRecognised';
  // The token step got no answer: the issuer may have taken the code, so the next try can find it used (LG-12).
  if (result.code === 'NETWORK_ERROR' && !result.codeRedeemed) return 'tokenNoAnswer';
  // CertNet asked again right before the PIN (LG-02): nothing was sent, the code is not used.
  if (!result.codeRedeemed && (result.code === 'ISSUER_NOT_TRUSTED' || result.code === 'TRUST_LIST_UNAVAILABLE')) return resolveProblemFor(result.code);
  return offerProblemFor(result.code);
};

/** `didVerifier`: the request names a verifier by its DID (CertNet): its registry not answering is CertNet's, not Identra's list. */
export const requestProblemFor = (code: WalletErrorCode, stage: 'resolve' | 'submit', didVerifier = false): WalletProblem => {
  if (stage === 'submit') {
    switch (code) {
      case 'NETWORK_ERROR': return 'submitNetwork';
      case 'VERIFIER_ERROR': return 'submitVerifierError';
      case 'DID_RESOLUTION_UNAVAILABLE': return 'verifierCouldNotCheck';
      case 'REQUEST_INVALID': return 'requestClosed';
      case 'REQUEST_EXPIRED': return 'requestExpired';
      case 'REQUEST_ANSWERED': return 'requestAnswered';
      case 'VERIFIER_NOT_TRUSTED': return 'verifierUntrusted';
      case 'STORAGE_ERROR':
      case 'KEY_NOT_FOUND': return 'storage';
      default: return 'other';
    }
  }
  if (code === 'DID_RESOLUTION_UNAVAILABLE' || (didVerifier && code === 'TRUST_LIST_UNAVAILABLE')) return 'requestCertnetUnavailable';
  switch (code) {
    case 'REQUEST_INVALID':
    case 'ALG_NOT_ALLOWED': return 'requestInvalid';
    case 'REQUEST_EXPIRED': return 'requestExpired';
    case 'URL_NOT_ALLOWED': return 'notAllowed';
    case 'TRUST_LIST_UNAVAILABLE': return 'trustListUnavailable';
    case 'VERIFIER_NOT_TRUSTED': return 'verifierUntrusted';
    case 'CLIENT_ID_MISMATCH':
    case 'SIGNATURE_INVALID':
    case 'CERT_CHAIN_MALFORMED':
    case 'CERT_CHAIN_UNTRUSTED':
    case 'CERT_NOT_YET_VALID':
    case 'CERT_EXPIRED':
    case 'CERT_CONSTRAINT_INVALID':
    case 'CERT_KEY_NOT_ALLOWED': return 'certificateInvalid';
    case 'NETWORK_ERROR': return 'network';
    case 'STORAGE_ERROR': return 'storage';
    default: return 'other';
  }
};

// ---- Sharing options --------------------------------------------------------------------------------

export interface SharingOption {
  /** The verifier's claim-set index, sent back in `submit`. */
  index: number;
  /** What leaves the wallet with this option, in display order. */
  fields: string[];
  /** What the fullest option would send and this one keeps on the phone. */
  withheld: string[];
}

/**
 * The options a request allows for one credential, fullest first. The SDK guarantees a strictly shrinking
 * chain (each option a proper subset of the one before), so "share less" can only drop fields.
 */
export const sharingOptions = (match: PresentationMatch): SharingOption[] => {
  const sets = [...match.claimSets].sort((a, b) => a.index - b.index);
  const fullest = sets[0]?.claims ?? [];
  return sets.map((set) => ({
    index: set.index,
    fields: orderFields(set.claims),
    withheld: orderFields(fullest.filter((name) => !set.claims.includes(name))),
  }));
};

/** Fields in every option: they cannot be withheld (the app marks them "Bắt buộc"). */
export const requiredFields = (options: readonly SharingOption[]): string[] =>
  options.length === 0 ? [] : options[options.length - 1]!.fields;

/**
 * The credential to answer with: the newest match whose cached status is not known to be bad. A revoked
 * or suspended newest match is still returned (the wallet then explains why it will not share).
 */
export const chooseMatch = (
  matches: readonly PresentationMatch[],
  summaries: readonly CredentialSummary[],
): { match: PresentationMatch; summary: CredentialSummary | null } | null => {
  if (matches.length === 0) return null;
  const summaryOf = (id: string) => summaries.find((summary) => summary.id === id) ?? null;
  const newestFirst = [...matches].sort(
    (a, b) => Date.parse(summaryOf(b.credentialId)?.createdAt ?? '') - Date.parse(summaryOf(a.credentialId)?.createdAt ?? '') || 0,
  );
  const usable = newestFirst.find((match) => {
    const status = summaryOf(match.credentialId)?.status;
    return status !== 'revoked' && status !== 'suspended' && status !== 'invalid';
  });
  const chosen = usable ?? newestFirst[0]!;
  return { match: chosen, summary: summaryOf(chosen.credentialId) };
};

// ---- Screens ----------------------------------------------------------------------------------------

/** What the page hands to the wallet: an offer or a presentation request, as the QR text. */
export interface WalletInboxItem {
  id: number;
  kind: 'offer' | 'request';
  text: string;
}

/** What a share that reached the verifier sent: the request is pinned to it (the SDK refuses any other choice). */
export interface DeliveredShare {
  credentialId: string;
  claimSetIndex: number;
  fields: string[];
  /** It may have reached the verifier (an error answer, a dropped connection), rather than "received, not checked". */
  maybeSent?: true;
}

/** The SDK's pin of a resolved request as the share it fixes (null when the pinned option is not among the matches). */
export const pinnedShare = (request: ResolvedPresentation): DeliveredShare | null => {
  const pinned = request.pinned ?? null;
  if (!pinned) return null;
  const set = request.matches.find((match) => match.credentialId === pinned.credentialId)?.claimSets.find((claimSet) => claimSet.index === pinned.claimSetIndex);
  return set ? { credentialId: pinned.credentialId, claimSetIndex: pinned.claimSetIndex, fields: orderFields(set.claims) } : null;
};

/** The client_id prefix of a verifier identified by its DID on CertNet (OpenID4VP 1.0 section 5.9.3). */
const DID_CLIENT_ID_PREFIX = 'decentralized_identifier:';

/** The request a QR names, as the SDK keys its pin (verifier and request address); the text itself when it does not parse. */
export const requestKey = (text: string): string => {
  try {
    const params = new URL(text).searchParams;
    return `${params.get('client_id') ?? ''} ${params.get('request_uri') ?? ''}`;
  } catch {
    return text;
  }
};

export type WalletScreen =
  | { name: 'home' }
  | { name: 'detail'; credentialId: string }
  | { name: 'offerChecking' }
  | { name: 'offerConsent'; offer: ResolvedOffer; busy: boolean; problem: WalletProblem | null }
  /**
   * `issuerName`: the trust-list name, known only once the wallet checked the issuer (null when it could not).
   * `issuerDid`: a CertNet issuer's identifier, which then stands instead of a trust-list name (`issuerName` is null).
   * `issuerDisplayName`: with it, the name the recognising body wrote on CertNet, from the check made at this receipt.
   */
  | { name: 'offerSaved'; credentialId: string; checked: boolean; issuerName: string | null; issuerDid: string | null; issuerDisplayName?: string }
  | { name: 'offerFailed'; problem: WalletProblem }
  | { name: 'requestChecking' }
  /**
   * `optionIndex` null until the visitor chooses how much to share: nothing is preselected. `delivered`: the
   * verifier received a share but could not check it now; the screen is then locked to it (send again or stop).
   */
  | { name: 'requestConsent'; request: ResolvedPresentation; optionIndex: number | null; busy: boolean; problem: WalletProblem | null; delivered: DeliveredShare | null }
  | { name: 'requestSent'; verifierName: string | null; fields: string[] }
  /** `delivered`: what an earlier send of this request left with the verifier (it stays there). */
  | { name: 'requestFailed'; problem: WalletProblem; delivered: string[] | null }
  | { name: 'requestDeclined'; delivered: string[] | null };

export type WalletEvent =
  | { type: 'home' }
  | { type: 'openDetail'; credentialId: string }
  | { type: 'checkOffer' }
  | { type: 'offerResolved'; offer: ResolvedOffer }
  | { type: 'offerRefused'; code: WalletErrorCode }
  | { type: 'accept' }
  | { type: 'accepted'; result: AcceptResult }
  | { type: 'checkRequest' }
  /** `delivered`: a share of this request already reached the verifier; the screen opens locked to it. */
  | { type: 'requestResolved'; request: ResolvedPresentation; delivered?: DeliveredShare | null }
  /** `didVerifier`: the request's client_id is a DID (`decentralized_identifier:`). */
  | { type: 'requestRefused'; code: WalletErrorCode; didVerifier?: boolean }
  /** A request that already reached the verifier and cannot be sent again; `fields`: what it holds. */
  | { type: 'requestUsedUp'; fields: string[] | null }
  | { type: 'chooseOption'; optionIndex: number }
  | { type: 'submit' }
  | { type: 'submitted'; verifierName: string | null; fields: string[] }
  /** `attempt`: what this send carried. `notSent`: the device certainly sent nothing (offline), so nothing is pinned or counted. */
  | { type: 'submitFailed'; code: WalletErrorCode; attempt: DeliveredShare; notSent?: boolean }
  | { type: 'declined' };

export const WALLET_HOME: WalletScreen = { name: 'home' };

export const walletReducer = (state: WalletScreen, event: WalletEvent): WalletScreen => {
  switch (event.type) {
    case 'home':
      return WALLET_HOME;
    case 'openDetail':
      return { name: 'detail', credentialId: event.credentialId };
    case 'checkOffer':
      return { name: 'offerChecking' };
    case 'offerResolved':
      return state.name === 'offerChecking' ? { name: 'offerConsent', offer: event.offer, busy: false, problem: null } : state;
    case 'offerRefused':
      return state.name === 'offerChecking' ? { name: 'offerFailed', problem: resolveProblemFor(event.code) } : state;
    case 'accept':
      return state.name === 'offerConsent' && !state.busy ? { ...state, busy: true, problem: null } : state;
    case 'accepted': {
      if (state.name !== 'offerConsent') return state;
      const { result } = event;
      if (result.ok) {
        const issuer = issuerView(result);
        return {
          name: 'offerSaved',
          credentialId: result.credentialId,
          checked: result.status === 'valid',
          issuerName: issuer.trustPath === 'x509' ? issuer.name : null,
          issuerDid: issuer.trustPath === 'did' ? issuer.did : null,
          ...(issuer.trustPath === 'did' && issuer.did && issuer.name ? { issuerDisplayName: issuer.name } : {}),
        };
      }
      // A wrong PIN, a lost answer, a held token or an issuer CertNet did not resolve yet: the same offer
      // can still complete, so stay on it.
      return result.retryable
        ? { ...state, busy: false, problem: acceptProblemFor(result) }
        : { name: 'offerFailed', problem: acceptProblemFor(result) };
    }
    case 'checkRequest':
      return { name: 'requestChecking' };
    case 'requestResolved':
      // Opened again after a share reached the verifier: the same locked screen as after its first answer.
      return state.name === 'requestChecking'
        ? { name: 'requestConsent', request: event.request, optionIndex: null, busy: false, problem: event.delivered ? (event.delivered.maybeSent ? 'sentMaybeBefore' : 'verifierCouldNotCheck') : null, delivered: event.delivered ?? null }
        : state;
    case 'requestRefused':
      return state.name === 'requestChecking' ? { name: 'requestFailed', problem: requestProblemFor(event.code, 'resolve', event.didVerifier), delivered: null } : state;
    case 'requestUsedUp':
      return state.name === 'requestChecking' ? { name: 'requestFailed', problem: 'requestUsedUp', delivered: event.fields } : state;
    case 'chooseOption':
      // After a share reached the verifier the choice is fixed: only that same share can go again.
      return state.name === 'requestConsent' && !state.busy && !state.delivered ? { ...state, optionIndex: event.optionIndex } : state;
    case 'submit':
      return state.name === 'requestConsent' && !state.busy ? { ...state, busy: true, problem: null } : state;
    case 'submitted':
      return state.name === 'requestConsent' ? { name: 'requestSent', verifierName: event.verifierName, fields: event.fields } : state;
    case 'submitFailed': {
      if (state.name !== 'requestConsent') return state;
      // The device sent nothing (offline): the screen stays as it was, the same request can be sent again.
      if (event.notSent && event.code === 'NETWORK_ERROR') return { ...state, busy: false, problem: 'notSent' };
      const problem = requestProblemFor(event.code, 'submit');
      // Received but not checked now: the request stays open, locked to what was sent.
      if (problem === 'verifierCouldNotCheck') return { ...state, busy: false, problem, delivered: state.delivered ?? event.attempt };
      // It may have arrived (an error answer, a dropped connection) and the SDK keeps the request for the same answer
      // again: locked to what was sent, "Send again" resends it, and {ok:true} then means it had arrived (LG-16).
      if (problem === 'submitNetwork' || problem === 'submitVerifierError') {
        return { ...state, busy: false, problem, delivered: state.delivered ?? { ...event.attempt, maybeSent: true } };
      }
      // Another response was used instead of this one: nothing of it stays with the verifier to be reported.
      if (problem === 'requestAnswered') return { name: 'requestFailed', problem, delivered: null };
      // The request was answered or closed: it cannot be used again, a new one is needed.
      const ended = problem === 'requestClosed' || problem === 'requestExpired';
      if (!ended) return { ...state, busy: false, problem };
      // After a share that reached the verifier, say that the request is used up and what it already holds.
      return state.delivered
        ? { name: 'requestFailed', problem: 'requestUsedUp', delivered: state.delivered.fields }
        : { name: 'requestFailed', problem, delivered: null };
    }
    case 'declined':
      return state.name === 'requestConsent' ? { name: 'requestDeclined', delivered: state.delivered?.fields ?? null } : state;
    default:
      return state;
  }
};

/** True while the wallet is in the middle of something the visitor should finish or cancel first. */
export const isBusyScreen = (screen: WalletScreen): boolean =>
  screen.name === 'offerChecking' || screen.name === 'requestChecking'
  || ((screen.name === 'offerConsent' || screen.name === 'requestConsent') && screen.busy);

/** The six-digit PIN as typed: digits only, at most `length`. */
export const normalizePin = (value: string, length = 6): string => value.replace(/\D/g, '').slice(0, length);

// ---- Consent ----------------------------------------------------------------------------------------

export interface HeldCredential {
  summary: CredentialSummary;
  details: CredentialDetails | null;
}

export type BlockedStatus = 'revoked' | 'suspended' | 'invalid';

/** Everything the share screen may show and do, decided in one place (and tested). */
export interface ConsentView {
  trusted: boolean;
  /** The verifier's trust-list name and stated purpose: only for a trusted verifier, never what an unknown party claims. */
  verifierName: string | null;
  /**
   * A trusted verifier identified on CertNet: its complete DID, always shown with its name (`verifierName`: the name the
   * CertNet trust registry holds, or null when it holds none). Null on X.509.
   */
  verifierDid: string | null;
  purpose: string | null;
  match: PresentationMatch | null;
  summary: CredentialSummary | null;
  /** The wallet already knows the credential is no longer good: it will not share it (as the app does). */
  blocked: BlockedStatus | null;
  options: SharingOption[];
  selected: SharingOption | null;
  /** Fields in every option: cannot be withheld. */
  required: string[];
  /** What the verifier asks for (the fullest option). */
  requested: string[];
  /** Fields of the credential that do not leave the wallet this time (with the current choice, or whatever is chosen). */
  staying: string[];
  canShare: boolean;
}

/** `delivered`: the share the request is locked to; it then decides the document and the option, not the visitor. */
export const consentView = (
  request: ResolvedPresentation,
  held: readonly HeldCredential[],
  optionIndex: number | null,
  locale: WalletLocale,
  delivered: DeliveredShare | null = null,
): ConsentView => {
  const trusted = request.verifier.trusted;
  const pinnedMatch = delivered ? request.matches.find((match) => match.credentialId === delivered.credentialId) : undefined;
  const chosen = !delivered
    ? chooseMatch(request.matches, held.map((item) => item.summary))
    : pinnedMatch ? { match: pinnedMatch, summary: held.find((item) => item.summary.id === pinnedMatch.credentialId)?.summary ?? null } : null;
  const options = chosen ? sharingOptions(chosen.match) : [];
  const selected = delivered
    ? options.find((option) => option.index === delivered.claimSetIndex) ?? null
    : optionIndex === null ? null : options[optionIndex] ?? null;
  const status = chosen?.summary?.status;
  const blocked: BlockedStatus | null = status === 'revoked' || status === 'suspended' || status === 'invalid' ? status : null;
  const requested = options[0]?.fields ?? [];
  const claims = Object.keys(held.find((item) => item.summary.id === chosen?.match.credentialId)?.details?.claims ?? {});
  const leaving = selected ? selected.fields : requested;
  return {
    trusted,
    verifierName: !request.verifier.trusted || request.verifier.ten === request.verifier.did ? null : safeText(request.verifier.ten),
    verifierDid: request.verifier.trusted ? certNetIssuerId(request.verifier.did) : null,
    purpose: trusted ? purposeText(request.purpose, locale) : null,
    match: chosen?.match ?? null,
    summary: chosen?.summary ?? null,
    blocked,
    options,
    selected,
    required: requiredFields(options),
    requested,
    staying: orderFields(claims.filter((name) => !leaving.includes(name))),
    canShare: trusted && chosen !== null && blocked === null && selected !== null,
  };
};

// ---- The wallet's behaviour, independent of React ------------------------------------------------------

export type WalletControllerEvent =
  /** `checked`: the wallet confirmed it all at receipt (status valid); false: stored but "not checked yet". */
  | { type: 'credentialReceived'; credentialId: string; checked: boolean }
  | { type: 'presentationSent'; itemId: number }
  /** A share of this request reached the verifier, which could not check it now: only "send again" or "stop" remain. */
  | { type: 'presentationDelivered'; itemId: number }
  | { type: 'presentationDeclined'; itemId: number }
  | { type: 'presentationBlocked'; itemId: number; status: BlockedStatus };

export interface WalletControllerState {
  screen: WalletScreen;
  held: HeldCredential[];
  /** True while the wallet works on something that must not be interrupted (an accept or a share in flight, a code being read). */
  busy: boolean;
  checking: { id: string; failed: boolean } | null;
  /** Per document: why its last check through CertNet did not settle it (set by a check in this tab). */
  notes: Readonly<Record<string, WalletCheckNote>>;
  /**
   * The CertNet name of the CertNet document the detail screen shows, from a lookup started when that screen opened
   * (or by "Check again"): `loading` until CertNet answers (up to about ten seconds when it hangs), then the name or
   * null. Never kept from an earlier visit: opening the screen again starts a new lookup.
   */
  lookup: NameLookup | null;
}

/** `failed`: CertNet did not answer (no name is known either way); `done`: it answered, with a name or without. */
export type NameLookup = { id: string; state: 'loading' } | { id: string; state: 'done'; name: string | null } | { id: string; state: 'failed' };

export type WalletLike = Pick<Wallet, 'offers' | 'credentials' | 'presentations'>;

/**
 * Per wallet ("phone"), by request (requestKey): the share that reached the verifier. Kept with the wallet, not the
 * controller, so a page that mounts the wallet again (another controller) still never offers a fresh choice; the
 * SDK's own pin (`pinned`) says the same for 10 minutes. A reload makes a new wallet with an empty memory.
 */
const deliveries = new WeakMap<WalletLike, Map<string, DeliveredShare>>();

/**
 * Drives one trial wallet. A new hand-off is refused while an accept or a share is in flight (it would
 * leave the outcome of that call unseen), and an outcome that arrives after the visitor moved on is still
 * reported: a credential the SDK stored is announced and listed, a sent answer is announced.
 */
export const createWalletController = (
  wallet: WalletLike,
  onEvent: (event: WalletControllerEvent) => void,
  locale: () => WalletLocale,
) => {
  let state: WalletControllerState = { screen: WALLET_HOME, held: [], busy: false, checking: null, notes: {}, lookup: null };
  const listeners = new Set<() => void>();
  let operation = 0;
  let inFlight = false;
  let currentItem: WalletInboxItem | null = null;
  const blockedReported = new Set<number>();
  const sentBefore = deliveries.get(wallet) ?? new Map<string, DeliveredShare>();
  deliveries.set(wallet, sentBefore);

  const set = (patch: Partial<WalletControllerState>) => {
    const next = { ...state, ...patch };
    state = { ...next, busy: inFlight || isBusyScreen(next.screen) };
    listeners.forEach((listener) => listener());
  };
  const dispatch = (event: WalletEvent) => set({ screen: walletReducer(state.screen, event) });

  const newestFirst = (items: HeldCredential[]) => [...items].sort((a, b) => Date.parse(b.summary.createdAt) - Date.parse(a.summary.createdAt));
  /** A document's details as the wallet keeps them: never with a CertNet name (that comes from a lookup made for the screen). */
  const withoutName = (credential: CredentialDetails): CredentialDetails => {
    const { issuerDisplayName: _askedNow, ...rest } = credential;
    return rest;
  };

  const refreshHeld = async () => {
    const summaries = await wallet.credentials.list();
    const known = new Map(state.held.map((item) => [item.summary.id, item.details]));
    // At once: every document that needs no lookup to be listed (a CertNet one is listed by its identifier; its claims
    // follow), so a slow CertNet never leaves a wallet that holds documents looking empty.
    set({ held: newestFirst(summaries.filter((summary) => summary.trustPath === 'did' || known.get(summary.id)).map((summary) => ({ summary, details: known.get(summary.id) ?? null }))) });
    const held = await Promise.all(summaries.map(async (summary) => {
      const before = known.get(summary.id);
      // A CertNet document's claims never change, and reading it again asks CertNet for a name nobody reads from here.
      if (summary.trustPath === 'did' && before) return { summary, details: before };
      const result = await wallet.credentials.get(summary.id);
      return { summary, details: result.ok ? withoutName(result.credential) : null };
    }));
    set({ held: newestFirst(held) });
    return held;
  };

  let lookups = 0;
  const isCertNetDocument = (credentialId: string) => state.held.find((item) => item.summary.id === credentialId)?.summary.trustPath === 'did';
  /** The detail screen's name for a CertNet document: a fresh `get` (one CertNet question), shown while it is the latest. */
  const lookUpName = async (credentialId: string) => {
    const lookup = ++lookups;
    set({ lookup: { id: credentialId, state: 'loading' } });
    const result = await wallet.credentials.get(credentialId);
    if (lookup !== lookups) return;
    set({
      lookup: result.ok ? { id: credentialId, state: 'done', name: result.credential.issuerDisplayName ?? null } : { id: credentialId, state: 'failed' },
      // The claims come with it when the document was listed before they were read.
      held: result.ok ? state.held.map((item) => (item.summary.id === credentialId && !item.details ? { ...item, details: withoutName(result.credential) } : item)) : state.held,
    });
  };

  /**
   * Re-checks a stored document and keeps CertNet's part of the answer for the detail screen. `fresh`: the visitor wants a
   * new answer, so the status list is read now and not taken from the copy up to 15 minutes old (LG-10).
   */
  const recheck = async (credentialId: string, fresh = false) => {
    const result = await wallet.credentials.refreshStatus(credentialId, fresh ? { fresh: true } : undefined);
    const held = await refreshHeld();
    const trustPath = held.find((item) => item.summary.id === credentialId)?.summary.trustPath ?? 'x509';
    const note = result.ok ? checkNoteFor(trustPath, result.checks) : null;
    const notes: Record<string, WalletCheckNote> = { ...state.notes };
    if (note) notes[credentialId] = note;
    else delete notes[credentialId];
    set({ notes });
    return result;
  };

  /**
   * A request opened: the documents it could use are checked again now, in parallel and without holding the screen back
   * (LG-11). A document the issuer has meanwhile revoked or suspended is then known to the screen, which says so before
   * anything is sent (the stored status decides, as it always did).
   */
  const recheckOffered = async (request: ResolvedPresentation) => {
    await Promise.all(request.matches.map((match) => wallet.credentials.refreshStatus(match.credentialId, { fresh: true }).catch(() => undefined)));
    await refreshHeld().catch(() => undefined);
    reportBlocked();
  };

  const reportBlocked = () => {
    if (state.screen.name !== 'requestConsent' || !currentItem || blockedReported.has(currentItem.id)) return;
    const view = consentView(state.screen.request, state.held, state.screen.optionIndex, locale(), state.screen.delivered);
    if (view.trusted && view.blocked) {
      blockedReported.add(currentItem.id);
      onEvent({ type: 'presentationBlocked', itemId: currentItem.id, status: view.blocked });
    }
  };

  return {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh: refreshHeld,

    /** Opens what the page handed over. Refused (false) while an accept or a share is in flight. */
    open(item: WalletInboxItem): boolean {
      if (inFlight) return false;
      if (state.screen.name === 'offerConsent') void wallet.offers.discard(state.screen.offer);
      const op = ++operation;
      currentItem = item;
      if (item.kind === 'offer') {
        dispatch({ type: 'checkOffer' });
        void wallet.offers.resolve(item.text).then((result) => {
          if (op !== operation) return;
          dispatch(result.ok ? { type: 'offerResolved', offer: result.offer } : { type: 'offerRefused', code: result.code });
        });
      } else {
        dispatch({ type: 'checkRequest' });
        const key = requestKey(item.text);
        void Promise.all([wallet.presentations.resolve(item.text), refreshHeld()]).then(([result]) => {
          if (op !== operation) return;
          // A request a share of which already reached the verifier never opens as a fresh choice again.
          const before = sentBefore.get(key) ?? null;
          if (result.ok) {
            const share = pinnedShare(result.request);
            // The SDK's pin does not say which answer it followed: "may have been sent" unless this wallet saw "received, not checked".
            const pinned = share && (before ? before.maybeSent : true) ? { ...share, maybeSent: true as const } : share;
            if (pinned) {
              sentBefore.set(key, pinned);
              dispatch({ type: 'requestResolved', request: result.request, delivered: pinned });
              onEvent({ type: 'presentationDelivered', itemId: item.id });
            } else if (before || result.request.pinned) {
              // The SDK no longer holds what was sent (its pin lapsed): nothing can be sent for it any more. Dropping it
              // tells a trusted verifier "declined" when no pin is left, which after a share this wallet sent would be false.
              if (!before || result.request.pinned) void wallet.presentations.decline(result.request);
              dispatch({ type: 'requestUsedUp', fields: before?.fields ?? null });
            } else {
              dispatch({ type: 'requestResolved', request: result.request, delivered: null });
              void recheckOffered(result.request);
            }
          } else if (before && (result.code === 'REQUEST_INVALID' || result.code === 'REQUEST_EXPIRED')) {
            // Sent as often as allowed, or closed: say so, and what it already holds.
            dispatch({ type: 'requestUsedUp', fields: before.fields });
          } else {
            dispatch({ type: 'requestRefused', code: result.code, didVerifier: key.startsWith(DID_CLIENT_ID_PREFIX) });
          }
          reportBlocked();
        });
      }
      return true;
    },

    /** `pin` is needed only while the offer's code is not redeemed. 'pinIncomplete': nothing was sent. */
    async accept(pin: string): Promise<'pinIncomplete' | 'done' | 'ignored'> {
      const screen = state.screen;
      if (screen.name !== 'offerConsent' || screen.busy || inFlight) return 'ignored';
      const needsPin = !screen.offer.codeRedeemed && screen.offer.txCode !== null;
      if (needsPin && pin.length < (screen.offer.txCode?.length ?? 6)) return 'pinIncomplete';
      const op = operation;
      inFlight = true;
      dispatch({ type: 'accept' });
      let result: AcceptResult;
      try {
        result = await wallet.offers.accept(screen.offer, needsPin ? { txCode: pin } : {});
      } finally {
        inFlight = false;
      }
      if (result.ok) {
        // Stored by the SDK: list it and say so, whatever the screen shows now.
        await refreshHeld();
        onEvent({ type: 'credentialReceived', credentialId: result.credentialId, checked: result.status === 'valid' });
      }
      if (op === operation) dispatch({ type: 'accepted', result });
      else set({});
      return 'done';
    },

    choose(optionIndex: number) {
      dispatch({ type: 'chooseOption', optionIndex });
    },

    async share(): Promise<void> {
      const screen = state.screen;
      if (screen.name !== 'requestConsent' || screen.busy || inFlight || !currentItem) return;
      const view = consentView(screen.request, state.held, screen.optionIndex, locale(), screen.delivered);
      if (!view.canShare || !view.match || !view.selected) return;
      const item = currentItem;
      const op = operation;
      // Once a share reached the verifier, exactly that share goes again (the SDK refuses any other).
      const attempt: DeliveredShare = screen.delivered ?? { credentialId: view.match.credentialId, claimSetIndex: view.selected.index, fields: view.selected.fields };
      inFlight = true;
      dispatch({ type: 'submit' });
      let result: Awaited<ReturnType<WalletLike['presentations']['submit']>>;
      try {
        result = await wallet.presentations.submit(screen.request, { credentialId: attempt.credentialId, claimSetIndex: attempt.claimSetIndex });
      } finally {
        inFlight = false;
      }
      if (result.ok) {
        onEvent({ type: 'presentationSent', itemId: item.id });
        // The wallet learns the credential's current status afterwards, as the app refreshes it.
        void recheck(attempt.credentialId);
      } else if (requestProblemFor(result.code, 'submit') === 'verifierCouldNotCheck') {
        // Received, not checked: remembered whatever the screen shows now.
        sentBefore.set(requestKey(item.text), attempt);
        onEvent({ type: 'presentationDelivered', itemId: item.id });
      } else if (!screen.delivered && !result.notSent && (result.code === 'VERIFIER_ERROR' || result.code === 'NETWORK_ERROR')) {
        // The POST may have reached the verifier (the SDK pins the request to it too): only this same share may go again.
        // Not when nothing left the device (`notSent`): nothing is pinned, the choice stays free.
        sentBefore.set(requestKey(item.text), { ...attempt, maybeSent: true });
      }
      if (op !== operation) {
        set({});
        return;
      }
      dispatch(result.ok ? { type: 'submitted', verifierName: view.verifierName, fields: attempt.fields } : { type: 'submitFailed', code: result.code, attempt, ...(result.notSent && { notSent: true }) });
    },

    /**
     * The screen and the page move on at once; the SDK's decline (which also tells a trusted verifier nothing was shared,
     * LG-14) is awaited after that, so the visitor never waits for the network.
     */
    async decline(): Promise<void> {
      const screen = state.screen;
      if (screen.name !== 'requestConsent' || screen.busy || inFlight || !currentItem) return;
      const told = wallet.presentations.decline(screen.request);
      dispatch({ type: 'declined' });
      // Stopping after a share reached the verifier is not a refusal: they hold what was sent.
      if (!screen.delivered) onEvent({ type: 'presentationDeclined', itemId: currentItem.id });
      await told.catch(() => undefined);
    },

    home() {
      if (inFlight) return;
      if (state.screen.name === 'offerConsent') void wallet.offers.discard(state.screen.offer);
      operation += 1;
      dispatch({ type: 'home' });
    },

    openDetail(credentialId: string) {
      if (inFlight) return;
      // The name is looked up now, for this visit (the screen shows the document at once, the name when CertNet answers).
      if (isCertNetDocument(credentialId)) void lookUpName(credentialId);
      dispatch({ type: 'openDetail', credentialId });
    },

    async checkAgain(credentialId: string) {
      const certnet = isCertNetDocument(credentialId);
      // The check asks CertNet again: the name shown until now is not shown while the answer is pending.
      const lookup = certnet ? ++lookups : lookups;
      set({ checking: { id: credentialId, failed: false }, ...(certnet ? { lookup: { id: credentialId, state: 'loading' as const } } : {}) });
      const result = await recheck(credentialId, true);
      // CertNet unreachable (the check failed, or it settled nothing for that reason): no answer about the name either.
      const unanswered = !result.ok || state.notes[credentialId] === 'certnetUnavailable';
      if (certnet && lookup === lookups) set({ lookup: unanswered ? { id: credentialId, state: 'failed' } : { id: credentialId, state: 'done', name: result.ok ? result.issuerDisplayName ?? null : null } });
      set({ checking: result.ok && result.status !== 'unknown' ? null : { id: credentialId, failed: true } });
    },
  };
};

export type WalletController = ReturnType<typeof createWalletController>;
