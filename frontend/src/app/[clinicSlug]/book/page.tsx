'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import {
  ClinicBranding,
  DEFAULT_CLINIC_BRANDING,
  getMainSiteUrl,
  mergeBranding,
} from '@/lib/domain';
import { API_ENDPOINTS } from '@/lib/endpoints';
import {
  BadgeCheck,
  Calendar,
  Clock,
  IndianRupee,
  MapPin,
  Megaphone,
  Stethoscope,
  UserCheck,
  Users,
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
  branding?: Partial<ClinicBranding> | null;
  locality: string;
  city: string;
  address: string;
  phone: string | null;
  timings: string;
  isVerified: boolean;
  doctors: PublicDoctor[];
}

/**
 * Pure patient-facing QR booking page (no Counter Login or QR Standee buttons).
 * Accessible at https://<slug>.illajwala.com/book
 */
export default function ClinicQrBookingPage() {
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

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    apiFetch<PublicClinic>(API_ENDPOINTS.CLINICS.BY_SLUG(slug))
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

  const branding = clinic ? mergeBranding(clinic.branding) : DEFAULT_CLINIC_BRANDING;
  const primary = branding.primaryColor;
  const accent = branding.accentColor;
  const bg = branding.backgroundColor;

  const selectedDoctor = clinic?.doctors.find((d) => d.id === selectedDoctorId) || clinic?.doctors[0];

  async function handleBook(e: React.FormEvent) {
    e.preventDefault();
    if (!clinic || !selectedDoctor) return;
    setError('');
    setSubmitting(true);

    try {
      const result = await apiFetch<{ id: string }>(API_ENDPOINTS.APPOINTMENTS.BOOK, {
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
      setError(err?.message || 'Failed to book token');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: bg }}>
      {clinic && branding.announcement && (
        <div
          className="px-4 py-2 text-center text-xs font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Megaphone className="h-3.5 w-3.5" />
            {branding.announcement}
          </span>
        </div>
      )}

      {/* Clean Patient-Only Header (No Counter Login / No QR Standee) */}
      <header
        className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {branding.logoUrl ? (
              <img
                src={branding.logoUrl}
                alt={clinic?.name || slug}
                className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 object-contain p-0.5"
              />
            ) : (
              <div
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-black text-white shadow-sm"
                style={{ backgroundColor: primary }}
              >
                {(clinic?.name || slug).slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-slate-900">
                {clinic?.name || 'Book Token'}
              </p>
              {clinic && (
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {clinic.locality}, {clinic.city}
                </p>
              )}
            </div>
          </div>

          <a
            href={getMainSiteUrl('/my-visits')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95"
            style={{ backgroundColor: primary }}
          >
            <UserCheck className="h-3.5 w-3.5" />
            My Visits
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-5 sm:py-8">
        {loading ? (
          <div className="animate-pulse space-y-4">
            <div className="h-96 rounded-2xl bg-white shadow-xs" />
            <div className="h-20 rounded-2xl bg-white shadow-xs" />
          </div>
        ) : !clinic ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900">Clinic Not Found</h1>
            <p className="mt-1 text-sm text-slate-600">{error || 'Please scan a valid clinic QR code.'}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Booking Form First for Fast Mobile QR Experience */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" style={{ color: primary }} />
                  <h1 className="text-lg font-extrabold text-slate-900">Book Live Queue Token</h1>
                </div>
                {clinic.isVerified && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white"
                    style={{ backgroundColor: accent }}
                  >
                    <BadgeCheck className="h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Enter your name &amp; mobile number to get your token instantly.
              </p>

              {/* Doctor selector if multiple */}
              {clinic.doctors.length > 0 && (
                <div className="mt-4 space-y-2">
                  {clinic.doctors.map((doc) => {
                    const isSelected = doc.id === selectedDoctor?.id;
                    return (
                      <button
                        type="button"
                        key={doc.id}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedDoctorId(doc.id)}
                        className="w-full rounded-xl border p-3.5 text-left transition"
                        style={{
                          borderColor: isSelected ? primary : '#e2e8f0',
                          boxShadow: isSelected ? `0 0 0 1px ${primary}` : undefined,
                          backgroundColor: isSelected ? '#f8fafc' : '#ffffff',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p
                                className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide"
                                style={{ color: primary }}
                              >
                                <Stethoscope className="h-3 w-3" />
                                {doc.specialty}
                              </p>
                              {!doc.isAvailable && (
                                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700">
                                  Unavailable
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-extrabold text-slate-900">{doc.name}</p>
                            <p className="text-[11px] text-slate-500">{doc.qualification}</p>
                          </div>
                          <div
                            className="rounded-lg px-2.5 py-1.5 text-right text-white"
                            style={{ backgroundColor: primary }}
                          >
                            <span className="inline-flex items-center text-sm font-extrabold">
                              <IndianRupee className="h-3.5 w-3.5" />
                              {doc.consultationFee}
                            </span>
                          </div>
                        </div>

                        <div className="mt-2.5 flex items-center gap-4 text-[11px] font-semibold text-slate-600">
                          <span>
                            Now:{' '}
                            <strong style={{ color: primary }}>
                              {doc.currentToken > 0 ? `#${doc.currentToken}` : 'Starting'}
                            </strong>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3 w-3 text-slate-400" />
                            {doc.waitingCount} waiting
                          </span>
                          <span>
                            Est: {doc.waitingCount * doc.avgConsultMins + doc.delayMinutes}m
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleBook} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Patient Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Ankit Kumar"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    10-Digit WhatsApp / Mobile Number *
                  </label>
                  <div className="mt-1 flex rounded-xl border border-slate-300 focus-within:border-slate-500">
                    <span className="flex items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-500">
                      +91
                    </span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      required
                      pattern="\d{10}"
                      maxLength={10}
                      value={patientPhone}
                      onChange={(e) =>
                        setPatientPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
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
                    inputMode="numeric"
                    min={0}
                    max={120}
                    value={patientAge}
                    onChange={(e) => setPatientAge(e.target.value)}
                    placeholder="e.g. 32"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-slate-500"
                  />
                </div>

                {selectedDoctor && !selectedDoctor.isAvailable && (
                  <div className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
                    {selectedDoctor.name} is currently unavailable for live tokens.
                  </div>
                )}

                {error && (
                  <div className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !selectedDoctor || !selectedDoctor.isAvailable}
                  className="w-full rounded-xl px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
                  style={{ backgroundColor: primary }}
                >
                  {submitting
                    ? 'Generating Token...'
                    : selectedDoctor && !selectedDoctor.isAvailable
                      ? 'Doctor Unavailable'
                      : `Get Token Now (Fee ₹${selectedDoctor?.consultationFee ?? 0})`}
                </button>
              </form>
            </section>

            {/* Quick Clinic Address & My Visits Card */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>
                      {clinic.address}, {clinic.locality}, {clinic.city}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{clinic.timings}</span>
                  </p>
                </div>
                <a
                  href={getMainSiteUrl('/my-visits')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-bold text-slate-800 hover:bg-slate-100"
                >
                  <UserCheck className="h-3.5 w-3.5" style={{ color: primary }} />
                  View Past Visits &amp; Rx
                </a>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-auto border-t border-slate-200/80 bg-white/80 py-4">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-500">
          <span>
            Powered by{' '}
            <a href={getMainSiteUrl('/')} className="font-bold text-slate-800 hover:underline">
              Illajwala
            </a>
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a href={getMainSiteUrl('/privacy')} className="hover:text-slate-900 hover:underline">
              Privacy
            </a>
            <a href={getMainSiteUrl('/terms')} className="hover:text-slate-900 hover:underline">
              Terms
            </a>
            <a href={getMainSiteUrl('/my-visits')} className="font-semibold hover:text-slate-900">
              My Visits
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
