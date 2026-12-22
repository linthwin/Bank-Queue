'use client';

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Megaphone,
  Timer,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { TellerSidebar } from '@/components/TellerSidebar';
import { useBQMS } from '@/lib/bqms-store';

function formatTimer(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function TellerOperationsPage() {
  const {
    state,
    callNextCustomer,
    markInService,
    completeActiveService,
    skipActiveTicket,
    transferActiveTicket,
  } = useBQMS();

  const [sessionSeconds, setSessionSeconds] = useState(204); // 03:24 initial matching Stitch
  const [transferOpen, setTransferOpen] = useState(false);
  const [targetService, setTargetService] = useState('Account Opening & KYC');
  const [targetCounter, setTargetCounter] = useState('02');
  const [toast, setToast] = useState<string | null>(null);

  const counterId = state.session.counter && state.session.counter !== 'All' ? state.session.counter : '03';
  const activeTicket = state.activeTicket;
  const activeTicketNumber = activeTicket?.number ?? '';

  useEffect(() => {
    if (!activeTicketNumber) return;
    const id = setInterval(() => {
      setSessionSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [activeTicketNumber]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleCallNext = () => {
    const called = callNextCustomer(counterId);
    if (called) {
      setSessionSeconds(0);
      showToast(`Calling ${called.number} to Counter ${counterId}`);
    } else {
      showToast('No customers currently waiting in queue.');
    }
  };

  const handleInService = () => {
    if (!activeTicket) return;
    markInService(counterId);
    showToast(`${activeTicket.number} marked In-Service at Counter ${counterId}`);
  };

  const handleComplete = () => {
    if (!activeTicket) return;
    const num = activeTicket.number;
    completeActiveService(sessionSeconds);
    setSessionSeconds(0);
    showToast(`Completed service for ${num}`);
  };

  const handleSkip = () => {
    if (!activeTicket) return;
    const num = activeTicket.number;
    skipActiveTicket();
    setSessionSeconds(0);
    showToast(`Marked ${num} as No-Show`);
  };

  const handleConfirmTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    const num = activeTicket.number;
    transferActiveTicket(targetService, targetCounter);
    setTransferOpen(false);
    setSessionSeconds(0);
    showToast(`Transferred ${num} to Counter ${targetCounter}`);
  };

  const completedCount = 32 + state.history.filter((h) => h.outcome === 'Completed').length;
  const skippedCount = state.history.filter((h) => h.outcome === 'No-Show').length + 1;
  const transferredCount = state.history.filter((h) => h.outcome === 'Transferred').length;
  const nextInQueue = state.waitingQueue[0];

  const badgeClasses =
    activeTicket?.status === 'Calling'
      ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
      : activeTicket
      ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
      : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <TellerSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Teller Operations Dashboard
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Assigned Queue: Cash Deposit &amp; Withdrawal (Prefix A)
            </p>
          </div>
          <div className="flex items-center gap-gutter-md">
            {toast && (
              <span
                role="status"
                className="px-3 py-1 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm"
              >
                {toast}
              </span>
            )}
            <span
              role="status"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm"
            >
              Counter {counterId} Open
            </span>
          </div>
        </header>

        {/* Dashboard Grid */}
        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          {/* KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xl items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Waiting in Queue
                </h2>
                <Users className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {String(state.waitingQueue.length).padStart(2, '0')}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {nextInQueue
                    ? `Next: ${nextInQueue.number} (Wait ${nextInQueue.waitTime})`
                    : 'Queue is clear'}
                </p>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Served Today
                </h2>
                <CheckCircle2 className="w-5 h-5 text-light-success" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  {completedCount}
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {skippedCount} skipped · {transferredCount} transferred
                </p>
              </div>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Avg Service Time
                </h2>
                <Timer className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <div>
                <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                  05m 12s
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Within 6m target SLA
                </p>
              </div>
            </article>
          </section>

          {/* Active Ticket Control Panel + Waiting Queue */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
            {/* Active Ticket Card (6 cols) */}
            <section className="xl:col-span-6">
              <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-lg">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div>
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      Current Ticket
                    </p>
                    <h2 className="font-headline text-headline-sm text-light-on-surface">
                      {activeTicket ? activeTicket.service : 'Counter Ready'}
                    </h2>
                  </div>
                  <span role="status" className={badgeClasses}>
                    {activeTicket ? activeTicket.status : 'Idle'}
                  </span>
                </header>

                <div className="bg-light-surface-container-low rounded-md p-gutter-lg border border-light-outline-variant flex items-center justify-between gap-gutter-md">
                  <div>
                    <p className="font-mono text-display-xl text-deep-burgundy tabular-nums leading-none">
                      {activeTicket ? activeTicket.number : '---'}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-2">
                      {activeTicket
                        ? `Issued ${activeTicket.issuedAt} · Called ${
                            activeTicket.calledAt || activeTicket.issuedAt
                          }`
                        : 'Click Call Next Customer to summon the next waiting ticket'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-label text-label-sm text-light-on-surface-variant">
                      Session Timer
                    </p>
                    <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                      {activeTicket ? formatTimer(sessionSeconds) : '00:00'}
                    </p>
                  </div>
                </div>

                {/* Primary & Secondary Teller Controls */}
                <div className="grid grid-cols-2 gap-gutter-md">
                  <button
                    type="button"
                    onClick={handleCallNext}
                    className="col-span-2 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
                  >
                    <Megaphone className="w-5 h-5" aria-hidden="true" />
                    <span>Call Next Customer</span>
                  </button>

                  <button
                    type="button"
                    disabled={!activeTicket}
                    onClick={handleInService}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-amber-accent text-on-amber-accent font-label text-label-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    <UserCheck className="w-5 h-5" aria-hidden="true" />
                    <span>In-Service</span>
                  </button>

                  <button
                    type="button"
                    disabled={!activeTicket}
                    onClick={handleComplete}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-3 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors disabled:opacity-50"
                  >
                    <span>Complete Service</span>
                  </button>
                </div>

                <footer className="flex items-center justify-between gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                  <button
                    type="button"
                    disabled={!activeTicket}
                    onClick={() => setTransferOpen(true)}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors disabled:opacity-50"
                  >
                    <span>Transfer Queue</span>
                  </button>

                  <button
                    type="button"
                    disabled={!activeTicket}
                    onClick={handleSkip}
                    className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-error-container text-light-on-error-container font-label text-label-lg hover:bg-light-error hover:text-light-on-error transition-colors disabled:opacity-50"
                  >
                    <span>Skip / No-Show</span>
                  </button>
                </footer>
              </article>
            </section>

            {/* Waiting Queue Table (6 cols) */}
            <section className="xl:col-span-6 flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Waiting Queue
                </h2>
                <span
                  role="status"
                  className="inline-flex items-center justify-center min-w-[24px] h-6 px-2.5 rounded-full bg-deep-burgundy text-on-deep-burgundy font-mono text-mono-sm tabular-nums"
                >
                  {state.waitingQueue.length}
                </span>
              </div>

              <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                      <th
                        scope="col"
                        className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant"
                      >
                        Ticket
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant"
                      >
                        Service
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant"
                      >
                        Wait Time
                      </th>
                      <th
                        scope="col"
                        className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant"
                      >
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant">
                    {state.waitingQueue.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-gutter-lg py-8 text-center font-body text-body-md text-light-on-surface-variant"
                        >
                          No tickets waiting. Issue tickets from the Customer Kiosk.
                        </td>
                      </tr>
                    ) : (
                      state.waitingQueue.map((ticket, idx) => (
                        <tr
                          key={ticket.id}
                          className="hover:bg-light-surface-container-low transition-colors"
                        >
                          <td
                            className={`px-gutter-lg py-4 font-mono text-mono-md tabular-nums ${
                              idx === 0 ? 'text-deep-burgundy' : 'text-light-on-surface'
                            }`}
                          >
                            {ticket.number}
                          </td>
                          <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface">
                            {ticket.service}
                          </td>
                          <td className="px-gutter-lg py-4 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {ticket.waitTime}
                          </td>
                          <td className="px-gutter-lg py-4">
                            <span
                              className={
                                ticket.status === 'Next'
                                  ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                                  : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm'
                              }
                            >
                              {ticket.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </main>
      </div>

      {/* Transfer Queue Modal */}
      {transferOpen && activeTicket && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-modal-title"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2
                id="transfer-modal-title"
                className="font-headline text-headline-sm text-light-on-surface"
              >
                Transfer Ticket {activeTicket.number}
              </h2>
              <button
                type="button"
                onClick={() => setTransferOpen(false)}
                className="p-1 rounded text-light-on-surface-variant hover:text-light-on-surface"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmTransfer} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm text-light-on-surface">
                  Target Service
                </label>
                <select
                  value={targetService}
                  onChange={(e) => setTargetService(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md"
                >
                  {state.services.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name} (Prefix {s.prefix})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm text-light-on-surface">
                  Target Counter
                </label>
                <select
                  value={targetCounter}
                  onChange={(e) => setTargetCounter(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md"
                >
                  {['01', '02', '04', '05', '06', '07', '08'].map((num) => (
                    <option key={num} value={num}>
                      Counter {num}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-end gap-gutter-sm pt-2">
                <button
                  type="button"
                  onClick={() => setTransferOpen(false)}
                  className="px-gutter-md py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-2 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
