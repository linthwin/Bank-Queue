'use client';

import React, { useState } from 'react';
import {
  LayoutGrid,
  Monitor,
  Plus,
  Timer,
  X,
} from 'lucide-react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useBQMS } from '@/lib/bqms-store';

export default function ServicesCountersPage() {
  const { state, addServiceCategory } = useBQMS();
  const [branchFilter, setBranchFilter] = useState('Yangon Main Branch');
  const [modalOpen, setModalOpen] = useState(false);

  const [prefix, setPrefix] = useState('E');
  const [name, setName] = useState('');
  const [kioskTitleMm, setKioskTitleMm] = useState('');
  const [slaTarget, setSlaTarget] = useState('07m 00s');
  const [assignedCounters, setAssignedCounters] = useState('07');
  const [showOnKiosk, setShowOnKiosk] = useState(true);

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !prefix.trim()) return;
    addServiceCategory({
      prefix: prefix.trim().toUpperCase().slice(0, 2),
      name: name.trim(),
      kioskTitleEn: name.trim(),
      kioskTitleMm: kioskTitleMm.trim() || name.trim(),
      kioskDescEn: 'Branch counter service',
      kioskDescMm: 'ဘဏ်ကောင်တာ ဝန်ဆောင်မှု',
      kioskWait: '7 min',
      kioskIcon: 'landmark',
      slaTarget: slaTarget.trim() || '08m 00s',
      assignedCounters: assignedCounters.trim() || '07',
      kioskStatus: showOnKiosk ? 'Visible' : 'Hidden',
      showOnKiosk,
      isPriority: false,
    });
    setName('');
    setKioskTitleMm('');
    setModalOpen(false);
  };

  const routingCards = [
    {
      title: 'Counter 01 – 04',
      status: 'Open',
      tone: 'success',
      desc: 'Prefix A · Cash Deposit & Withdrawal',
    },
    {
      title: 'Counter 05',
      status: 'Priority',
      tone: 'warning',
      desc: 'Prefix P & B · Ma Hnin Wai',
    },
    {
      title: 'Counter 06',
      status: 'On Break',
      tone: 'warning',
      desc: 'Prefix B · Ko Min Thu',
    },
    {
      title: 'Counter 07–08',
      status: 'Open',
      tone: 'success',
      desc: 'Prefix C & D · FX & Loans',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Services &amp; Counter Configuration
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Queue prefixes, SLA targets &amp; counter routing · Dec 22, 2026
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
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
            >
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Add Service Category</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          {/* 3 KPI Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xl items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Service Categories
                </h2>
                <LayoutGrid className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                {String(state.services.length).padStart(2, '0')}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {state.services.filter((s) => !s.isPriority).length} standard ·{' '}
                {state.services.filter((s) => s.isPriority).length} priority fast-track
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Configured Counters
                </h2>
                <Monitor className="w-5 h-5 text-light-success" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                07 / 08
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Counter 06 paused on break
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Default Wait SLA
                </h2>
                <Timer className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                08m 00s
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Priority SLA threshold: 03m 00s
              </p>
            </article>
          </section>

          {/* Service Categories Table */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Service Categories &amp; SLA Targets
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Synced with Customer Kiosk
              </span>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Prefix
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Service Category
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Target Wait SLA
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Assigned Counters
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Kiosk Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {state.services.map((svc) => (
                    <tr
                      key={svc.id}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-deep-burgundy tabular-nums">
                        {svc.prefix}
                      </td>
                      <td className="px-gutter-lg py-4 font-title text-title-md text-light-on-surface">
                        {svc.name}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {svc.slaTarget}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {svc.assignedCounters}
                      </td>
                      <td className="px-gutter-lg py-4">
                        <span
                          className={
                            svc.kioskStatus === 'Priority'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                              : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                          }
                        >
                          {svc.kioskStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Counter Routing Matrix */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Counter Routing Matrix
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
              {routingCards.map((card) => (
                <article
                  key={card.title}
                  className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-title text-title-md text-light-on-surface">
                      {card.title}
                    </p>
                    <span
                      className={
                        card.tone === 'success'
                          ? 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                          : 'inline-flex items-center px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                      }
                    >
                      {card.status}
                    </span>
                  </div>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {card.desc}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      {/* Add Service Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Add Service Category
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-light-on-surface-variant hover:text-light-on-surface"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddService} className="flex flex-col gap-gutter-md">
              <div className="grid grid-cols-3 gap-gutter-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Prefix
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={2}
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value.toUpperCase())}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono"
                  />
                </div>
                <div className="col-span-2 flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Service Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Corporate Banking"
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm text-light-on-surface">
                  Myanmar Label (Optional)
                </label>
                <input
                  type="text"
                  value={kioskTitleMm}
                  onChange={(e) => setKioskTitleMm(e.target.value)}
                  placeholder="ကော်ပိုရိတ် ဘဏ်ဝန်ဆောင်မှု"
                  className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface lang-mm"
                />
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Target Wait SLA
                  </label>
                  <input
                    type="text"
                    value={slaTarget}
                    onChange={(e) => setSlaTarget(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Assigned Counters
                  </label>
                  <input
                    type="text"
                    value={assignedCounters}
                    onChange={(e) => setAssignedCounters(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 font-body text-body-md text-light-on-surface">
                <input
                  type="checkbox"
                  checked={showOnKiosk}
                  onChange={(e) => setShowOnKiosk(e.target.checked)}
                  className="rounded border-light-outline-variant text-deep-burgundy"
                />
                <span>Show on Customer Kiosk immediately</span>
              </label>
              <div className="flex justify-end gap-gutter-sm pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-2 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg"
                >
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
