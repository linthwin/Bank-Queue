'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import {
  Headphones,
  LogIn,
  MonitorPlay,
  ShieldCheck,
  TabletSmartphone,
  UserCog,
} from 'lucide-react';
import { UmbraLogo } from '@/components/UmbraLogo';
import { useBQMS } from '@/lib/bqms-store';
import type { StaffRole } from '@/lib/types';

export default function StaffLoginPage() {
  const router = useRouter();
  const { setSession, signInWithGoogleStaff } = useBQMS();

  const [role, setRole] = useState<StaffRole>('teller');
  const [email, setEmail] = useState('ayemyat.counter03@umbrabank.mm');
  const [branchCode, setBranchCode] = useState('YGN-01');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const branchMap: Record<string, string> = {
    'YGN-01': 'Yangon Main Branch',
    'MDY-01': 'Mandalay Central Branch',
    'NPT-01': 'Naypyidaw Branch',
  };

  const handleSelectRole = (nextRole: StaffRole) => {
    setRole(nextRole);
    setAuthError(null);
    if (nextRole === 'teller') {
      setEmail('ayemyat.counter03@umbrabank.mm');
    } else {
      setEmail('kyawzin.supervisor@umbrabank.mm');
    }
  };

  const scopeValue =
    role === 'teller' ? 'Counter 03 (Prefix A)' : 'Branch Supervisor · Full RBAC';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const branchName = branchMap[branchCode] || 'Yangon Main Branch';
    setSession({
      role,
      name: role === 'teller' ? 'Daw Aye Myat' : 'U Kyaw Zin',
      email,
      branchCode,
      branchName,
      scope: scopeValue,
      counter: role === 'teller' ? '03' : 'All',
    });
    router.push(role === 'teller' ? '/teller' : '/admin');
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const branchName = branchMap[branchCode] || 'Yangon Main Branch';
      await signInWithGoogleStaff(role, branchCode, branchName);
      router.push(role === 'teller' ? '/teller' : '/admin');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in could not be completed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2">
      {/* Left Side: Brand & Logo Panel */}
      <aside className="bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-xl flex flex-col justify-between items-center text-center gap-gutter-xl">
        <div className="w-full flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            BQMS · Staff Portal
          </span>
          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-gutter-sm px-3 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant">
              <span
                className="inline-block w-2 h-2 rounded-full bg-light-success"
                aria-hidden="true"
              />
              {branchMap[branchCode] || 'Yangon Main Branch'}
            </span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col items-center gap-gutter-lg max-w-md my-auto py-gutter-lg"
        >
          <UmbraLogo
            variant="stacked"
            className="w-56 sm:w-64 lg:w-72 h-auto object-contain"
          />
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-md text-deep-burgundy">
              Branch Queue Management
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Role-based access for Counter Tellers and Branch Supervisors.
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col items-center gap-2">
          <p className="font-label text-label-sm text-light-on-surface-variant">
            Customer Kiosk operates independently without staff sign-in.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href="/kiosk"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-deep-burgundy font-label text-label-sm hover:bg-light-secondary-container transition-colors"
            >
              <TabletSmartphone className="w-3.5 h-3.5" />
              <span>Open Customer Kiosk</span>
            </a>
            <a
              href="/display"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-deep-burgundy font-label text-label-sm hover:bg-light-secondary-container transition-colors"
            >
              <MonitorPlay className="w-3.5 h-3.5" />
              <span>Open Lobby Display</span>
            </a>
          </div>
        </div>
      </aside>

      {/* Right Side: RBAC Login Panel */}
      <main className="bg-light-surface p-gutter-xl flex flex-col items-center justify-center gap-gutter-lg">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.05 }}
          className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-lg"
        >
          <header className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Staff Sign In
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Select your assigned role to access Teller Operations or Branch Administration.
            </p>
          </header>

          {/* RBAC Role Selector */}
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Access Role (RBAC)
            </span>
            <div
              className="grid grid-cols-2 gap-gutter-sm p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant"
              role="tablist"
              aria-label="Staff role selection"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'teller'}
                onClick={() => handleSelectRole('teller')}
                className={
                  role === 'teller'
                    ? 'flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg transition-colors'
                    : 'flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded text-light-on-surface-variant font-label text-label-lg hover:text-light-on-surface transition-colors'
                }
              >
                <Headphones className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Teller</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={role === 'admin'}
                onClick={() => handleSelectRole('admin')}
                className={
                  role === 'admin'
                    ? 'flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg transition-colors'
                    : 'flex items-center justify-center gap-gutter-xs px-gutter-md py-2.5 rounded text-light-on-surface-variant font-label text-label-lg hover:text-light-on-surface transition-colors'
                }
              >
                <UserCog className="w-[18px] h-[18px]" aria-hidden="true" />
                <span>Admin</span>
              </button>
            </div>
          </div>

          {/* RBAC Permission Scope Summary */}
          <div className="rounded-md bg-light-secondary-container/60 border border-light-outline-variant px-gutter-md py-3 flex items-start gap-gutter-sm">
            <ShieldCheck
              className="text-deep-burgundy w-5 h-5 mt-0.5 shrink-0"
              aria-hidden="true"
            />
            <div className="flex flex-col gap-0.5">
              <p className="font-label text-label-sm text-deep-burgundy">
                {role === 'teller'
                  ? 'Role: Counter Teller'
                  : 'Role: Branch Admin / Supervisor'}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {role === 'teller'
                  ? 'Accesses Teller Operations Dashboard and Counter Service History.'
                  : 'Accesses Queue Monitoring, Branches & Users, Services, Reports, and Audit Logs.'}
              </p>
            </div>
          </div>

          {authError && (
            <div
              role="alert"
              className="rounded-md bg-light-error-container text-light-on-error-container px-gutter-md py-2.5 font-body text-body-md"
            >
              {authError}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="staff-email"
                className="font-label text-label-sm text-light-on-surface"
              >
                Staff ID / Email
              </label>
              <input
                id="staff-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="branch-select"
                  className="font-label text-label-sm text-light-on-surface"
                >
                  Branch
                </label>
                <select
                  id="branch-select"
                  value={branchCode}
                  onChange={(e) => setBranchCode(e.target.value)}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
                >
                  <option value="YGN-01">Yangon Main Branch</option>
                  <option value="MDY-01">Mandalay Central</option>
                  <option value="NPT-01">Naypyidaw Hub</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="assignment-field"
                  className="font-label text-label-sm text-light-on-surface"
                >
                  Assigned Scope
                </label>
                <input
                  id="assignment-field"
                  type="text"
                  readOnly
                  value={scopeValue}
                  className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant font-body text-body-md"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="staff-password"
                  className="font-label text-label-sm text-light-on-surface"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="font-label text-label-sm text-deep-burgundy hover:underline"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="staff-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-gutter-md py-2.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
              />
            </div>

            <button
              type="submit"
              className="mt-2 w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
            >
              <LogIn className="w-5 h-5" aria-hidden="true" />
              <span>
                {role === 'teller'
                  ? 'Sign In to Teller Console'
                  : 'Sign In to Admin Console'}
              </span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-surface-container-lowest text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container-low transition-colors disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{busy ? 'Connecting...' : 'Sign In with Google Workspace'}</span>
            </button>
          </form>
        </motion.section>

        <p className="font-label text-label-sm text-light-on-surface-variant text-center">
          Restricted to authorized Umbra Bank tellers &amp; branch supervisors.
        </p>
      </main>
    </div>
  );
}
