/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CERTNET_CONFIG } from './config';

// Which sample products the guided product demo (/{locale}/demo/product-journey) offers, mirroring the diploma demo's
// `?truong=` (guidedDiplomaDemo.ts). `x509`: the four samples signed by the organisations on Identra's list
// (SN-2026-000001..4). `certnet`: the four signed by the organisations recognised through CertNet (SN-2026-100001..4,
// ADR-0020 addendum), only in a build with CertNet, where they are the default; `?mau=x509` opens the X.509 ones. A
// build without CertNet always offers `x509` and ignores the parameter, as before.
export type ProductSampleSet = 'x509' | 'certnet';

export const PRODUCT_SAMPLE_PARAM = 'mau';
export const PRODUCT_SAMPLE_GTIN = '09520123456788';

/** Same four scenarios in both sets: complete, in progress, inspection revoked, inspection record changed after signing. */
export const PRODUCT_SAMPLE_SERIALS: Record<ProductSampleSet, readonly string[]> = {
  x509: ['SN-2026-000001', 'SN-2026-000002', 'SN-2026-000003', 'SN-2026-000004'],
  certnet: ['SN-2026-100001', 'SN-2026-100002', 'SN-2026-100003', 'SN-2026-100004'],
};

/** The set the address asks for: in a build with CertNet, CertNet unless `?mau=x509`; without CertNet always `x509`. */
export const productSampleSetFor = (search: URLSearchParams, certnet: boolean): ProductSampleSet =>
  certnet && search.get(PRODUCT_SAMPLE_PARAM) !== 'x509' ? 'certnet' : 'x509';

/** The query string that opens a set: explicit in a build with CertNet, empty without it (there is only one set). */
export const productSampleSearch = (set: ProductSampleSet, certnet: boolean = CERTNET_CONFIG !== null): string =>
  certnet ? `?${PRODUCT_SAMPLE_PARAM}=${set}` : '';

export const productPath = (serial: string) => `/01/${PRODUCT_SAMPLE_GTIN}/21/${serial}`;
