/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ExternalLink } from 'lucide-react';
import { useId } from 'react';
import { CERTNET_CONFIG, certNetPublicUrl, certNetRecordUrls } from '../identra/config';
import { CERTNET_RECORD_LINKS_TRANSLATIONS } from '../translations/CertNetRecordLinksTranslations';
import { getLocalizedRecord } from '../utils/i18nRuntime';

/**
 * "Check on CertNet" (ADR-0020): beside an issuer recognised through CertNet, links to the gateway's public records for
 * it (its DID document and its recognition for `vcType`), so an outsider can compare the signing key and the recognition
 * themselves. Renders nothing without a gateway (a build without CertNet). `gatewayUrl`: defaults to this build's.
 * `role="verifier"`: the same records for a verifier (`vcType` VERIFIER_ROLE_TYPE), worded for the one asking.
 */
export default function CertNetRecordLinks({
  did,
  vcType,
  language,
  gatewayUrl = CERTNET_CONFIG ? certNetPublicUrl(CERTNET_CONFIG) : null,
  className = '',
  role = 'issuer',
}: {
  did: string;
  vcType: string;
  language: string;
  gatewayUrl?: string | null;
  className?: string;
  role?: 'issuer' | 'verifier';
}) {
  const headingId = useId();
  if (!gatewayUrl) return null;
  const all = getLocalizedRecord(CERTNET_RECORD_LINKS_TRANSLATIONS, language as keyof typeof CERTNET_RECORD_LINKS_TRANSLATIONS, 'CERTNET_RECORD_LINKS_TRANSLATIONS');
  const copy = role === 'verifier' ? { ...all, ...all.verifier } : all;
  const urls = certNetRecordUrls(gatewayUrl, did, vcType);
  const link = (href: string, label: string, testId: string) => (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-6 items-start gap-1.5 font-semibold text-[#2539BE] underline underline-offset-2 hover:text-[#0F1E36] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#354CE1] focus-visible:ring-offset-2"
        data-testid={testId}
      >
        <span>{label}<span className="sr-only"> {copy.newTab}</span></span>
        <ExternalLink aria-hidden="true" className="mt-1 h-3.5 w-3.5 shrink-0" />
      </a>
    </li>
  );
  return (
    <section aria-labelledby={headingId} className={`type-body-sm rounded-2xl bg-[#EEF1FF] px-4 py-3 text-left font-normal text-slate-700 ${className}`} data-testid="certnet-record-links" data-role={role}>
      <p id={headingId} className="font-semibold text-[#0F1E36]">{copy.title}</p>
      <ul className="mt-1 space-y-1">
        {link(urls.didDocument, copy.didDocument, 'certnet-record-did')}
        {link(urls.accreditation, copy.accreditation, 'certnet-record-accreditation')}
      </ul>
      <p className="mt-2 text-slate-600">{copy.note}</p>
    </section>
  );
}
