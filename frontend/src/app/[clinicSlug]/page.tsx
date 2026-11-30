'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import Navbar from '@/components/Navbar';
import { apiFetch } from '@/lib/api';
import {
  BadgeCheck,
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Phone,
  Printer,
  QrCode,
  Stethoscope,
  Users,
  X,
} from 'lucide-react';

interface PublicDoctor {
  id: string;
  name: string;
  specialty: string;
  qualification: string;
  registrationNo: string;
  consultationFee: number;
  avgConsultMins: number;
  timings: string;
  isAvailable: boolean;
  delayMinutes: number;
  waitingCount: number;
  currentToken: number;
}

interface PublicClinic {
  id: string;
  name: string;
  slug: string;
  locality: string;
  city: string;
  address: string;
  phone: string | null;
  timings: string;
  isVerified: boolean;
  doctors: PublicDoctor[];
}

export default function ClinicLandingPage() {
  const params = useParams<{ clinicSlug: string }>();
  const router = useRouter();
  const slug = params?.clinicSlug || '';

  const [clinic, setClinic] = useState<PublicClinic | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [patientAge, setPatientAge] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiFetch<PublicClinic>(`/clinics/${encodeURIComponent(slug)}`)
      .then((data) => {
        setClinic(data);
        if (data.doctors?.[0]) {
          setSelectedDoctorId(data.doctors[0].id);
        }
      })
      .catch((err: any) => {
        setError(err?.message || 'Clinic not found');
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const selectedDoctor = clinic?.doctors.find((d) => d.id === selectedDoctorId) || clinic?.doctors[0];
  const bookingUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/${clinic?.slug || slug}`
      : `https://illajwala.com/${slug}`;

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!clinic || !selectedDoctor) return;
    setError('');
    setSubmitting(true);

    try {
      const result = await apiFetch<{ id: string }>('/appointments/book', {
        method: 'POST',
        body: JSON.stringify({
          clinicId: clinic.id,
          doctorId: selectedDoctor.id,
          patientName: patientName.trim(),
          patientPhone: patientPhone.replace(/\D/g, '').slice(-10),
          ...(patientAge ? { patientAge: Number(patientAge) } : {}),
        }),
      });
      router.push(`/track/${result.id}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to book appointment');
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Loading clinic profile...
          </div>
        ) : !clinic ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900">Clinic Not Found</h1>
            <p className="mt-2 text-sm text-slate-600">{error || `No clinic exists at /${slug}`}</p>
            <Link
              href="/doctors"
              className="mt-5 inline-block rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse Patna Doctors
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-5">
            {/* Left: Clinic & Doctor Profile */}
            <div className="space-y-5 md:col-span-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {clinic.locality}, {clinic.city}
                      </span>
                      {clinic.isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700">
                          <BadgeCheck className="h-3.5 w-3.5" />
                          Verified Clinic
                        </span>
                      )}
                    </div>
                    <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{clinic.name}</h1>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowQrModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <QrCode className="h-4 w-4 text-emerald-600" />
                    QR Standee
                  </button>
                </div>

                <div className="mt-4 space-y-2 text-sm text-slate-600">
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>{clinic.address}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                    <span>{clinic.timings}</span>
                  </p>
                  {clinic.phone && (
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                      <span>+91 {clinic.phone}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Doctors */}
              {clinic.doctors.map((doc) => {
                const isSelected = doc.id === selectedDoctor?.id;
                return (
                  <div
                    key={doc.id}
                    onClick={() => setSelectedDoctorId(doc.id)}
                    className={`cursor-pointer rounded-2xl border p-6 transition ${
                      isSelected
                        ? 'border-emerald-500 bg-white shadow-sm ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-700">
                          <Stethoscope className="h-3.5 w-3.5" />
                          {doc.specialty}
                        </p>
                        <h2 className="mt-1 text-xl font-bold text-slate-900">Dr. {doc.name}</h2>
                        <p className="text-sm text-slate-600">{doc.qualification}</p>
                        <p className="mt-1 text-xs text-slate-400">Reg No: {doc.registrationNo}</p>
                      </div>

                      <div className="rounded-xl bg-emerald-50 px-3.5 py-2 text-right">
                        <span className="block text-[11px] font-medium text-emerald-700">
                          Consult Fee
                        </span>
                        <span className="inline-flex items-center text-lg font-extrabold text-emerald-800">
                          <IndianRupee className="h-4 w-4" />
                          {doc.consultationFee}
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                      <div>
                        <span className="text-slate-500">Now Serving</span>
                        <p className="mt-0.5 text-base font-bold text-emerald-600">
                          {doc.currentToken > 0 ? `#${doc.currentToken}` : 'Starting'}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Waiting</span>
                        <p className="mt-0.5 flex items-center justify-center gap-1 text-base font-bold text-slate-900">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {doc.waitingCount}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-500">Est. Wait</span>
                        <p className="mt-0.5 text-base font-bold text-slate-900">
                          {doc.waitingCount * doc.avgConsultMins + doc.delayMinutes}m
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Right: Zero-Login Instant Booking Form */}
            <div className="md:col-span-2">
              <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Calendar className="h-5 w-5" />
                  <h2 className="text-lg font-bold text-slate-900">Book Live Token</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  No password or app download required. Get instant WhatsApp tracking link.
                </p>

                <form onSubmit={handleBook} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Patient Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Ankit Kumar"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      10-Digit WhatsApp / Mobile Number *
                    </label>
                    <div className="mt-1 flex rounded-xl border border-slate-300 focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-100">
                      <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-500">
                        +91
                      </span>
                      <input
                        type="tel"
                        required
                        pattern="\d{10}"
                        maxLength={10}
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="w-full rounded-r-xl px-3.5 py-2.5 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      Age (Optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={patientAge}
                      onChange={(e) => setPatientAge(e.target.value)}
                      placeholder="e.g. 32"
                      className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                    />
                  </div>

                  {error && (
                    <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting || !selectedDoctor}
                    className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {submitting
                      ? 'Generating Token...'
                      : `Get Token Now (Fee ₹${selectedDoctor?.consultationFee ?? 500})`}
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Printable QR Standee Modal */}
      {showQrModal && clinic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl">
            <div className="no-print flex justify-end">
              <button
                onClick={() => setShowQrModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
              Illajwala Quick Token
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">{clinic.name}</h3>
            {selectedDoctor && (
              <p className="text-sm font-medium text-slate-600">
                Dr. {selectedDoctor.name} • {selectedDoctor.specialty}
              </p>
            )}

            <div className="my-5 inline-block rounded-2xl border-2 border-emerald-500 bg-white p-4">
              <QRCodeSVG value={bookingUrl} size={180} />
            </div>

            <p className="text-sm font-semibold text-slate-800">
              Scan to Book Token & Track Live Queue
            </p>
            <p className="mt-1 break-all text-xs text-slate-500">{bookingUrl}</p>

            <button
              onClick={() => window.print()}
              className="no-print mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              Print Clinic QR Standee
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
