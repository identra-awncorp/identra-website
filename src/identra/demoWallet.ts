/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The web trial wallet ("Ví thử trên web"): the SDK's own wallet (@identra/sdk-app) running in the page,
// assembled the way the e2e harness assembles its Node wallet (e2e/wallet/wallet.mjs), with browser
// stand-ins for what a phone provides. Real protocol, real cryptography, real API; what differs from the
// Identra app is where the secrets live: here keys and credentials are JavaScript values in this tab's
// memory (gone on reload), on the phone they sit in the secure hardware. Nothing is written to storage.
// The same goes for what it remembers of a request whose share reached the verifier (the SDK's pin, and the
// trial wallet's own note of it, demoWalletModel.ts): while this wallet lives, opening that request again only
// offers the same share again or stopping; a reload makes a new wallet that remembers nothing of it.
// Loaded only through a dynamic import (demoWalletLoader.ts), never by the marketing bundle.
import { createMappedFetch, type HttpFetch } from '@identra/sdk-core';
import { createCertNetPath, createLimitedBrowserFetch } from './browserFetch';
import type { CertNetConfig } from './config';
import {
  createCredentialVault,
  createInMemoryCredentialRepository,
  createInMemorySecretStorage,
  createSoftwareKeyStore,
  createWallet,
  DEFAULT_MAX_BYTES,
  NotSentError,
  PROTOCOL_TIMEOUT_MS,
  type Wallet,
} from '@identra/sdk-app';

/** The trial wallet's browser fetch: the wallet's own limits and its NotSentError (see createLimitedBrowserFetch). */
export const createBrowserFetch = (doFetch?: typeof fetch, isOffline?: () => boolean): HttpFetch =>
  createLimitedBrowserFetch({ maxBytes: DEFAULT_MAX_BYTES, timeoutMs: PROTOCOL_TIMEOUT_MS, notSent: (reason) => new NotSentError(reason) }, doFetch, isOffline);

export interface DemoWalletOptions {
  /** The canonical API origin: offers and requests must name it (the app's `allowedOrigins`). */
  apiOrigin: string;
  /** Where requests for the canonical origin go (the same origin in production, a loopback in development). */
  apiUrl: string;
  /** The pinned Identra root(s), DER. */
  trustedRoots: Uint8Array[];
  /** Tests only: the browser's fetch stand-in. */
  fetch?: typeof fetch;
  /** Tests only: stands in for `navigator.onLine === false`. */
  isOffline?: () => boolean;
  /** The wallet's clock; the page passes one corrected by the server's clock (a wrong device clock breaks every time check). */
  clock?: { now(): Date };
  /** The CertNet gateway (config.ts); null or absent: the CertNet path is off, as without this option. */
  certnet?: CertNetConfig | null;
}

/** A fresh wallet with nothing in it. Each call is a new "phone": new keys, empty vault. */
export const createDemoWallet = ({ apiOrigin, apiUrl, trustedRoots, fetch: doFetch, isOffline, clock = { now: () => new Date() }, certnet = null }: DemoWalletOptions): Wallet => {
  const browserFetch = createBrowserFetch(doFetch, isOffline);
  const fetchForWallet = apiUrl === apiOrigin ? browserFetch : createMappedFetch(browserFetch, { [apiOrigin]: apiUrl });
  const random = { bytes: (n: number) => globalThis.crypto.getRandomValues(new Uint8Array(n)) };
  return createWallet({
    keyStore: createSoftwareKeyStore({ secrets: createInMemorySecretStorage(), random }),
    vault: createCredentialVault({
      repository: createInMemoryCredentialRepository(),
      secrets: createInMemorySecretStorage(),
      random,
      clock,
    }),
    fetch: fetchForWallet,
    random,
    clock,
    trustedRoots,
    trustListUrl: `${apiOrigin}/trust-list`,
    allowedOrigins: [apiOrigin],
    ...(certnet && { dpki: createCertNetPath(certnet, browserFetch, clock) }),
  });
};

export type { Wallet };
export { createCertNetPath, createGatewayFetch } from './browserFetch';
