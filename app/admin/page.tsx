'use client';

import React, { useState } from 'react';
import {
  Clock,
  Download,
  Gauge,
  Monitor,
  Ticket,
} from 'lucide-react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useBQMS } from '@/lib/bqms-store';

export default function AdminMonitoringPage() {
  const { state } = useBQMS();
  const [branchFilter, setBranchFilter] = useState('Yangon Main Branch');

  const orderedServices = [
    ...state.services.filter((s) => !s.isPriority),
    ...state.services.filter((s) => s.isPriority),
  ];

  const summaryRows = orderedServices.map((svc) => {
    const liveWaiting = state.waitingQueue.filter((t) => t.prefix === svc.prefix).length;
    const liveServingCounters = state.counterStates.filter(
      (c) =>
        (c.status === 'serving' || c.status === 'calling') &&
        c.ticket.startsWith(`${svc.prefix}-`)
    ).length;
    const liveCompleted = state.history.filter(
      (h) => h.outcome === 'Completed' && h.ticket.startsWith(`${svc.prefix}-`)
    ).length;
    const waiting = liveWaiting;
    const serving = liveServingCounters;
    const completed = svc.completedBase + liveCompleted;
    const slaStatus: 'Optimal' | 'High Load' | 'Breached' =
      waiting >= 8 ? 'Breached' : waiting >= 4 ? 'High Load' : svc.slaStatus;

    return {
      svc,
      waiting,
      serving,
      completed,
      slaStatus,
    };
  });

  const totalWaiting = summaryRows.reduce((acc, r) => acc + r.waiting, 0);
  const totalServing = summaryRows.reduce((acc, r) => acc + r.serving, 0);
  const totalCompleted = summaryRows.reduce((acc, r) => acc + r.completed, 0);
  const totalTickets = totalCompleted + totalWaiting + totalServing;
  const activeCountersCount = state.counterStates.filter(
    (c) => c.status !== 'break'
  ).length;
  const totalCountersCount = state.counterStates.length || 6;

  const handleExportCsv = () => {
    const headers = [
      'Prefix',
      'Service Category',
      'Waiting',
      'Serving',
      'Completed',
      'Avg Wait',
      'Target SLA',
      'SLA Status',
    ];
    const rows = summaryRows.map(({ svc, waiting, serving, completed, slaStatus }) => [
      svc.prefix,
      `"${svc.name.replace(/"/g, '""')}"`,
      waiting,
      serving,
      completed,
      svc.avgWait,
      svc.slaTarget,
      slaStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `umbra-bqms-report-${branchFilter.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Branch Queue Monitoring &amp; Analytics
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Real-time service performance · Dec 22, 2026
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <select
              aria-label="Filter by branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-lg text-light-on-surface focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
            >
              {state.branches.map((b) => (
                <option key={b.code} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
            >
              <Download className="w-5 h-5" aria-hidden="true" />
              <span>Export CSV Report</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          {/* 4 KPI Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-xl items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Total Tickets
                </h2>
                <Ticket className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                {totalTickets}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {totalCompleted} completed · {totalWaiting} waiting
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Avg Wait Time
                </h2>
                <Clock className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                04m 18s
              </p>
              <p className="font-body text-body-md text-light-success">
                12% faster than yesterday
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Service Time
                </h2>
                <Gauge className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                06m 42s
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Target SLA: 08m 00s
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Active Counters
                </h2>
                <Monitor className="w-5 h-5 text-light-success" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                {String(activeCountersCount).padStart(2, '0')} / {String(totalCountersCount).padStart(2, '0')}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {totalServing} actively serving / calling
              </p>
            </article>
          </section>

          {/* Service-Level Performance Table */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Service-Level Queue Summary
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {summaryRows.length} services · Live Synced Updates
              </span>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Prefix
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant whitespace-nowrap"
                    >
                      Service Category
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-right whitespace-nowrap"
                    >
                      Waiting
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-right whitespace-nowrap"
                    >
                      Serving
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-right whitespace-nowrap"
                    >
                      Completed
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-right whitespace-nowrap"
                    >
                      Avg Wait
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-right whitespace-nowrap"
                    >
                      Target SLA
                    </th>
                    <th
                      scope="col"
                      className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant text-center whitespace-nowrap"
                    >
                      SLA Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {summaryRows.map(({ svc, waiting, serving, completed, slaStatus }) => (
                    <tr
                      key={svc.id}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="px-gutter-lg py-4 whitespace-nowrap">
                        <span
                          className={
                            svc.isPriority
                              ? 'inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded bg-amber-accent text-on-amber-accent font-mono text-mono-sm font-bold'
                              : 'inline-flex items-center justify-center min-w-[32px] px-2 py-0.5 rounded bg-light-secondary-container text-deep-burgundy font-mono text-mono-sm font-bold'
                          }
                        >
                          {svc.prefix}
                        </span>
                      </td>
                      <td className="px-gutter-lg py-4">
                        <div className="font-title text-title-md text-light-on-surface">
                          {svc.name}
                        </div>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          Counters {svc.assignedCounters}
                        </div>
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums text-right whitespace-nowrap">
                        {String(waiting).padStart(2, '0')}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums text-right whitespace-nowrap">
                        {String(serving).padStart(2, '0')}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums text-right whitespace-nowrap">
                        {completed}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums text-right whitespace-nowrap">
                        {svc.avgWait}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums text-right whitespace-nowrap">
                        {svc.slaTarget}
                      </td>
                      <td className="px-gutter-lg py-4 text-center whitespace-nowrap">
                        <span
                          className={
                            slaStatus === 'Optimal'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                              : slaStatus === 'Breached'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm'
                              : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                          }
                        >
                          {slaStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-light-outline-variant bg-light-surface-container-low font-semibold">
                    <td
                      colSpan={2}
                      className="px-gutter-lg py-3 font-label text-label-lg text-light-on-surface"
                    >
                      Total Across All Services
                    </td>
                    <td className="px-gutter-lg py-3 font-mono text-mono-md text-deep-burgundy tabular-nums text-right whitespace-nowrap">
                      {String(totalWaiting).padStart(2, '0')}
                    </td>
                    <td className="px-gutter-lg py-3 font-mono text-mono-md text-deep-burgundy tabular-nums text-right whitespace-nowrap">
                      {String(totalServing).padStart(2, '0')}
                    </td>
                    <td className="px-gutter-lg py-3 font-mono text-mono-md text-deep-burgundy tabular-nums text-right whitespace-nowrap">
                      {totalCompleted}
                    </td>
                    <td colSpan={3} className="px-gutter-lg py-3" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          {/* Audit Log Strip */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Recent Audit Activity
            </h2>
            <div className="divide-y divide-light-outline-variant">
              {state.auditLogs.slice(0, 4).map((entry) => (
                <div
                  key={entry.id}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-gutter-sm"
                >
                  <p className="font-body text-body-md text-light-on-surface">
                    {entry.highlight && entry.action.includes(entry.highlight) ? (
                      <>
                        {entry.action.split(entry.highlight)[0]}
                        <span className="font-semibold">{entry.highlight}</span>
                        {entry.action.split(entry.highlight)[1]}
                      </>
                    ) : (
                      entry.action
                    )}
                  </p>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    {entry.time} · {entry.actor}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
