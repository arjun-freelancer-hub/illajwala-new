import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { FileText } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Terms & Conditions — Illajwala',
  description:
    'Read the terms governing use of the Illajwala platform for doctor discovery, live clinic queue tokens, prescriptions, billing, and clinic accounts.',
};

const LAST_UPDATED = 'December 22, 2026';

export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:py-12">
        <article className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <FileText className="h-4 w-4" />
            Legal &amp; Terms
          </div>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-sm text-slate-500">Last updated: {LAST_UPDATED}</p>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-slate-700">
            <section>
              <h2 className="text-lg font-bold text-slate-900">1. Acceptance of Terms</h2>
              <p className="mt-2">
                By accessing or using Illajwala (including clinic subdomains, QR booking pages, live
                token trackers, the Patient Health Locker, and clinic staff dashboards), you agree
                to be bound by these Terms &amp; Conditions and our{' '}
                <Link href="/privacy" className="font-semibold text-emerald-700 hover:underline">
                  Privacy Policy
                </Link>
                . If you do not agree, please do not use the platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">2. Nature of Platform</h2>
              <p className="mt-2">
                Illajwala is a technology platform that connects patients with independent clinics
                and doctors for queue token booking, live waiting-room updates, digital billing
                receipts, and prescription storage. Illajwala itself{' '}
                <strong>does not provide medical advice, diagnosis, or treatment</strong>. All
                medical consultations, prescriptions, fees, and refunds are solely between you and
                the treating clinic or doctor.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">
                3. AI Symptom Matcher &amp; Emergencies
              </h2>
              <p className="mt-2">
                Our symptom matcher suggests a medical specialty solely to help you filter listed
                doctors. It is <strong>not a medical diagnosis</strong> and may not cover all
                conditions. In case of a medical emergency, please visit the nearest hospital
                emergency department or call local emergency services immediately instead of relying
                on a queue token.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">
                4. Token Bookings, Wait Times &amp; Payments
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  You agree to provide accurate booking details (name and a valid 10-digit mobile
                  number).
                </li>
                <li>
                  Estimated wait times and token numbers are real-time estimates based on clinic
                  progress and may change due to urgent cases, walk-ins, or doctor delays.
                </li>
                <li>
                  Clinics may reorder active queues (for example, for urgent cases or checked-in
                  patients) and mark absent patients as No-Show.
                </li>
                <li>
                  Consultation fees and any payment confirmations shown on the platform are set and
                  collected by the respective clinic.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">
                5. Patient Health Locker &amp; WhatsApp Alerts
              </h2>
              <p className="mt-2">
                By booking a token with your mobile number, you consent to receive transactional
                WhatsApp or SMS updates related to your visit (such as token confirmation, turn
                alerts, prescriptions, and bills). You are responsible for keeping your device, OTP
                codes, and private token tracking links secure.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">
                6. Clinic &amp; Staff Responsibilities
              </h2>
              <ul className="mt-2 list-disc space-y-1.5 pl-5">
                <li>
                  Onboarded clinics and doctors are responsible for maintaining valid medical
                  registrations, accurate timings, fee disclosures, and lawful clinical practices.
                </li>
                <li>
                  Staff accounts must keep login credentials confidential and only access patient
                  records necessary for care, queue management, and billing at their clinic.
                </li>
                <li>
                  Clinics may upload logos, banners, and bill backgrounds they have the right to
                  use.
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">7. Acceptable Use</h2>
              <p className="mt-2">
                You agree not to misuse the platform, generate fake or spam queue tokens, attempt
                unauthorized access to other clinics&rsquo; or patients&rsquo; records, scrape
                directory data, or disrupt live queue services. We may suspend or restrict access
                for violations.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">8. Limitation of Liability</h2>
              <p className="mt-2">
                To the fullest extent permitted by law, Illajwala is provided &ldquo;as is&rdquo;
                and &ldquo;as available&rdquo;. We are not liable for medical outcomes, delayed
                notifications due to network/carrier issues, third-party outages, or indirect
                damages arising from use of the platform.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">
                9. Changes &amp; Governing Law
              </h2>
              <p className="mt-2">
                We may update these Terms from time to time by posting the revised version on this
                page. Continued use of Illajwala after changes take effect constitutes acceptance.
                These Terms are governed by the laws of India, with courts in Patna, Bihar having
                exclusive jurisdiction.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-bold text-slate-900">10. Contact</h2>
              <p className="mt-2">
                For questions regarding these Terms, email us at{' '}
                <a
                  href="mailto:support@illajwala.com"
                  className="font-semibold text-emerald-700 hover:underline"
                >
                  support@illajwala.com
                </a>
                .
              </p>
            </section>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500">
            <span>
              Also review our{' '}
              <Link href="/privacy" className="font-semibold text-emerald-700 hover:underline">
                Privacy Policy
              </Link>
              .
            </span>
            <Link href="/" className="font-semibold text-slate-700 hover:text-emerald-700">
              ← Back to Home
            </Link>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
