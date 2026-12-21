'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getMainSiteUrl } from '@/lib/domain';
import { Activity, ExternalLink, ShieldCheck, Stethoscope, UserCheck } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const isAdmin = pathname === '/admin' || pathname?.startsWith('/admin/');
  const isClinicCounter = pathname === '/clinic' || pathname?.startsWith('/clinic/');

  const links = [
    { href: '/doctors', label: 'Find Doctors', icon: Stethoscope },
    { href: '/my-visits', label: 'My Visits', icon: UserCheck },
  ];

  const badgeLabel = isAdmin
    ? 'Super Admin'
    : isClinicCounter
      ? 'Clinic Counter'
      : 'Patna Clinic Network';

  const badgeClass = isAdmin
    ? 'bg-amber-50 text-amber-800'
    : isClinicCounter
      ? 'bg-sky-50 text-sky-800'
      : 'bg-emerald-50 text-emerald-700';

  const logoBg = isAdmin ? 'bg-slate-900' : 'bg-emerald-600';

  return (
    <header
      className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
        <Link href={isClinicCounter ? '/clinic' : '/'} className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${logoBg}`}
          >
            {isAdmin ? <ShieldCheck className="h-5 w-5" /> : <Activity className="h-5 w-5" />}
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">Illajwala</span>
            <span
              className={`ml-2 hidden rounded-full px-2 py-0.5 text-[11px] font-semibold sm:inline-block ${badgeClass}`}
            >
              {badgeLabel}
            </span>
          </div>
        </Link>

        {isAdmin ? (
          <a
            href={getMainSiteUrl('/')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Main Site
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : isClinicCounter ? (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Public Site
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1 sm:gap-2">
            {links.map((item) => {
              const active = pathname === item.href || pathname?.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-sm ${
                    active
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
