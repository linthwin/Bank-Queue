'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Headphones, History, LogOut, Moon, Sun, Tv } from 'lucide-react';
import { UmbraLogo } from './UmbraLogo';
import { useBQMS } from '@/lib/bqms-store';

export function TellerSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, toggleDarkMode, signOutStaff } = useBQMS();

  const navItems = [
    { href: '/teller', label: 'Teller Console', icon: Headphones, active: pathname === '/teller' },
    { href: '/display', label: 'Queue Display', icon: Tv, active: pathname === '/display' },
    {
      href: '/teller/history',
      label: 'Service History',
      icon: History,
      active: pathname === '/teller/history',
    },
  ];

  return (
    <aside className="w-full lg:w-64 bg-light-surface-container-lowest border-b lg:border-b-0 lg:border-r border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-lg shrink-0">
      <div className="flex flex-col gap-gutter-xl">
        {/* Brand Mark */}
        <div className="flex flex-col gap-gutter-xs">
          <Link href="/" className="self-start">
            <UmbraLogo variant="horizontal" className="h-16 w-auto object-contain" />
          </Link>
          <p className="font-label text-label-sm text-light-on-surface-variant">
            BQMS · Teller Operations
          </p>
        </div>

        {/* Navigation */}
        <nav aria-label="Teller navigation" className="flex flex-col gap-gutter-xs">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.active ? 'page' : undefined}
                className={
                  item.active
                    ? 'flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded bg-light-secondary-container text-light-on-secondary-container font-label text-label-lg transition-colors'
                    : 'flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded text-light-on-surface-variant font-label text-label-lg hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors'
                }
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Identity + Theme/Sign Out */}
      <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-3">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div className="min-w-0">
            <p className="font-title text-title-md text-light-on-surface truncate">
              {state.session.name || 'Daw Aye Myat'}
            </p>
            <p className="font-label text-label-sm text-light-on-surface-variant truncate">
              Counter {state.session.counter || '03'} · {state.session.branchName.replace(' Branch', '')}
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
