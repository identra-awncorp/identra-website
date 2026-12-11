/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// The browser side of the SDK's HttpFetch, and the CertNet path (ADR-0020) built on it. Shared by the web trial wallet
// (demoWallet.ts) and the product page's verifier (productLoader.ts). Imports nothing from @identra/sdk-app, so the
// product page's chunk does not carry the wallet.
import { createCertNetDidResolver, createCertNetStatusLists, createCertNetTrustRegistry, createMappedFetch, type HttpFetch } from '@identra/sdk-core';
import type { CertNetConfig } from './config';

export interface BrowserFetchLimits {
  /** Body cap when a call names none. */
  maxBytes: number;
  /** Timeout when a call names none. */
  timeoutMs: number;
  /** The error thrown, before any request, when the browser reports itself offline. */
  notSent: (reason: string) => Error;
}

/**
 * An answer bigger than the call allows is not read further. It comes back as an empty answer that declares
 * the bytes seen, so the SDK's guard refuses it as the server's fault (ISSUER_ERROR, "sent more than"), not as
 * the visitor's network: throwing here would be reported as NETWORK_ERROR.
 */
const tooLarge = (status: number, size: number) =>
  ({ status, headers: new Headers({ 'content-length': String(size) }), text: async () => '' });

/**
 * The SDK's HttpFetch on top of the browser's fetch (architecture section 2): never follows a redirect
 * (`manual`: the browser hands back an opaque answer, reported as a 3xx so the wallet refuses it), aborts
 * at `timeoutMs` (body included) and stops reading as soon as the body passes `maxBytes`. No cookies, no
 * HTTP cache, no referrer. A browser that reports itself offline never gets the call: `limits.notSent` makes the error
 * (the trial wallet's NotSentError tells it that nothing was sent, so a share is neither pinned nor counted, LG-07). Any
 * other failure stays "may have been sent". Defaults when a call names no limit: `limits`.
 */
export const createLimitedBrowserFetch = (
  limits: BrowserFetchLimits,
  doFetch: typeof fetch = (...args) => globalThis.fetch(...args),
  isOffline: () => boolean = () => globalThis.navigator?.onLine === false,
): HttpFetch =>
  async (url, init) => {
    if (isOffline()) throw limits.notSent('the browser is offline');
    const maxBytes = init?.maxBytes ?? limits.maxBytes;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), init?.timeoutMs ?? limits.timeoutMs);
    try {
      const response = await doFetch(url, {
        method: init?.method ?? 'GET',
        ...(init?.headers && { headers: init.headers }),
        ...(init?.body !== undefined && { body: init.body }),
        redirect: 'manual',
        credentials: 'omit',
        cache: 'no-store',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (response.type === 'opaqueredirect') {
        return { status: 302, headers: new Headers(), text: async () => '' };
      }
      const declared = Number(response.headers.get('content-length') ?? 0);
      if (declared > maxBytes) {
        controller.abort();
        return tooLarge(response.status, declared);
      }
      const chunks: Uint8Array[] = [];
      let size = 0;
      const reader = response.body?.getReader();
      if (reader) {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxBytes) {
            controller.abort();
            return tooLarge(response.status, size);
          }
          chunks.push(value);
        }
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
      }
      const text = new TextDecoder().decode(bytes);
      return { status: response.status, headers: response.headers, text: async () => text };
    } finally {
      clearTimeout(timer);
    }
  };

/**
 * The fetch the CertNet clients get: the gateway origin only (mapped to a loopback address in local work); any
 * other URL is refused before the network (the SDK reads that as "no answer").
 */
export const createGatewayFetch = (certnet: CertNetConfig, browserFetch: HttpFetch): HttpFetch => {
  const origin = new URL(certnet.gatewayUrl).origin;
  const toGateway = certnet.fetchOrigin === origin ? browserFetch : createMappedFetch(browserFetch, { [origin]: certnet.fetchOrigin });
  return (url, init) => (url.startsWith(`${origin}/`) ? toGateway(url, init) : Promise.reject(new TypeError('not the CertNet gateway')));
};

/**
 * The SDK's CertNet resolver, trust registry and status lists (ADR-0020 and its addendum of 2026-12-12), over the same
 * browser fetch: no redirect, the SDK's timeout and size cap, the gateway origin only. `network` also lets the wallet
 * refuse an offer declaring an identifier of another network before the PIN is used. `statusLists` reads a DID issuer's
 * revocation list on CertNet (`certnet_status_list`); it sends If-None-Match, so the gateway must allow that header in its
 * CORS preflight and expose ETag (without ETag every check simply reads the whole list again).
 */
export const createCertNetPath = (certnet: CertNetConfig, browserFetch: HttpFetch, clock: { now(): Date }) => {
  const fetch = createGatewayFetch(certnet, browserFetch);
  const { gatewayUrl, network } = certnet;
  return {
    resolver: createCertNetDidResolver({ gatewayUrl, network, fetch, clock }),
    trustRegistry: createCertNetTrustRegistry({ gatewayUrl, network, fetch }),
    statusLists: createCertNetStatusLists({ gatewayUrl, network, fetch }),
    network,
  };
};
