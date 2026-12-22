'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Building2,
  FileText,
  LogOut,
  Moon,
  SlidersHorizontal,
  Sun,
} from 'lucide-react';
import { UmbraLogo } from './UmbraLogo';
import { useBQMS } from '@/lib/bqms-store';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, toggleDarkMode, signOutStaff } = useBQMS();

  const navItems = [
    {
      href: '/admin',
      label: 'Queue Monitoring',
      icon: Activity,
      active: pathname === '/admin',
    },
    {
      href: '/admin/branches',
      label: 'Branches & Users',
      icon: Building2,
      active: pathname === '/admin/branches',
    },
    {
      href: '/admin/services',
      label: 'Services & Counters',
      icon: SlidersHorizontal,
      active: pathname === '/admin/services',
    },
    {
      href: '/admin/reports',
      label: 'Reports & Analytics',
      icon: BarChart3,
      active: pathname === '/admin/reports',
    },
    {
      href: '/admin/audit',
      label: 'Audit Logs',
      icon: FileText,
      active: pathname === '/admin/audit',
    },
  ];

  return (
    <aside className="w-full lg:w-64 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg shrink-0">
      <div className="flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-gutter-xs">
          <Link href="/" className="self-start">
            <UmbraLogo variant="horizontal" className="h-16 w-auto object-contain" />
          </Link>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            BQMS · Admin &amp; Monitoring
          </p>
        </div>

        <nav aria-label="Admin navigation" className="flex flex-col gap-gutter-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={
                  item.active
                    ? 'flex items-center gap-gutter-sm px-3 py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg transition-colors'
                    : 'flex items-center gap-gutter-sm px-3 py-2.5 rounded text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors'
                }
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-3">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <p className="font-title text-title-md text-light-on-surface truncate">
              {state.session.role === 'admin' ? state.session.name : 'U Kyaw Zin'}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant truncate">
              Branch Supervisor · RBAC
            </p>
          </div>
          <span
            className="inline-block w-2.5 h-2.5 rounded-full bg-light-success shrink-0"
            title="Live Queue Synced"
            aria-label="Live queue synced"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-sm transition-colors"
            aria-label="Toggle theme"
          >
            {state.darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{state.darkMode ? 'Light' : 'Dark'}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await signOutStaff();
              router.push('/');
            }}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface font-label text-label-sm transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
