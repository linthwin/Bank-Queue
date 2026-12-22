'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Volume2 } from 'lucide-react';
import { UmbraLogo } from '@/components/UmbraLogo';
import { useBQMS } from '@/lib/bqms-store';

function FlapTiles({
  text,
  isGold,
  compact,
  animate,
  eventId,
}: {
  text: string;
  isGold: boolean;
  compact: boolean;
  animate: boolean;
  eventId: number;
}) {
  return (
    <>
      {text.split('').map((ch, idx) => (
        <span
          key={`${eventId}-${idx}-${ch}`}
          className={[
            'flap-tile',
            isGold ? 'flap-tile-gold' : '',
            compact ? 'flap-tile-compact' : '',
            animate ? 'flap-animate' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={animate ? { animationDelay: `${idx * 45}ms` } : undefined}
        >
          {ch}
        </span>
      ))}
    </>
  );
}

export default function RealTimeQueueDisplayPage() {
  const { state, clearNewFlags } = useBQMS();
  const [clockTime, setClockTime] = useState('01:54 PM');
  const [clockDate, setClockDate] = useState('Tue, Dec 22, 2026');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockTime(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        })
      );
      setClockDate(
        now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      );
    };
    updateClock();
    const id = setInterval(updateClock, 30000);
    return () => clearInterval(id);
  }, []);

  // Reset animation flags after flip completes
  useEffect(() => {
    if (!state.callingQueue.some((q) => q.isNew)) return;
    const t = setTimeout(() => {
      clearNewFlags();
    }, 900);
    return () => clearTimeout(t);
  }, [state.callingQueue, clearNewFlags]);

  const compact = state.callingQueue.length > 1;
  const visibleCounters = state.counterStates.slice(0, 6);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-light-surface">
      {/* Lobby Display Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-md">
        <div className="w-full flex items-center justify-between gap-gutter-lg">
          <div className="flex items-center gap-gutter-md">
            <Link href="/" className="shrink-0">
              <UmbraLogo variant="horizontal" className="h-16 w-auto object-contain" />
            </Link>
          </div>

          <div className="flex items-center gap-gutter-lg">
            <div className="flex flex-col items-end text-right">
              <p className="font-mono text-headline-md font-bold text-deep-burgundy tabular-nums leading-tight">
                {clockTime}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {clockDate}
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Split-Flap Matrix Calling Area (Max 4 Active Calling Blocks) */}
      <main className="flex-1 flex flex-col justify-center px-gutter-xl py-gutter-lg">
        <div
          className="w-full max-w-6xl mx-auto flex flex-col gap-gutter-md"
          aria-live="polite"
        >
          {state.callingQueue.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-gutter-xl py-gutter-xl text-center flex flex-col items-center gap-3">
              <Volume2 className="w-8 h-8 text-light-on-surface-variant" />
              <p className="font-headline text-headline-md text-light-on-surface-variant">
                All called customers are currently in service
              </p>
            </div>
          ) : (
            state.callingQueue.map((item) => (
              <article
                key={`${item.counter}-${item.ticket}-${item.eventId}`}
                className={`bg-light-surface-container-lowest border-2 border-amber-accent rounded-lg ${
                  compact
                    ? 'px-gutter-lg py-gutter-md'
                    : 'px-gutter-xl py-gutter-xl'
                } shadow-[0_8px_24px_-4px_rgba(0,98,204,0.10)] flex flex-wrap items-center justify-between gap-gutter-lg ${
                  item.isNew ? 'push-up-enter' : ''
                }`}
              >
                <div className="flex flex-col items-start gap-1.5 min-w-[140px]">
                  <span className="inline-flex items-center px-4 py-1 rounded-full bg-deep-burgundy text-on-deep-burgundy font-label text-label-sm uppercase tracking-wider">
                    CALLING
                  </span>
                  <p className="font-body text-body-md text-light-on-surface font-medium">
                    {item.service}
                  </p>
                </div>

                <div
                  className="flex items-center gap-gutter-sm"
                  aria-label={`Ticket ${item.ticket}`}
                >
                  <FlapTiles
                    text={item.ticket}
                    isGold={false}
                    compact={compact}
                    animate={item.isNew}
                    eventId={item.eventId}
                  />
                </div>

                <div className="flex items-center gap-gutter-md">
                  <ArrowRight
                    className="w-7 h-7 text-amber-accent shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-sm uppercase tracking-widest text-light-on-surface">
                    COUNTER
                  </span>
                  <div
                    className="flex items-center gap-gutter-xs"
                    aria-label={`Counter ${item.counter}`}
                  >
                    <FlapTiles
                      text={item.counter}
                      isGold
                      compact={compact}
                      animate={item.isNew}
                      eventId={item.eventId}
                    />
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </main>

      {/* Bottom Strip: Serving Now at Counters */}
      <footer className="bg-light-surface-container-lowest border-t-2 border-deep-burgundy px-gutter-xl py-gutter-lg">
        <div className="w-full flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="inline-flex items-center gap-gutter-sm">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-light-success"
                aria-hidden="true"
              />
              <span className="font-label text-label-sm uppercase tracking-widest text-light-on-surface">
                SERVING NOW · AT COUNTERS
              </span>
            </div>
            <span className="font-label text-label-sm uppercase tracking-widest text-light-on-surface-variant">
              {state.callingQueue.length}{' '}
              {state.callingQueue.length === 1 ? 'CALL' : 'CALLS'} ACTIVE · MAX 4
              DISPLAYED ABOVE
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-md">
            {visibleCounters.map((c) => {
              if (c.status === 'calling') {
                return (
                  <div
                    key={c.counter}
                    className="bg-light-surface-container-lowest border-2 border-amber-accent rounded-md px-gutter-md py-3 flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-[#856404] uppercase tracking-wider truncate">
                        COUNTER {c.counter}
                      </p>
                      <p className="font-body text-body-sm text-[#856404] font-medium truncate">
                        Calling...
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm font-bold text-deep-burgundy tabular-nums shrink-0">
                      {c.ticket}
                    </span>
                  </div>
                );
              }
              if (c.status === 'serving') {
                const isPriority = c.counter === '05';
                return (
                  <div
                    key={c.counter}
                    className={`bg-light-surface-container-lowest border ${
                      isPriority ? 'border-amber-accent' : 'border-light-outline-variant'
                    } rounded-md px-gutter-md py-3 flex items-center justify-between gap-gutter-sm`}
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-sm text-light-on-surface uppercase tracking-wider truncate">
                        COUNTER {c.counter}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {c.label}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm font-bold text-deep-burgundy tabular-nums shrink-0">
                      {c.ticket}
                    </span>
                  </div>
                );
              }
              return (
                <div
                  key={c.counter}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-gutter-md py-3 flex items-center justify-between gap-gutter-sm"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-sm text-light-on-surface uppercase tracking-wider truncate">
                      COUNTER {c.counter}
                    </p>
                    <p className="font-body text-body-sm text-light-success font-medium truncate">
                      Open
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-light-success-container text-light-on-success-container font-label text-label-sm font-bold shrink-0">
                    READY
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </footer>
    </div>
  );
}
