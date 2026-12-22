'use client';

import React, { useState } from 'react';
import { Landmark } from 'lucide-react';
import { UMBRA_LOGO_HORIZONTAL, UMBRA_LOGO_STACKED } from '@/lib/bqms-data';

interface UmbraLogoProps {
  variant?: 'horizontal' | 'stacked';
  className?: string;
}

export function UmbraLogo({ variant = 'horizontal', className = '' }: UmbraLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`inline-flex items-center gap-2.5 select-none ${
          variant === 'stacked' ? 'flex-col gap-3' : ''
        } ${className}`}
      >
        <span
          className={`inline-flex items-center justify-center rounded-xl bg-deep-burgundy text-amber-accent shadow-sm ${
            variant === 'stacked' ? 'w-20 h-20' : 'w-11 h-11'
          }`}
        >
          <Landmark className={variant === 'stacked' ? 'w-10 h-10' : 'w-6 h-6'} />
        </span>
        <div className={variant === 'stacked' ? 'text-center' : 'text-left'}>
          <p
            className={`font-headline font-bold tracking-tight text-deep-burgundy ${
              variant === 'stacked' ? 'text-2xl' : 'text-lg leading-none'
            }`}
          >
            UMBRA BANK
          </p>
          <p className="font-label text-[10px] uppercase tracking-[0.2em] text-light-on-surface-variant mt-0.5">
            Queue Management
          </p>
        </div>
      </div>
    );
  }

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={variant === 'stacked' ? UMBRA_LOGO_STACKED : UMBRA_LOGO_HORIZONTAL}
      alt="Umbra Bank"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
