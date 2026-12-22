'use client';

import React, { useMemo, useState } from 'react';
import { BadgeCheck, CheckCircle2, Timer } from 'lucide-react';
import { TellerSidebar } from '@/components/TellerSidebar';
import { useBQMS } from '@/lib/bqms-store';

export default function ServiceHistoryPage() {
  const { state } = useBQMS();
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<string>('all');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.history.filter((row) => {
      const matchesSearch =
        !q ||
        row.ticket.toLowerCase().includes(q) ||
        row.service.toLowerCase().includes(q);
      const matchesOutcome =
        outcomeFilter === 'all' || row.outcome === outcomeFilter;
      return matchesSearch && matchesOutcome;
    });
  }, [state.history, search, outcomeFilter]);

  const completedCount = state.history.filter((h) => h.outcome === 'Completed').length;
  const skippedCount = state.history.filter((h) => h.outcome === 'No-Show').length;
  const transferredCount = state.history.filter((h) => h.outcome === 'Transferred').length;
  const totalServed = 32 + state.history.length;
  const slaCompliance =
    state.history.length > 0
      ? (((30 + completedCount + transferredCount) / Math.max(1, 32 + state.history.length)) * 100).toFixed(1)
      : '94.7';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <TellerSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Service History
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Completed, transferred, and skipped tickets · Counter 03 · Dec 21, 2026
            </p>
          </div>
          <div className="flex items-center gap-gutter-md">
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm"
            >
              Counter 03 Open
            </span>
          </div>
        </header>

        {/* History Content */}
        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          {/* KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xl items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Tickets Served Today
                </h2>
                <CheckCircle2 className="w-5 h-5 text-light-success" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {totalServed}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {31 + completedCount} completed · {1 + skippedCount} skipped ·{' '}
                  {transferredCount} transferred
                </p>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Avg Service Duration
                </h2>
                <Timer className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  05m 12s
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  48s faster than 06m 00s SLA
                </p>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  SLA Compliance
                </h2>
                <BadgeCheck className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {slaCompliance}%
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {totalServed - skippedCount} of {totalServed} within target window
                </p>
              </div>
            </article>
          </section>

          {/* Filter & Search Bar */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Transaction Log
              </h2>

              <div className="flex flex-wrap items-center gap-gutter-sm">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ticket (e.g. A-041)"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
                />
                <select
                  value={outcomeFilter}
                  onChange={(e) => setOutcomeFilter(e.target.value)}
                  aria-label="Filter by outcome"
                  className="px-gutter-md py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
                >
                  <option value="all">All Outcomes</option>
                  <option value="Completed">Completed</option>
                  <option value="Transferred">Transferred</option>
                  <option value="No-Show">No-Show</option>
                </select>
              </div>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Ticket
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Service Category
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Called At
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Wait Time
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Service Duration
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Outcome
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-gutter-lg py-8 text-center font-body text-body-md text-light-on-surface-variant"
                      >
                        No matching service records found.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-light-surface-container-low transition-colors"
                      >
                        <td
                          className={`px-gutter-lg py-4 font-mono text-mono-md tabular-nums ${
                            row.outcome === 'Completed'
                              ? 'text-deep-burgundy'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {row.ticket}
                        </td>
                        <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface">
                          {row.service}
                        </td>
                        <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {row.calledAt}
                        </td>
                        <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          {row.waitTime}
                        </td>
                        <td
                          className={`px-gutter-lg py-4 font-mono text-mono-sm tabular-nums ${
                            row.serviceDuration === '—'
                              ? 'text-light-on-surface-variant'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {row.serviceDuration}
                        </td>
                        <td className="px-gutter-lg py-4">
                          <span
                            className={
                              row.outcome === 'Completed'
                                ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                                : row.outcome === 'Transferred'
                                ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm'
                                : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm'
                            }
                          >
                            {row.outcome}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
