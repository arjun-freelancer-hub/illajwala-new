'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { apiFetch, clearAuth, getAuth, setAuth, StoredAuth } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { Download, FileImage, Loader2, LogOut, Receipt, Shield, Stethoscope } from 'lucide-react';

interface PatientVisit {
  id: string;
  tokenNumber: number;
  status: string;
  appointmentDate: string;
  clinic: { name: string; slug: string; locality: string; city: string };
  doctor: { specialty: string; qualification: string; user: { name: string } };
  invoice?: { invoiceNumber: string; amount: number; paymentMode: string; pdfUrl?: string } | null;
  prescription?: {
    imageUrl?: string;
    diagnosis?: string;
    notes?: string;
    medicines?: { name: string; dosage: string; duration: string }[] | null;
  } | null;
}

export default function PatientHealthLockerPage() {
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpRequested, setOtpRequested] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [visits, setVisits] = useState<PatientVisit[]>([]);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const saved = getAuth('patient');
    if (saved) {
      setLocalAuth(saved);
      fetchVisits(saved.accessToken);
    }
  }, []);

  async function fetchVisits(token: string) {
    setLoading(true);
    setError('');
    try {
      const list = await apiFetch<PatientVisit[]>(API_ENDPOINTS.PATIENT.MY_VISITS, { token });
      setVisits(list);
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('unauthorized')) {
        clearAuth('patient');
        setLocalAuth(null);
        setError('Your session expired. Please verify your mobile number again.');
      } else {
        setError(err?.message || 'Unable to load visits');
      }
    } finally {
      setLoading(false);
    }
  }

  async function requestOtp() {
    setError('');
    setSendingOtp(true);
    try {
      const res = await apiFetch<{ message: string; devOtp?: string }>(API_ENDPOINTS.AUTH.PATIENT_REQUEST_OTP, {
        method: 'POST',
        body: JSON.stringify({ phone: phone.replace(/\D/g, '').slice(-10) }),
      });
      setOtpRequested(true);
      if (res.devOtp) {
        setDevOtpHint(res.devOtp);
        setOtp(res.devOtp);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to send OTP');
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    await requestOtp();
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setVerifyingOtp(true);
    try {
      const res = await apiFetch<StoredAuth>(API_ENDPOINTS.AUTH.PATIENT_VERIFY_OTP, {
        method: 'POST',
        body: JSON.stringify({
          phone: phone.replace(/\D/g, '').slice(-10),
          otp: otp.trim(),
        }),
      });
      setAuth('patient', res);
      setLocalAuth(res);
      fetchVisits(res.accessToken);
    } catch (err: any) {
      setError(err?.message || 'OTP verification failed');
    } finally {
      setVerifyingOtp(false);
    }
  }

  function handleLogout() {
    clearAuth('patient');
    setLocalAuth(null);
    setVisits([]);
    setOtpRequested(false);
    setDevOtpHint('');
  }

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8">
        {!auth ? (
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <Shield className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Patient Health Locker</h1>
            <p className="mt-1 text-sm text-slate-600">
              Log in with your mobile OTP to view and download all past prescriptions and PDF bills
              across any Illajwala clinic.
            </p>

            {!otpRequested ? (
              <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    10-Digit Mobile Number
                  </label>
                  <div className="mt-1 flex rounded-xl border border-slate-300 focus-within:border-emerald-500">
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
                      placeholder="9876543210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      className="w-full rounded-r-xl px-3.5 py-2.5 text-sm outline-none"
                    />
                  </div>
                </div>
                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={sendingOtp}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {sendingOtp && <Loader2 className="h-4 w-4 animate-spin" />}
                  {sendingOtp ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                {devOtpHint && (
                  <div className="rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                    Demo Mode OTP: <span className="font-mono text-sm">{devOtpHint}</span>
                  </div>
                )}
                <p className="text-xs text-slate-600">
                  OTP sent to <strong className="text-slate-900">+91 {phone}</strong>
                </p>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">Enter 6-Digit OTP</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-center font-mono text-lg tracking-widest outline-none focus:border-emerald-500"
                  />
                </div>
                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={verifyingOtp}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {verifyingOtp && <Loader2 className="h-4 w-4 animate-spin" />}
                  {verifyingOtp ? 'Verifying...' : 'Verify & Open My Locker'}
                </button>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpRequested(false);
                      setOtp('');
                      setDevOtpHint('');
                      setError('');
                    }}
                    className="text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    ← Change number
                  </button>
                  <button
                    type="button"
                    disabled={sendingOtp}
                    onClick={requestOtp}
                    className="text-emerald-700 hover:underline disabled:opacity-50"
                  >
                    {sendingOtp ? 'Resending...' : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">My Clinic Visits</h1>
                <p className="text-xs text-slate-500">Signed in as +91 {auth.user.phone}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>

            {error && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                <span>{error}</span>
                <button
                  type="button"
                  onClick={() => fetchVisits(auth.accessToken)}
                  className="font-bold underline"
                >
                  Retry
                </button>
              </div>
            )}

            <div className="mt-6 space-y-4">
              {loading ? (
                [0, 1].map((i) => (
                  <div
                    key={i}
                    className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="h-3 w-40 rounded bg-slate-200" />
                    <div className="mt-2 h-5 w-60 rounded bg-slate-200" />
                    <div className="mt-2 h-3 w-48 rounded bg-slate-100" />
                  </div>
                ))
              ) : visits.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                  <p className="text-sm text-slate-600">
                    No clinic visits found yet for +91 {auth.user.phone}.
                  </p>
                  <Link
                    href="/doctors"
                    className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    Find Doctors &amp; Clinics
                  </Link>
                </div>
              ) : (
                visits.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold uppercase text-emerald-700">
                          {v.clinic.name} • {v.clinic.locality}
                        </span>
                        <h2 className="mt-0.5 flex items-center gap-1.5 text-lg font-bold text-slate-900">
                          <Stethoscope className="h-4 w-4 text-slate-400" />
                          {v.doctor.user.name} ({v.doctor.specialty})
                        </h2>
                        <p className="text-xs text-slate-500">
                          Date: {v.appointmentDate.slice(0, 10)} • Token #{v.tokenNumber} • Status:{' '}
                          <span className="font-semibold">{v.status}</span>
                        </p>
                      </div>

                      <Link
                        href={`/track/${v.id}`}
                        className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        Open Live Tracker
                      </Link>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-3">
                      {v.invoice?.pdfUrl && (
                        <a
                          href={v.invoice.pdfUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Download Bill (₹{v.invoice.amount})
                        </a>
                      )}
                      {v.prescription?.imageUrl && (
                        <a
                          href={v.prescription.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700"
                        >
                          <FileImage className="h-3.5 w-3.5" />
                          View Rx Photo
                        </a>
                      )}
                      {v.prescription?.diagnosis && (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-2 text-xs text-slate-700">
                          <Download className="h-3.5 w-3.5" />
                          Diagnosis: {v.prescription.diagnosis}
                        </span>
                      )}
                    </div>
                    {v.prescription?.medicines && v.prescription.medicines.length > 0 && (
                      <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                          Medicines
                        </p>
                        <ul className="mt-1.5 divide-y divide-slate-200/70 text-xs">
                          {v.prescription.medicines.map((m, idx) => (
                            <li key={idx} className="flex items-center justify-between gap-2 py-1">
                              <span className="font-semibold text-slate-900">{m.name}</span>
                              <span className="shrink-0 text-slate-600">
                                {m.dosage} • {m.duration}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {v.prescription?.notes && (
                      <p className="mt-2 text-xs text-slate-600">
                        <strong>Notes:</strong> {v.prescription.notes}
                      </p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
