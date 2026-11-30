import Link from 'next/link';
import Navbar from '@/components/Navbar';
import {
  ArrowRight,
  Camera,
  Clock,
  FileText,
  MessageSquare,
  QrCode,
  ShieldCheck,
  Sparkles,
  Stethoscope,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-10 sm:py-16">
        {/* Hero */}
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-12">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              Clinic-First Digital Engine • Zero Login Wall for Patients
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Live Queue Tokens, 1-Tap Rx Photo & WhatsApp Bills in 90 Seconds.
            </h1>
            <p className="mt-4 text-base text-slate-600 sm:text-lg">
              Built for busy independent clinics across Patna. Patients scan a desk QR code to book
              with just their name and 10-digit mobile number, track tokens live on their phone, and
              receive their PDF bill and prescription directly on WhatsApp.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/city-care"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
              >
                Try Live Clinic Booking (/city-care)
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/clinic"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Open Receptionist & Doctor Counter
              </Link>
              <Link
                href="/doctors"
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <Stethoscope className="h-4 w-4" />
                Patna Doctor Directory + AI Match
              </Link>
            </div>
          </div>
        </section>

        {/* 3-Step Live Demo Flow */}
        <section className="mt-10 grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <QrCode className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">1. Scan QR & Book (No Password)</h2>
            <p className="mt-2 text-sm text-slate-600">
              Patients book in 10 seconds with Name + 10-digit phone. Token numbers are assigned
              atomically inside PostgreSQL transactions so duplicate tokens never happen.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Clock className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">2. Real-Time Token Crowd Reducer</h2>
            <p className="mt-2 text-sm text-slate-600">
              Receptionists tap &ldquo;Call Next&rdquo; or &ldquo;+15m Delay&rdquo;. Patients see
              tokens ahead update instantly over WebSockets and get a WhatsApp alert 3 turns away.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Camera className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">3. Hybrid Rx + 1-Click PDF Bill</h2>
            <p className="mt-2 text-sm text-slate-600">
              Snap a photo of the doctor&rsquo;s handwritten pad or fill a digital Rx, pick Cash/UPI,
              and generate an instant PDF receipt sent straight to the patient&rsquo;s WhatsApp.
            </p>
          </div>
        </section>

        {/* Role Views */}
        <section className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/city-care"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-emerald-600">
              <QrCode className="h-5 w-5" />
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Public Clinic Page</h3>
            <p className="mt-1 text-xs text-slate-600">
              City Care Clinic, Boring Road — book & print QR standee.
            </p>
          </Link>

          <Link
            href="/clinic"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-sky-600">
              <FileText className="h-5 w-5" />
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Doctor & Receptionist POS</h3>
            <p className="mt-1 text-xs text-slate-600">
              Walk-in button, Call Next, +15m Delay, Rx camera & billing.
            </p>
          </Link>

          <Link
            href="/my-visits"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-violet-600">
              <MessageSquare className="h-5 w-5" />
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Patient Health Locker</h3>
            <p className="mt-1 text-xs text-slate-600">
              OTP login to view & download all past Rx and PDF bills.
            </p>
          </Link>

          <Link
            href="/admin"
            className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
          >
            <div className="flex items-center justify-between text-amber-600">
              <ShieldCheck className="h-5 w-5" />
              <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
            </div>
            <h3 className="mt-3 font-bold text-slate-900">Super Admin Console</h3>
            <p className="mt-1 text-xs text-slate-600">
              Onboard Patna clinics, verify doctors & inspect WhatsApp logs.
            </p>
          </Link>
        </section>
      </main>
    </div>
  );
}
