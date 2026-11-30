'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { io } from 'socket.io-client';
import Navbar from '@/components/Navbar';
import { API_BASE_URL, apiFetch, clearAuth, getAuth, StoredAuth } from '@/lib/api';
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  IndianRupee,
  LogOut,
  Play,
  Plus,
  Receipt,
  UserPlus,
  X,
} from 'lucide-react';

interface QueueAppointment {
  id: string;
  tokenNumber: number;
  patientName: string;
  patientPhone: string;
  patientAge: number | null;
  status: string;
  isWalkIn: boolean;
  invoice?: { id: string; amount: number; paymentMode: string; pdfUrl?: string | null } | null;
  prescription?: { id: string; imageUrl?: string | null; diagnosis?: string | null } | null;
}

interface QueueBoardResponse {
  date: string;
  clinic: { id: string; name: string; slug: string; locality: string };
  doctor: {
    id: string;
    name: string;
    specialty: string;
    consultationFee: number;
    avgConsultMins: number;
    delayMinutes: number;
  };
  waiting: QueueAppointment[];
  inConsultation: QueueAppointment[];
  completed: QueueAppointment[];
  stats: { total: number; waiting: number; inConsultation: number; completed: number };
}

export default function ClinicWorkspacePage() {
  const router = useRouter();
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [board, setBoard] = useState<QueueBoardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');

  // Walk-in modal
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInAge, setWalkInAge] = useState('');

  // Billing modal
  const [billingAppt, setBillingAppt] = useState<QueueAppointment | null>(null);
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [billItems, setBillItems] = useState<{ name: string; amount: number }[]>([
    { name: 'Consultation Fee', amount: 500 },
  ]);

  // Rx modal
  const [rxAppt, setRxAppt] = useState<QueueAppointment | null>(null);
  const [rxMode, setRxMode] = useState<'photo' | 'digital'>('photo');
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxMedsText, setRxMedsText] = useState('');

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  }

  async function loadQueue(token: string) {
    try {
      const data = await apiFetch<QueueBoardResponse>('/appointments/queue', { token });
      setBoard(data);
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('unauthorized')) {
        clearAuth('staff');
        router.push('/clinic/login');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = getAuth('staff');
    if (!saved) {
      router.push('/clinic/login');
      return;
    }
    setLocalAuth(saved);
    loadQueue(saved.accessToken);
  }, []);

  useEffect(() => {
    if (!auth || !board?.doctor?.id) return;
    const socket = io(API_BASE_URL, { transports: ['websocket', 'polling'] });
    const roomKey = `${board.doctor.id}_${board.date}`;

    socket.on('connect', () => socket.emit('joinQueueRoom', roomKey));
    socket.on('queueUpdated', () => {
      loadQueue(auth.accessToken);
    });

    return () => {
      socket.disconnect();
    };
  }, [auth?.accessToken, board?.doctor?.id, board?.date]);

  async function handleCallNext() {
    if (!auth || !board) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ currentToken: number }>('/appointments/call-next', {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({ doctorId: board.doctor.id, appointmentDate: board.date }),
      });
      await loadQueue(auth.accessToken);
      flash(
        res.currentToken > 0
          ? `Called Token #${res.currentToken} into consultation`
          : 'No waiting patients left in queue',
      );
    } catch (err: any) {
      flash(err?.message || 'Failed to advance queue');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelay(deltaMinutes: number) {
    if (!auth || !board) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ delayMinutes: number }>('/appointments/delay', {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          doctorId: board.doctor.id,
          deltaMinutes,
          appointmentDate: board.date,
        }),
      });
      await loadQueue(auth.accessToken);
      flash(`Doctor delay updated to ${res.delayMinutes} mins`);
    } finally {
      setBusy(false);
    }
  }

  async function handleWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || !board) return;
    setBusy(true);
    try {
      const created = await apiFetch<{ tokenNumber: number }>('/appointments/walk-in', {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          doctorId: board.doctor.id,
          patientName: walkInName.trim(),
          patientPhone: walkInPhone.replace(/\D/g, '').slice(-10),
          ...(walkInAge ? { patientAge: Number(walkInAge) } : {}),
        }),
      });
      setShowWalkIn(false);
      setWalkInName('');
      setWalkInPhone('');
      setWalkInAge('');
      await loadQueue(auth.accessToken);
      flash(`Walk-in Token #${created.tokenNumber} added!`);
    } catch (err: any) {
      flash(err?.message || 'Walk-in failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateBill(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || !billingAppt) return;
    setBusy(true);
    try {
      await apiFetch('/billing', {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          appointmentId: billingAppt.id,
          paymentMode,
          items: billItems.filter((i) => i.name.trim()),
        }),
      });
      setBillingAppt(null);
      await loadQueue(auth.accessToken);
      flash('PDF Receipt generated & queued for WhatsApp!');
    } catch (err: any) {
      flash(err?.message || 'Billing failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveRx(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || !rxAppt) return;
    setBusy(true);
    try {
      if (rxMode === 'photo') {
        if (!rxFile) {
          flash('Please select or capture a prescription photo');
          setBusy(false);
          return;
        }
        const form = new FormData();
        form.append('file', rxFile);
        form.append('appointmentId', rxAppt.id);
        if (rxNotes.trim()) form.append('notes', rxNotes.trim());

        await apiFetch('/prescriptions/upload', {
          method: 'POST',
          token: auth.accessToken,
          body: form,
        });
      } else {
        const medicines = rxMedsText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [name, dosage = '1-0-1', duration = '5 days'] = line.split('|').map((s) => s.trim());
            return { name, dosage, duration };
          });

        await apiFetch('/prescriptions/digital', {
          method: 'POST',
          token: auth.accessToken,
          body: JSON.stringify({
            appointmentId: rxAppt.id,
            diagnosis: rxDiagnosis.trim(),
            notes: rxNotes.trim(),
            medicines,
          }),
        });
      }

      setRxAppt(null);
      setRxFile(null);
      setRxDiagnosis('');
      setRxNotes('');
      setRxMedsText('');
      await loadQueue(auth.accessToken);
      flash('Prescription saved & sent via WhatsApp!');
    } catch (err: any) {
      flash(err?.message || 'Failed to save prescription');
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(appointmentId: string, status: string) {
    if (!auth) return;
    await apiFetch(`/appointments/${appointmentId}/status`, {
      method: 'PATCH',
      token: auth.accessToken,
      body: JSON.stringify({ status }),
    });
    await loadQueue(auth.accessToken);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-6xl p-8 text-center text-slate-500">
          Loading clinic counter...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {toast && (
          <div className="mb-4 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm">
            {toast}
          </div>
        )}

        {board && (
          <>
            {/* Top Clinic Counter Header & Big Action Buttons */}
            <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      {auth?.user.role}
                    </span>
                    <span className="text-xs text-slate-500">
                      {board.clinic.name} ({board.clinic.locality}) • {board.date}
                    </span>
                  </div>
                  <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                    Dr. {board.doctor.name} — Live Queue Board
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/${board.clinic.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Public Booking Page
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    onClick={() => {
                      clearAuth('staff');
                      router.push('/clinic/login');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout
                  </button>
                </div>
              </div>

              {/* Big POS Controls */}
              <div className="mt-5 grid gap-3 sm:grid-cols-4">
                <button
                  onClick={handleCallNext}
                  disabled={busy}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Play className="h-5 w-5" />
                  Call Next Token
                </button>

                <button
                  onClick={() => setShowWalkIn(true)}
                  className="flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-slate-800"
                >
                  <UserPlus className="h-5 w-5" />
                  Quick Walk-In
                </button>

                <button
                  onClick={() => handleDelay(15)}
                  disabled={busy}
                  className="flex items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-4 text-sm font-extrabold text-amber-900 transition hover:bg-amber-100"
                >
                  <Clock className="h-5 w-5" />
                  +15m Delay ({board.doctor.delayMinutes}m)
                </button>

                <div className="flex items-center justify-around rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-center">
                  <div>
                    <span className="text-[11px] font-semibold uppercase text-slate-500">
                      Waiting
                    </span>
                    <p className="text-2xl font-black text-slate-900">{board.stats.waiting}</p>
                  </div>
                  <div>
                    <span className="text-[11px] font-semibold uppercase text-slate-500">
                      Done
                    </span>
                    <p className="text-2xl font-black text-emerald-600">{board.stats.completed}</p>
                  </div>
                  {board.doctor.delayMinutes > 0 && (
                    <button
                      onClick={() => handleDelay(-board.doctor.delayMinutes)}
                      className="text-xs font-semibold text-amber-700 underline"
                    >
                      Clear Delay
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 3-Column Queue Board */}
            <div className="mt-6 grid gap-5 lg:grid-cols-3">
              {/* In Consultation */}
              <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
                <h2 className="flex items-center justify-between text-sm font-extrabold uppercase tracking-wide text-emerald-700">
                  <span>In Consultation</span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs">
                    {board.inConsultation.length}
                  </span>
                </h2>

                <div className="mt-4 space-y-3">
                  {board.inConsultation.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                      Cabin empty. Click &ldquo;Call Next Token&rdquo; to bring in the next patient.
                    </p>
                  ) : (
                    board.inConsultation.map((appt) => (
                      <div
                        key={appt.id}
                        className="rounded-2xl border-2 border-emerald-500 bg-emerald-50/40 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-2xl font-black text-emerald-700">
                            #{appt.tokenNumber}
                          </span>
                          <Link
                            href={`/track/${appt.id}`}
                            target="_blank"
                            className="text-xs font-semibold text-emerald-700 underline"
                          >
                            Live Tracker ↗
                          </Link>
                        </div>
                        <p className="mt-1 text-base font-bold text-slate-900">{appt.patientName}</p>
                        <p className="text-xs text-slate-600">+91 {appt.patientPhone}</p>

                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <button
                            onClick={() => {
                              setRxAppt(appt);
                              setRxMode('photo');
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
                          >
                            <Camera className="h-4 w-4" />
                            {appt.prescription ? 'Update Rx' : 'Snap / Rx'}
                          </button>

                          <button
                            onClick={() => {
                              setBillingAppt(appt);
                              setBillItems([
                                { name: 'Consultation Fee', amount: board.doctor.consultationFee },
                              ]);
                            }}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            <IndianRupee className="h-4 w-4" />
                            Bill ₹{board.doctor.consultationFee}
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Waiting */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="flex items-center justify-between text-sm font-extrabold uppercase tracking-wide text-slate-700">
                  <span>Waiting Queue</span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">
                    {board.waiting.length}
                  </span>
                </h2>

                <div className="mt-4 space-y-3">
                  {board.waiting.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                      No patients waiting right now.
                    </p>
                  ) : (
                    board.waiting.map((appt) => (
                      <div
                        key={appt.id}
                        className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-lg font-black text-slate-900">
                              #{appt.tokenNumber}
                            </span>
                            {appt.isWalkIn && (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                WALK-IN
                              </span>
                            )}
                          </div>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                            {appt.status}
                          </span>
                        </div>
                        <p className="mt-1 font-bold text-slate-900">{appt.patientName}</p>
                        <p className="text-xs text-slate-500">+91 {appt.patientPhone}</p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {appt.status === 'BOOKED' && (
                            <button
                              onClick={() => handleStatusChange(appt.id, 'CHECKED_IN')}
                              className="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-200"
                            >
                              Check In
                            </button>
                          )}
                          <button
                            onClick={() => handleStatusChange(appt.id, 'NO_SHOW')}
                            className="rounded-lg bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-300"
                          >
                            No-Show
                          </button>
                          <Link
                            href={`/track/${appt.id}`}
                            target="_blank"
                            className="ml-auto text-[11px] font-semibold text-sky-700 hover:underline"
                          >
                            Tracker ↗
                          </Link>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              {/* Completed */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="flex items-center justify-between text-sm font-extrabold uppercase tracking-wide text-slate-700">
                  <span>Completed Today</span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs text-emerald-700">
                    {board.completed.length}
                  </span>
                </h2>

                <div className="mt-4 space-y-3">
                  {board.completed.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                      Completed consultations appear here.
                    </p>
                  ) : (
                    board.completed.map((appt) => (
                      <div
                        key={appt.id}
                        className="rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-black text-slate-900">#{appt.tokenNumber}</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        </div>
                        <p className="mt-0.5 text-sm font-bold text-slate-900">
                          {appt.patientName}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {appt.invoice ? (
                            <a
                              href={appt.invoice.pdfUrl || '#'}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700"
                            >
                              <Receipt className="h-3 w-3" />
                              ₹{appt.invoice.amount} PDF
                            </a>
                          ) : (
                            <button
                              onClick={() => {
                                setBillingAppt(appt);
                                setBillItems([
                                  {
                                    name: 'Consultation Fee',
                                    amount: board.doctor.consultationFee,
                                  },
                                ]);
                              }}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              + Generate Bill
                            </button>
                          )}

                          {appt.prescription ? (
                            <a
                              href={appt.prescription.imageUrl || `/track/${appt.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700"
                            >
                              <FileText className="h-3 w-3" />
                              Rx Saved
                            </a>
                          ) : (
                            <button
                              onClick={() => {
                                setRxAppt(appt);
                                setRxMode('photo');
                              }}
                              className="rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              + Upload Rx
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </>
        )}
      </main>

      {/* Quick Walk-In Modal */}
      {showWalkIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Quick Walk-In Token</h3>
              <button onClick={() => setShowWalkIn(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWalkIn} className="mt-4 space-y-3">
              <input
                type="text"
                required
                placeholder="Patient Name"
                value={walkInName}
                onChange={(e) => setWalkInName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                type="tel"
                required
                maxLength={10}
                pattern="\d{10}"
                placeholder="10-Digit Mobile Number"
                value={walkInPhone}
                onChange={(e) => setWalkInPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
              />
              <input
                type="number"
                placeholder="Age (optional)"
                value={walkInAge}
                onChange={(e) => setWalkInAge(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
              >
                Issue Walk-In Token
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 1-Click Billing Modal */}
      {billingAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Bill Token #{billingAppt.tokenNumber} — {billingAppt.patientName}
              </h3>
              <button onClick={() => setBillingAppt(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBill} className="mt-4 space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setBillItems([{ name: 'Consultation Fee', amount: board?.doctor.consultationFee || 500 }])
                  }
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold"
                >
                  Consultation ₹{board?.doctor.consultationFee || 500}
                </button>
                <button
                  type="button"
                  onClick={() => setBillItems([{ name: 'Follow-Up Visit', amount: 200 }])}
                  className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold"
                >
                  Follow-up ₹200
                </button>
                <button
                  type="button"
                  onClick={() => setBillItems([...billItems, { name: 'Procedure / Dressing', amount: 300 }])}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Item
                </button>
              </div>

              <div className="space-y-2">
                {billItems.map((item, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={item.name}
                      onChange={(e) => {
                        const copy = [...billItems];
                        copy[idx].name = e.target.value;
                        setBillItems(copy);
                      }}
                      className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      required
                      min={0}
                      value={item.amount}
                      onChange={(e) => {
                        const copy = [...billItems];
                        copy[idx].amount = Number(e.target.value);
                        setBillItems(copy);
                      }}
                      className="w-24 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Payment Mode</label>
                <div className="mt-1.5 grid grid-cols-3 gap-2">
                  {(['UPI', 'CASH', 'CARD'] as const).map((mode) => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setPaymentMode(mode)}
                      className={`rounded-xl border py-2 text-xs font-bold ${
                        paymentMode === mode
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                Generate ₹{billItems.reduce((s, i) => s + Number(i.amount || 0), 0)} PDF Receipt &
                Send WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Hybrid Rx Modal */}
      {rxAppt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                Prescription — #{rxAppt.tokenNumber} {rxAppt.patientName}
              </h3>
              <button onClick={() => setRxAppt(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRxMode('photo')}
                className={`rounded-lg py-2 text-xs font-bold ${
                  rxMode === 'photo' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                1-Click Camera Photo
              </button>
              <button
                type="button"
                onClick={() => setRxMode('digital')}
                className={`rounded-lg py-2 text-xs font-bold ${
                  rxMode === 'digital' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                Digital Rx Pad
              </button>
            </div>

            <form onSubmit={handleSaveRx} className="mt-4 space-y-3">
              {rxMode === 'photo' ? (
                <>
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 p-6 text-center hover:bg-sky-50">
                    <Camera className="h-8 w-8 text-sky-600" />
                    <span className="mt-2 text-sm font-bold text-slate-800">
                      {rxFile ? rxFile.name : 'Tap to Snap or Upload Rx Pad Photo'}
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
                      Supports mobile camera directly (JPEG/PNG)
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={(e) => setRxFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Optional quick note (e.g. Review after 5 days)"
                    value={rxNotes}
                    onChange={(e) => setRxNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
                  />
                </>
              ) : (
                <>
                  <input
                    type="text"
                    placeholder="Diagnosis (e.g. Viral Fever)"
                    value={rxDiagnosis}
                    onChange={(e) => setRxDiagnosis(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
                  />
                  <textarea
                    rows={4}
                    placeholder={'Medicines (one per line: Name | Dosage | Days)\nParacetamol 650 | 1-0-1 | 3 days'}
                    value={rxMedsText}
                    onChange={(e) => setRxMedsText(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Advice / Follow-up notes"
                    value={rxNotes}
                    onChange={(e) => setRxNotes(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none"
                  />
                </>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-sky-600 py-3 text-sm font-bold text-white hover:bg-sky-700"
              >
                Save Rx & Send on WhatsApp
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
