'use client';

import React, { useMemo, useState } from 'react';
import {
  Building2,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AdminSidebar } from '@/components/AdminSidebar';
import { useBQMS } from '@/lib/bqms-store';
import type { StaffUser } from '@/lib/types';

export default function BranchesUsersPage() {
  const { state, addStaffUser } = useBQMS();
  const [roleFilter, setRoleFilter] = useState('All Roles (RBAC)');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffUser['role']>('Teller');
  const [branchCode, setBranchCode] = useState('YGN-01');
  const [counter, setCounter] = useState('Counter 04');

  const filteredStaff = useMemo(() => {
    if (roleFilter === 'All Roles (RBAC)') return state.staffUsers;
    return state.staffUsers.filter((u) => u.role === roleFilter);
  }, [state.staffUsers, roleFilter]);

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const branch =
      state.branches.find((b) => b.code === branchCode) ?? state.branches[0];
    addStaffUser({
      name: name.trim(),
      email: email.trim() || `${name.trim().toLowerCase().replace(/\s+/g, '.')}@umbrabank.mm`,
      role,
      branchCode: branch.code,
      branchName: branch.name,
      counter: role === 'Teller' ? counter : 'All Counters',
      status: 'Active',
    });
    setName('');
    setEmail('');
    setModalOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface">
      <AdminSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-xl py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-md text-light-on-surface">
              Branches &amp; User Access
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Branch directory &amp; RBAC staff assignments · Dec 22, 2026
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-md">
            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-2 font-label text-label-lg text-light-on-surface focus:outline-none focus:border-deep-burgundy focus:ring-1 focus:ring-deep-burgundy"
            >
              <option>All Roles (RBAC)</option>
              <option>Branch Supervisor</option>
              <option>Teller</option>
              <option>System Admin</option>
            </select>

            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-deep-burgundy text-on-deep-burgundy font-label text-label-lg hover:bg-light-primary transition-colors"
            >
              <UserPlus className="w-5 h-5" aria-hidden="true" />
              <span>Add Staff User</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-xl flex flex-col gap-gutter-xl">
          {/* 3 KPI Summary Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xl items-stretch">
            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Active Branches
                </h2>
                <Building2 className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                {String(state.branches.length).padStart(2, '0')}
              </p>
              <p className="font-body text-body-md text-light-success">
                All nodes synced live
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Registered Staff
                </h2>
                <Users className="w-5 h-5 text-deep-burgundy" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                {38 + state.staffUsers.length}
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                28 Tellers · 08 Supervisors · 06 Admins
              </p>
            </article>

            <article className="h-full bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)] flex flex-col gap-gutter-sm">
              <header className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface-variant">
                  Online Tellers
                </h2>
                <ShieldCheck className="w-5 h-5 text-light-success" aria-hidden="true" />
              </header>
              <p className="font-mono text-mono-lg text-light-on-surface tabular-nums">
                19 / 20
              </p>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Across 20 configured counters
              </p>
            </article>
          </section>

          {/* Branch Directory Table */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Branch Directory
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {String(state.branches.length).padStart(2, '0')} Active Locations
              </span>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Code
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Branch Name
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Region
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Active Counters
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Lead Supervisor
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {state.branches.map((branch) => (
                    <tr
                      key={branch.code}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-deep-burgundy tabular-nums">
                        {branch.code}
                      </td>
                      <td className="px-gutter-lg py-4 font-title text-title-md text-light-on-surface">
                        {branch.name}
                      </td>
                      <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface-variant">
                        {branch.region}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {String(branch.activeCounters).padStart(2, '0')} /{' '}
                        {String(branch.totalCounters).padStart(2, '0')}
                      </td>
                      <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface">
                        {branch.leadSupervisor}
                      </td>
                      <td className="px-gutter-lg py-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm">
                          {branch.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Staff & RBAC Directory Table */}
          <section className="flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Staff &amp; RBAC Assignments
              </h2>
              <span className="font-label text-label-sm text-light-on-surface-variant">
                Yangon Main Branch
              </span>
            </div>

            <div className="w-full overflow-x-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-[0_4px_20px_-2px_rgba(0,98,204,0.06)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Staff Member
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      RBAC Role
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Assigned Branch
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Counter
                    </th>
                    <th className="px-gutter-lg py-3 font-label text-label-sm text-light-on-surface-variant">
                      Session Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredStaff.map((staff) => (
                    <tr
                      key={staff.id}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="px-gutter-lg py-4 font-title text-title-md text-light-on-surface">
                        {staff.name}
                      </td>
                      <td className="px-gutter-lg py-4">
                        <span
                          className={
                            staff.role === 'Branch Supervisor' ||
                            staff.role === 'System Admin'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-deep-burgundy text-on-deep-burgundy font-label text-label-sm'
                              : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm'
                          }
                        >
                          {staff.role}
                        </span>
                      </td>
                      <td className="px-gutter-lg py-4 font-body text-body-md text-light-on-surface-variant">
                        {staff.branchName}
                      </td>
                      <td className="px-gutter-lg py-4 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {staff.counter}
                      </td>
                      <td className="px-gutter-lg py-4">
                        <span
                          className={
                            staff.status === 'Active'
                              ? 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm'
                              : 'inline-flex items-center px-2.5 py-1 rounded-full bg-light-warning-container text-light-on-warning-container font-label text-label-sm'
                          }
                        >
                          {staff.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* Add Staff User Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Add Staff User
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
            <form onSubmit={handleAddUser} className="flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm text-light-on-surface">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Daw Nilar Win"
                  className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="font-label text-label-sm text-light-on-surface">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nilar@umbrabank.mm"
                  className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-gutter-md">
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    RBAC Role
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as StaffUser['role'])}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md"
                  >
                    <option value="Teller">Teller</option>
                    <option value="Branch Supervisor">Branch Supervisor</option>
                    <option value="System Admin">System Admin</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Branch
                  </label>
                  <select
                    value={branchCode}
                    onChange={(e) => setBranchCode(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md"
                  >
                    {state.branches.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {role === 'Teller' && (
                <div className="flex flex-col gap-1.5">
                  <label className="font-label text-label-sm text-light-on-surface">
                    Assigned Counter
                  </label>
                  <input
                    type="text"
                    value={counter}
                    onChange={(e) => setCounter(e.target.value)}
                    className="w-full px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md"
                  />
                </div>
              )}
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
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
