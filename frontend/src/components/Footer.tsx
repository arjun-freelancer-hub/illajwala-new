import Link from 'next/link';
import { Activity } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="no-print mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">Illajwala</p>
            <p className="text-xs text-slate-500">Live clinic tokens, digital Rx &amp; instant bills</p>
          </div>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-600"
        >
          <Link href="/doctors" className="transition hover:text-emerald-700">
            Find Doctors
          </Link>
          <Link href="/my-visits" className="transition hover:text-emerald-700">
            My Visits
          </Link>
          <Link href="/privacy" className="transition hover:text-emerald-700">
            Privacy Policy
          </Link>
          <Link href="/terms" className="transition hover:text-emerald-700">
            Terms &amp; Conditions
          </Link>
          <Link href="/clinic/login" className="transition hover:text-emerald-700">
            Clinic Counter Login
          </Link>
        </nav>
      </div>
    </footer>
  );
}
