/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, type ReactNode } from 'react';
import { Check, Copy, Smartphone } from 'lucide-react';

interface IdentraWalletLinkProps {
  /** An `openid4vp://` or `openid-credential-offer://` link already validated by its client. */
  href: string;
  openLabel: string;
  linkLabel: string;
  copyLabel: string;
  copiedLabel: string;
  /** On touch devices the "open in wallet" button comes first and is the primary action. */
  emphasizeOpen: boolean;
  /** Shown right under the open button (the touch-device hint of the employer dialog). */
  afterOpen?: ReactNode;
}

const focusRing = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#354CE1] focus-visible:ring-offset-2';

/** The wallet link as a person uses it: a button to open it and a button to copy it. The link text itself is not shown. */
export default function IdentraWalletLink({ href, openLabel, linkLabel, copyLabel, copiedLabel, emphasizeOpen, afterOpen }: IdentraWalletLinkProps) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-3">
      <a
        href={href}
        className={`type-control inline-flex min-h-11 items-center gap-2 rounded-full px-5 transition-colors ${focusRing} ${
          emphasizeOpen ? 'bg-[#354CE1] text-white hover:bg-[#2539BE]' : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <Smartphone aria-hidden="true" className="h-4 w-4" />
        {openLabel}
      </a>
      {afterOpen}
      {/* The raw link is not printed: it is machine text. The buttons are the way to use it; `data-wallet-link` lets a test read it. */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 p-3" data-wallet-link={href}>
        <p className="type-caption text-slate-600">{linkLabel}</p>
        <button
          type="button"
          onClick={() => void copy()}
          className={`type-control inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-slate-700 hover:bg-slate-200 ${focusRing}`}
        >
          {copied ? <Check aria-hidden="true" className="h-4 w-4" /> : <Copy aria-hidden="true" className="h-4 w-4" />}
          {copied ? copiedLabel : copyLabel}
        </button>
      </div>
      <p role="status" aria-live="polite" className="sr-only">{copied ? copiedLabel : ''}</p>
    </div>
  );
}
