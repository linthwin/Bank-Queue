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

  const liveWaitingCount = state.waitingQueue.length;
  const totalWaiting = 20 + liveWaitingCount;
  const totalCompleted = 312 + Math.max(0, state.history.length - 6);
  const totalTickets = totalCompleted + totalWaiting + 12;

  const handleExportCsv = () => {
    const headers = ['Service Category', 'Waiting', 'Serving', 'Completed', 'Avg Wait', 'SLA Status'];
    const rows = state.services.map((s) => [
      `"${s.name}"`,
      s.waitingBase,
      s.servingBase,
      s.completedBase,
      s.avgWait,
      s.slaStatus,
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
                07 / 08
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Counter 06 on break
              </p>
            </article>
          </section>

          {/* Service-Level Performance Table */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Service-Level Queue Summary
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Live Synced Updates
              </span>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Service Category
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Waiting
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Serving
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Completed
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Avg Wait
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      SLA Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {state.services.slice(0, 4).map((svc) => (
                    <tr
                      key={svc.id}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="px-gutter-lg py-4 font-title text-title-md text-light-on-surface">
                        {svc.name}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {String(svc.waitingBase).padStart(2, '0')}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {String(svc.servingBase).padStart(2, '0')}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {svc.completedBase}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {svc.avgWait}
                      </td>
                      <td className="px-gutter-lg py-4">
                        <span
                          className={
                            svc.slaStatus === 'Optimal'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                              : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                          }
                        >
                          {svc.slaStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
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
