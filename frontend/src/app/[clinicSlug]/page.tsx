'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import {
  ClinicBranding,
  DEFAULT_CLINIC_BRANDING,
  getClinicBaseUrl,
  getMainSiteUrl,
  mergeBranding,
} from '@/lib/domain';
import {
  BadgeCheck,
  Calendar,
  Clock,
  IndianRupee,
  Lock,
  MapPin,
  Megaphone,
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
  customDomain?: string | null;
  customDomainVerified?: boolean;
  branding?: Partial<ClinicBranding> | null;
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

  useEffect(() => {
    if (!showQrModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowQrModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showQrModal]);

  const branding = clinic ? mergeBranding(clinic.branding) : DEFAULT_CLINIC_BRANDING;
  const primary = branding.primaryColor;
  const accent = branding.accentColor;
  const bg = branding.backgroundColor;
  const layout = branding.layoutStyle;

  const selectedDoctor = clinic?.doctors.find((d) => d.id === selectedDoctorId) || clinic?.doctors[0];
  const bookingUrl = clinic
    ? `${getClinicBaseUrl(clinic)}/book`
    : `https://${slug}.illajwala.com/book`;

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
      setError(err?.message || 'Failed to book appointment');
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col" style={{ backgroundColor: bg }}>
      {/* Optional Announcement Bar */}
      {clinic && branding.announcement && (
        <div
          className="no-print px-4 py-2 text-center text-xs font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Megaphone className="h-3.5 w-3.5" />
            {branding.announcement}
          </span>
        </div>
      )}

      {/* Branded Clinic Header */}
      <header
        className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            {branding.logoUrl ? (
              <img
                src={branding.logoUrl}
                alt={clinic?.name || slug}
                className="h-9 w-9 rounded-xl border border-slate-200 object-cover"
              />
            ) : (
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black text-white shadow-sm"
                style={{ backgroundColor: primary }}
              >
                {(clinic?.name || slug).slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-extrabold leading-tight text-slate-900 sm:text-base">
                {clinic?.name || 'Loading Clinic...'}
              </p>
              {clinic && (
                <p className="text-[11px] font-medium text-slate-500">
                  {clinic.locality}, {clinic.city}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {clinic && branding.showQrStandee && (
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <QrCode className="h-3.5 w-3.5" style={{ color: primary }} />
                <span className="hidden sm:inline">QR Standee</span>
              </button>
            )}
            <Link
              href="/clinic"
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white shadow-sm hover:opacity-95"
              style={{ backgroundColor: primary }}
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Counter Login</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
        {loading ? (
          <div className="grid animate-pulse gap-6 md:grid-cols-5">
            <div className="space-y-4 md:col-span-3">
              <div className="h-44 rounded-2xl bg-white shadow-xs" />
              <div className="h-40 rounded-2xl bg-white shadow-xs" />
            </div>
            <div className="h-80 rounded-2xl bg-white shadow-xs md:col-span-2" />
          </div>
        ) : !clinic ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900">Clinic Not Found</h1>
            <p className="mt-2 text-sm text-slate-600">{error || `No clinic exists for "${slug}"`}</p>
            <a
              href={getMainSiteUrl('/doctors')}
              className="mt-5 inline-block rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: primary }}
            >
              Browse Verified Doctors
            </a>
          </div>
        ) : (
          <>
            {/* Modern Hero Layout */}
            {layout === 'modern' && (
              <section
                className="mb-6 overflow-hidden rounded-3xl text-white shadow-md"
                style={{
                  background: branding.bannerUrl
                    ? `linear-gradient(120deg, rgba(15,23,42,0.82), rgba(15,23,42,0.45)), url(${branding.bannerUrl}) center/cover`
                    : `linear-gradient(135deg, ${primary}, ${accent})`,
                }}
              >
                <div className="p-7 sm:p-10">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                      {clinic.locality}, {clinic.city}
                    </span>
                    {clinic.isVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
                        <BadgeCheck className="h-3.5 w-3.5" />
                        Verified Clinic
                      </span>
                    )}
                  </div>
                  <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {branding.heroTitle || clinic.name}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm text-white/90 sm:text-base">
                    {branding.heroSubtitle}
                  </p>
                </div>
              </section>
            )}

            {/* Minimal Hero Layout */}
            {layout === 'minimal' && (
              <section className="mb-6 border-b border-slate-200 pb-6">
                <div className="flex flex-wrap items-center gap-2">
                  {clinic.isVerified && (
                    <span
                      className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider"
                      style={{ color: primary }}
                    >
                      <BadgeCheck className="h-4 w-4" />
                      Verified Clinic
                    </span>
                  )}
                </div>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                  {branding.heroTitle || clinic.name}
                </h1>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{branding.heroSubtitle}</p>
              </section>
            )}

            <div className="grid gap-6 md:grid-cols-5">
              {/* Left: Clinic Info & Doctors */}
              <div className="space-y-5 md:col-span-3">
                {/* Classic Hero Card */}
                {layout === 'classic' && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    {branding.bannerUrl && (
                      <img
                        src={branding.bannerUrl}
                        alt={clinic.name}
                        className="h-44 w-full object-cover"
                      />
                    )}
                    <div className="p-6">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                          style={{ backgroundColor: primary }}
                        >
                          {clinic.locality}, {clinic.city}
                        </span>
                        {clinic.isVerified && (
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            <BadgeCheck className="h-3.5 w-3.5" />
                            Verified Clinic
                          </span>
                        )}
                      </div>
                      <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
                        {branding.heroTitle || clinic.name}
                      </h1>
                      <p className="mt-1 text-sm text-slate-600">{branding.heroSubtitle}</p>

                      {(branding.showAddress || branding.showTimings || clinic.phone) && (
                        <div className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
                          {branding.showAddress && (
                            <p className="flex items-start gap-2">
                              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                              <span>{clinic.address}</span>
                            </p>
                          )}
                          {branding.showTimings && (
                            <p className="flex items-center gap-2">
                              <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                              <span>{clinic.timings}</span>
                            </p>
                          )}
                          {clinic.phone && (
                            <p className="flex items-center gap-2">
                              <Phone className="h-4 w-4 shrink-0 text-slate-400" />
                              <span>+91 {clinic.phone}</span>
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Non-classic info card */}
                {layout !== 'classic' && (branding.showAddress || branding.showTimings || clinic.phone) && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="space-y-2 text-sm text-slate-600">
                      {branding.showAddress && (
                        <p className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0" style={{ color: primary }} />
                          <span>{clinic.address}</span>
                        </p>
                      )}
                      {branding.showTimings && (
                        <p className="flex items-center gap-2">
                          <Clock className="h-4 w-4 shrink-0" style={{ color: primary }} />
                          <span>{clinic.timings}</span>
                        </p>
                      )}
                      {clinic.phone && (
                        <p className="flex items-center gap-2">
                          <Phone className="h-4 w-4 shrink-0" style={{ color: primary }} />
                          <span>+91 {clinic.phone}</span>
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Optional About Section */}
                {branding.aboutText && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-500">
                      About Our Clinic
                    </h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700">
                      {branding.aboutText}
                    </p>
                  </div>
                )}

                {/* Doctors */}
                {clinic.doctors.map((doc) => {
                  const isSelected = doc.id === selectedDoctor?.id;
                  return (
                    <button
                      type="button"
                      key={doc.id}
                      aria-pressed={isSelected}
                      onClick={() => setSelectedDoctorId(doc.id)}
                      className="w-full cursor-pointer rounded-2xl border bg-white p-6 text-left transition"
                      style={{
                        borderColor: isSelected ? primary : '#e2e8f0',
                        boxShadow: isSelected ? `0 0 0 1px ${primary}` : undefined,
                      }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p
                              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide"
                              style={{ color: primary }}
                            >
                              <Stethoscope className="h-3.5 w-3.5" />
                              {doc.specialty}
                            </p>
                            {!doc.isAvailable && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700">
                                Currently Unavailable
                              </span>
                            )}
                          </div>
                          <h2 className="mt-1 text-xl font-bold text-slate-900">{doc.name}</h2>
                          <p className="text-sm text-slate-600">{doc.qualification}</p>
                          <p className="mt-1 text-xs text-slate-400">Reg No: {doc.registrationNo}</p>
                        </div>

                        <div
                          className="rounded-xl px-3.5 py-2 text-right text-white"
                          style={{ backgroundColor: primary }}
                        >
                          <span className="block text-[11px] font-medium text-white/85">
                            Consult Fee
                          </span>
                          <span className="inline-flex items-center text-lg font-extrabold">
                            <IndianRupee className="h-4 w-4" />
                            {doc.consultationFee}
                          </span>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-center text-xs">
                        <div>
                          <span className="text-slate-500">Now Serving</span>
                          <p className="mt-0.5 text-base font-bold" style={{ color: primary }}>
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
                    </button>
                  );
                })}
              </div>

              {/* Right: Zero-Login Instant Booking Form */}
              <div className="md:col-span-2">
                <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" style={{ color: primary }} />
                    <h2 className="text-lg font-bold text-slate-900">Book Live Token</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    No password or app download required. Instant live token tracking link.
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
                        {selectedDoctor.name} is currently unavailable for live tokens. Please check
                        back during clinic timings.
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
                          : `Get Token Now (Fee ₹${selectedDoctor?.consultationFee ?? 500})`}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="no-print mt-auto border-t border-slate-200/80 bg-white/80 py-5">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-500">
          <span>
            Powered by{' '}
            <a href={getMainSiteUrl('/')} className="font-bold text-slate-800 hover:underline">
              Illajwala
            </a>
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <a href={getMainSiteUrl('/privacy')} className="hover:text-slate-900 hover:underline">
              Privacy Policy
            </a>
            <a href={getMainSiteUrl('/terms')} className="hover:text-slate-900 hover:underline">
              Terms
            </a>
            <Link href="/clinic" className="font-semibold hover:text-slate-900">
              Counter Login
            </Link>
          </div>
        </div>
      </footer>

      {/* Printable QR Standee Modal */}
      {showQrModal && clinic && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Clinic QR Standee"
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl"
          >
            <div className="no-print flex justify-end">
              <button
                type="button"
                aria-label="Close QR modal"
                onClick={() => setShowQrModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: primary }}
            >
              Quick Queue Token
            </p>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">{clinic.name}</h3>
            {selectedDoctor && (
              <p className="text-sm font-medium text-slate-600">
                {selectedDoctor.name} • {selectedDoctor.specialty}
              </p>
            )}

            <div
              className="my-5 inline-block rounded-2xl border-2 bg-white p-4"
              style={{ borderColor: primary }}
            >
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
