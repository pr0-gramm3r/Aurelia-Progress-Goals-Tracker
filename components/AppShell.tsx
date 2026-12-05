'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckSquare,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Target,
  X,
} from 'lucide-react';
import { useWorkspace } from './WorkspaceProvider.tsx';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/todos', label: 'To-Do', icon: CheckSquare },
  { href: '/targets', label: 'Targets', icon: Target },
  { href: '/notes', label: 'Private Notes', icon: Lock },
] as const;

const ROUTE_META: Record<
  string,
  { breadcrumb: string; ctaLabel: string; ctaHref: string }
> = {
  '/': {
    breadcrumb: 'Dashboard',
    ctaLabel: 'New Target',
    ctaHref: '/targets?new=1',
  },
  '/todos': {
    breadcrumb: 'To-Do',
    ctaLabel: 'New Target',
    ctaHref: '/targets?new=1',
  },
  '/targets': {
    breadcrumb: 'Targets & Achievements',
    ctaLabel: 'Add Task',
    ctaHref: '/todos?new=1',
  },
  '/notes': {
    breadcrumb: 'Private Notes',
    ctaLabel: 'View Dashboard',
    ctaHref: '/',
  },
};

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const { user, signInWithGoogle, signOut, stats, error, clearError } =
    useWorkspace();

  const meta = ROUTE_META[pathname] ?? ROUTE_META['/'];
  const weeklyHorizon = stats.horizons.find((h) => h.timeframe === 'week');

  const renderSidebarInner = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between px-5 py-6">
      <div className="space-y-8">
        <div className="flex items-center justify-between px-2">
          <Link
            href="/"
            onClick={onNavigate}
            className="font-display text-xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Aurelia
          </Link>
          {onNavigate && (
            <button
              type="button"
              onClick={onNavigate}
              aria-label="Close navigation menu"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <nav aria-label="Primary navigation" className="space-y-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === '/' ? pathname === '/' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={onNavigate}
                className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-150 ${
                  active
                    ? 'bg-white/[0.09] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active
                      ? 'text-sky-400'
                      : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-5">
        {/* Quiet live momentum summary */}
        <div className="border-t border-white/[0.08] pt-5 px-2 space-y-3">
          <div className="flex items-baseline justify-between text-xs text-slate-400">
            <span>Weekly rhythm</span>
            <span className="font-mono tabular-nums text-sky-300 font-medium">
              {weeklyHorizon?.avgProgress ?? 0}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-400 via-teal-300 to-indigo-400 transition-all duration-300"
              style={{ width: `${weeklyHorizon?.avgProgress ?? 0}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Active streak</span>
            <span className="font-mono tabular-nums text-slate-200">
              {stats.activeStreakDays} days
            </span>
          </div>
        </div>

        {/* Account section */}
        <div className="border-t border-white/[0.08] pt-4">
          {user ? (
            <div className="space-y-3 px-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">
                  {user.displayName || 'Personal Account'}
                </p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void signOut();
                  onNavigate?.();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08] transition-colors whitespace-nowrap"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2.5 px-2">
              <p className="text-xs leading-relaxed text-slate-400">
                Sign in with Google to save your progress and private notes to
                your account.
              </p>
              <button
                type="button"
                onClick={() => {
                  void signInWithGoogle();
                  onNavigate?.();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500/90 px-3.5 py-2.5 text-xs font-semibold text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in with Google</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative z-10 flex min-h-screen w-full">
      {/* Desktop Sidebar */}
      <aside className="glass-sidebar hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {renderSidebarInner()}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/75 lg:hidden"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="glass-sidebar fixed inset-y-0 left-0 z-50 w-72 lg:hidden"
            >
              {renderSidebarInner(() => setMobileNavOpen(false))}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        <header className="glass-header sticky top-0 z-20 flex h-16 items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-300 hover:bg-white/[0.06] hover:text-white transition-colors lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span
                aria-hidden="true"
                className="hidden text-slate-600 sm:inline"
              >
                /
              </span>
              <span className="truncate font-medium text-slate-100">
                {meta.breadcrumb}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href={meta.ctaHref}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/[0.1] border border-white/[0.14] px-4 py-2 text-xs font-medium text-white hover:bg-white/[0.16] transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5 text-sky-300" />
              <span>{meta.ctaLabel}</span>
            </Link>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="mx-5 mt-4 flex items-center justify-between gap-4 rounded-xl border border-rose-400/25 bg-rose-950/55 px-4 py-3 text-sm text-rose-100 sm:mx-8"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              className="rounded-md px-2.5 py-1 text-xs font-medium text-rose-200 hover:bg-white/10 transition-colors whitespace-nowrap"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-5 py-7 sm:px-8 sm:py-9">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
