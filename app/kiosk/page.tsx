'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Briefcase,
  CreditCard,
  Landmark,
  Printer,
  Star,
} from 'lucide-react';
import { UmbraLogo } from '@/components/UmbraLogo';
import { useBQMS } from '@/lib/bqms-store';
import type { QueueTicket, ServiceCategory } from '@/lib/types';

function ServiceIcon({ icon, className }: { icon: ServiceCategory['kioskIcon']; className?: string }) {
  switch (icon) {
    case 'payments':
      return <Banknote className={className} aria-hidden="true" />;
    case 'north_east':
      return <ArrowUpRight className={className} aria-hidden="true" />;
    case 'credit_card':
      return <CreditCard className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className={className} aria-hidden="true" />;
    default:
      return <Landmark className={className} aria-hidden="true" />;
  }
}

export default function CustomerKioskPage() {
  const { state, issueKioskTicket } = useBQMS();
  const [lang, setLang] = useState<'en' | 'mm'>('en');
  const [issuedTicket, setIssuedTicket] = useState<{
    ticket: QueueTicket;
    svc: ServiceCategory;
  } | null>(null);
  const [clockLabel, setClockLabel] = useState('Dec 22, 2026 · 01:54 PM');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
      setClockLabel(`${dateStr} · ${timeStr}`);
    };
    updateClock();
    const id = setInterval(updateClock, 30000);
    return () => clearInterval(id);
  }, []);

  const visibleKioskServices = state.services.filter((s) => s.showOnKiosk);
  const standardKioskServices = visibleKioskServices.filter((s) => !s.isPriority);
  const priorityKioskServices = visibleKioskServices.filter((s) => s.isPriority);
  const kioskServices = [...standardKioskServices, ...priorityKioskServices];

  const handleSelectService = (svc: ServiceCategory) => {
    const ticket = issueKioskTicket(svc.prefix);
    setIssuedTicket({ ticket, svc });
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface">
      {/* Kiosk Top Bar */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-lg py-gutter-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <Link href="/" className="shrink-0">
              <UmbraLogo variant="horizontal" className="h-14 w-auto object-contain" />
            </Link>
            <div className="pl-gutter-md border-l border-light-outline-variant min-w-0">
              <p className="font-title text-title-md text-light-on-surface truncate">
                Umbra Bank
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant truncate">
                Self-Service Check-In
              </p>
            </div>
          </div>

          {/* Language Switcher (EN / MM) */}
          <div
            className="inline-flex items-center p-1 rounded-full bg-light-surface-container-lowest border border-light-outline-variant shadow-sm shrink-0"
            role="group"
            aria-label="Language selection"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={
                lang === 'en'
                  ? 'px-4 py-1.5 rounded-full bg-deep-burgundy text-on-deep-burgundy font-label text-label-sm transition-colors'
                  : 'px-4 py-1.5 rounded-full text-light-on-surface-variant font-label text-label-sm transition-colors hover:text-light-on-surface'
              }
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('mm')}
              className={
                lang === 'mm'
                  ? 'px-4 py-1.5 rounded-full bg-deep-burgundy text-on-deep-burgundy font-label text-label-sm lang-mm transition-colors'
                  : 'px-4 py-1.5 rounded-full text-light-on-surface-variant font-label text-label-sm lang-mm transition-colors hover:text-light-on-surface'
              }
            >
              MM
            </button>
          </div>
        </div>
      </header>

      {/* Main Kiosk Content */}
      <main className="flex-1 px-gutter-lg py-gutter-xl">
        <div className="max-w-2xl mx-auto">
          {!issuedTicket ? (
            <section className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col items-center text-center gap-gutter-xs pb-gutter-xs">
                <h1
                  className={`font-headline text-headline-lg text-deep-burgundy text-balance ${
                    lang === 'mm' ? 'lang-mm' : ''
                  }`}
                >
                  {lang === 'mm'
                    ? 'မင်္ဂလာပါ။ ဝန်ဆောင်မှုကို ရွေးချယ်ပါ'
                    : 'Welcome! Choose a service'}
                </h1>
                <p
                  className={`font-body text-body-lg text-light-on-surface-variant text-pretty ${
                    lang === 'mm' ? 'lang-mm' : ''
                  }`}
                >
                  {lang === 'mm'
                    ? 'တိုကင်နံပါတ်ထုတ်ယူရန် အောက်ပါခလုတ်ကို နှိပ်ပါ'
                    : 'Tap a button below to print your queue ticket'}
                </p>
              </div>

              {/* Single-Column Stacked Service Cards */}
              <div className="flex flex-col gap-gutter-md">
                {kioskServices.map((svc, idx) => {
                  const isPriority = Boolean(svc.isPriority);
                  return (
                    <motion.button
                      key={svc.id}
                      type="button"
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.28, delay: idx * 0.05 }}
                      onClick={() => handleSelectService(svc)}
                      className={
                        isPriority
                          ? 'text-left bg-light-tertiary-container border-2 border-amber-accent rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(255,191,0,0.14)] flex flex-col gap-gutter-md cursor-pointer transition-colors hover:bg-dark-on-tertiary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-accent'
                          : 'text-left bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-md cursor-pointer transition-colors hover:border-deep-burgundy hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary'
                      }
                    >
                      <div className="flex items-center justify-between gap-gutter-sm w-full">
                        <span
                          className={
                            isPriority
                              ? 'inline-flex items-center justify-center w-12 h-12 rounded-md bg-amber-accent text-on-amber-accent'
                              : 'inline-flex items-center justify-center w-12 h-12 rounded-md bg-light-secondary-container text-deep-burgundy'
                          }
                        >
                          <ServiceIcon icon={svc.kioskIcon} className="w-6 h-6" />
                        </span>
                        <span
                          className={
                            isPriority
                              ? 'inline-flex items-center px-3 py-1 rounded-full bg-amber-accent text-on-amber-accent font-mono text-mono-sm tabular-nums'
                              : 'inline-flex items-center px-3 py-1 rounded-full bg-light-secondary-container text-deep-burgundy font-mono text-mono-sm tabular-nums'
                          }
                        >
                          ~{svc.kioskWait}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <h2
                          className={`font-headline text-headline-sm text-deep-burgundy ${
                            lang === 'mm' ? 'lang-mm' : ''
                          }`}
                        >
                          {lang === 'mm' ? svc.kioskTitleMm : svc.kioskTitleEn}
                        </h2>
                        <p
                          className={`font-body text-body-md ${
                            isPriority
                              ? 'text-on-amber-accent'
                              : 'text-light-on-surface-variant'
                          } ${lang === 'mm' ? 'lang-mm' : ''}`}
                        >
                          {lang === 'mm' ? svc.kioskDescMm : svc.kioskDescEn}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>

              {/* Assistance Info Banner */}
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded-lg px-gutter-lg py-gutter-md text-center">
                <p
                  className={`font-body text-body-md text-deep-burgundy ${
                    lang === 'mm' ? 'lang-mm' : ''
                  }`}
                >
                  {lang === 'mm'
                    ? 'အကူအညီလိုအပ်ပါက ရွှေရောင် Priority & VIP ခလုတ်ကို နှိပ်ပါ သို့မဟုတ် ဝန်ထမ်းကို မေးမြန်းပါ။'
                    : 'Need assistance? Tap the gold Priority & VIP option or ask our greeter.'}
                </p>
              </div>
            </section>
          ) : (
            /* Step 2: Generated Ticket Receipt View */
            <motion.section
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.25 }}
              className="max-w-lg mx-auto"
            >
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col items-center text-center gap-gutter-lg">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm">
                  {lang === 'mm' ? 'တိုကင်ထုတ်ယူပြီးပါပြီ' : 'Ticket Issued'}
                </span>

                <div className="flex flex-col gap-gutter-xs">
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {lang === 'mm' ? 'သင့်တိုကင်နံပါတ်' : 'Your Queue Number'}
                  </p>
                  <p className="font-mono text-display-xl text-deep-burgundy tabular-nums">
                    {issuedTicket.ticket.number}
                  </p>
                  <p
                    className={`font-headline text-headline-sm text-light-on-surface ${
                      lang === 'mm' ? 'lang-mm' : ''
                    }`}
                  >
                    {lang === 'mm'
                      ? issuedTicket.svc.kioskTitleMm
                      : issuedTicket.svc.kioskTitleEn}
                  </p>
                </div>

                <div className="w-full grid grid-cols-2 gap-gutter-md bg-light-surface-container-low rounded-md p-gutter-md border border-light-outline-variant">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {lang === 'mm' ? 'ခန့်မှန်းစောင့်ဆိုင်းချိန်' : 'Estimated Wait'}
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {issuedTicket.svc.kioskWait}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      {lang === 'mm' ? 'တာဝန်ကျကောင်တာ' : 'Assigned Area'}
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface">
                      Counters {issuedTicket.svc.assignedCounters}
                    </span>
                  </div>
                </div>

                <footer className="no-print w-full flex flex-col sm:flex-row items-center justify-center gap-gutter-md pt-gutter-sm">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
                  >
                    <Printer className="w-5 h-5" aria-hidden="true" />
                    <span>{lang === 'mm' ? 'တိုကင်ပရင့်ထုတ်မည်' : 'Print Ticket'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIssuedTicket(null)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors"
                  >
                    <span>{lang === 'mm' ? 'ပြီးပြီ' : 'Done'}</span>
                  </button>
                </footer>
              </article>
            </motion.section>
          )}
        </div>
      </main>

      {/* Kiosk Footer */}
      <footer className="px-gutter-lg py-gutter-md border-t border-light-outline-variant bg-light-surface-container-lowest">
        <div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-2 text-light-on-surface-variant font-label text-label-sm">
          <div className="flex items-center gap-3">
            <span>BQMS Kiosk Terminal #02</span>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-deep-burgundy hover:underline no-print"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Staff Portal</span>
            </Link>
          </div>
          <span className="font-mono text-mono-sm tabular-nums">{clockLabel}</span>
        </div>
      </footer>
    </div>
  );
}
