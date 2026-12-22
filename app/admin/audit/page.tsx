'use client';

import React, { useMemo, useState } from 'react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useBQMS } from '@/lib/bqms-store';

export default function AdminAuditLogsPage() {
  const { state } = useBQMS();
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.auditLogs.filter(
      (entry) =>
        !q ||
        entry.action.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.branchCode.toLowerCase().includes(q)
    );
  }, [state.auditLogs, search]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Audit Logs
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Immutable RBAC &amp; queue configuration trail
            </p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search activity or staff..."
            className="px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
          />
        </header>

        <main className="flex-1 p-gutter-xl">
          <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                  <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                    Time
                  </th>
                  <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                    Branch
                  </th>
                  <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                    Actor
                  </th>
                  <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {filteredLogs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-light-surface-container-low transition-colors"
                  >
                    <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                      {entry.time}
                    </td>
                    <td className="px-gutter-lg py-4 font-mono text-mono-sm text-deep-burgundy whitespace-nowrap">
                      {entry.branchCode}
                    </td>
                    <td className="px-gutter-lg py-4 font-title text-title-md text-light-on-surface whitespace-nowrap">
                      {entry.actor}
                    </td>
                    <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface">
                      {entry.action}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  );
}
