'use client';

import React from 'react';
import { BarChart3, Download, TrendingUp } from 'lucide-react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { HOURLY_THROUGHPUT_DATA } from '@/lib/bqms-data';
import { useBQMS } from '@/lib/bqms-store';

export default function AdminReportsPage() {
  const { state } = useBQMS();
  const maxTickets = Math.max(...HOURLY_THROUGHPUT_DATA.map((d) => d.tickets));

  const handleExport = () => {
    const headers = ['Hour', 'Tickets Issued', 'Avg Wait (min)'];
    const rows = HOURLY_THROUGHPUT_DATA.map((d) => [d.hour, d.tickets, d.avgWaitMin]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'umbra-bqms-hourly-throughput.csv';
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
              Reports &amp; Analytics
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Hourly ticket throughput &amp; branch SLA metrics · Dec 22, 2026
            </p>
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
          >
            <Download className="w-5 h-5" />
            <span>Export CSV</span>
          </button>
        </header>

        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-deep-burgundy" />
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Hourly Ticket Throughput
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-success">
                <TrendingUp className="w-4 h-4" />
                Peak: 11:00 AM (78 tickets)
              </span>
            </div>

            <div className="grid grid-cols-6 gap-4 items-end h-56 pt-4 border-b border-light-outline-variant">
              {HOURLY_THROUGHPUT_DATA.map((d) => {
                const heightPct = Math.round((d.tickets / maxTickets) * 100);
                return (
                  <div
                    key={d.hour}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="font-mono text-mono-sm text-deep-burgundy tabular-nums">
                      {d.tickets}
                    </span>
                    <div
                      className="w-full max-w-[64px] rounded-t-md bg-deep-burgundy transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="grid grid-cols-6 gap-4 text-center">
              {HOURLY_THROUGHPUT_DATA.map((d) => (
                <div key={d.hour} className="flex flex-col gap-0.5">
                  <span className="font-mono text-mono-sm text-light-on-surface">
                    {d.hour}
                  </span>
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    {d.avgWaitMin}m avg
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {state.branches.map((branch) => (
              <article
                key={branch.code}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-title text-title-md text-light-on-surface">
                    {branch.name}
                  </h3>
                  <span className="font-mono text-mono-sm text-deep-burgundy">
                    {branch.code}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Lead: {branch.leadSupervisor}
                </p>
                <p className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {branch.activeCounters} / {branch.totalCounters} counters active
                </p>
              </article>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
