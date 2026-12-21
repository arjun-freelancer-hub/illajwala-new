import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import {
  ArrowRight,
  Clock,
  FileText,
  QrCode,
  Sparkles,
  Stethoscope,
  UserCheck,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:py-16">
        {/* Hero */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-12">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Verified Patna Doctors • Zero Login Wall for Patients
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Find Trusted Doctors, Track Live Tokens & Access Your Prescriptions.
            </h1>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Discover verified clinics across Patna, match your symptoms in Hindi, Hinglish, or
              English, track your live queue token on your phone, and download past prescriptions
              and bills anytime.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/doctors"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                <Stethoscope className="h-4 w-4" />
                Find Doctors & Clinics
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/my-visits"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                <UserCheck className="h-4 w-4 text-emerald-600" />
                My Visits & Health Locker
              </Link>
            </div>
          </div>
        </section>

        {/* Patient Features */}
        <section className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <QrCode className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">1. Book Without Passwords</h2>
            <p className="mt-2 text-sm text-slate-600">
              Visit any clinic&rsquo;s dedicated page or scan its desk QR code. Book a live queue
              token using just your name and 10-digit mobile number.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">2. Live Queue Updates</h2>
            <p className="mt-2 text-sm text-slate-600">
              Skip crowded waiting rooms. Watch tokens ahead update in real time on your phone and
              receive WhatsApp alerts as your turn approaches.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <FileText className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">3. Digital Rx & PDF Bills</h2>
            <p className="mt-2 text-sm text-slate-600">
              Every prescription photo and billing receipt is stored securely in your{' '}
              <Link href="/my-visits" className="font-semibold text-emerald-700 hover:underline">
                My Visits
              </Link>{' '}
              locker across all Illajwala clinics.
            </p>
          </div>
        </section>

        {/* Primary CTA Cards */}
        <section className="mt-10 grid gap-5 sm:grid-cols-2">
          <Link
            href="/doctors"
            className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-emerald-600">
              <Stethoscope className="h-6 w-6" />
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">Find Doctors</h3>
            <p className="mt-1 text-sm text-slate-600">
              Browse verified Patna specialists by locality or use our Hindi/Hinglish AI symptom
              matcher.
            </p>
          </Link>

          <Link
            href="/my-visits"
            className="group rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-violet-600">
              <UserCheck className="h-6 w-6" />
              <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-4 text-xl font-bold text-slate-900">My Visits</h3>
            <p className="mt-1 text-sm text-slate-600">
              Sign in with OTP to view and download all your past prescriptions and PDF receipts.
            </p>
          </Link>
        </section>
      </main>

      <Footer />
    </div>
  );
}
