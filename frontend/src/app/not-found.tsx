import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Home, SearchX, Stethoscope } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
          <SearchX className="h-8 w-8" />
        </div>
        <p className="mt-5 text-xs font-bold uppercase tracking-widest text-emerald-700">
          404 • Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
          We couldn&rsquo;t find that page
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          The link may be outdated or the clinic URL might have changed. Let&rsquo;s get you back on
          track.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
          >
            <Home className="h-4 w-4" />
            Go Home
          </Link>
          <Link
            href="/doctors"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <Stethoscope className="h-4 w-4 text-emerald-600" />
            Find Doctors
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
