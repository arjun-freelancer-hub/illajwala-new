'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { io } from 'socket.io-client';
import Navbar from '@/components/Navbar';
import { API_BASE_URL, apiFetch, clearAuth, getAuth, StoredAuth } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { ClinicBranding, getClinicBaseUrl, mergeBranding } from '@/lib/domain';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  Loader2,
  LogOut,
  Play,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';

interface QueueAppointment {
  id: string;
  tokenNumber: number;
  queueOrder?: number;
  feePaid?: boolean;
  paidAmount?: number | null;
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
  clinic: {
    id: string;
    name: string;
    slug: string;
    locality: string;
    city?: string;
    address?: string;
    phone?: string | null;
    timings?: string;
    branding?: Partial<ClinicBranding> | null;
  };
  doctor: {
    id: string;
    name: string;
    specialty: string;
    qualification?: string;
    consultationFee: number;
    avgConsultMins: number;
    delayMinutes: number;
  };
  clinicDoctors?: {
    id: string;
    name: string;
    specialty: string;
    consultationFee: number;
  }[];
  waiting: QueueAppointment[];
  inConsultation: QueueAppointment[];
  completed: QueueAppointment[];
  noShow: QueueAppointment[];
  stats: {
    total: number;
    waiting: number;
    inConsultation: number;
    completed: number;
    noShow?: number;
  };
}

export default function ClinicWorkspacePage() {
  const router = useRouter();
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [board, setBoard] = useState<QueueBoardResponse | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // Walk-in modal
  const [showWalkIn, setShowWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInAge, setWalkInAge] = useState('');

  // No-Show confirmation modal
  const [noShowAppt, setNoShowAppt] = useState<QueueAppointment | null>(null);

  // Payment confirmation modal & queue reorder state
  const [payAppt, setPayAppt] = useState<QueueAppointment | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [reorderingId, setReorderingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);

  // Billing modal + preview step
  const [billingAppt, setBillingAppt] = useState<QueueAppointment | null>(null);
  const [billStep, setBillStep] = useState<'edit' | 'preview'>('edit');
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'CASH' | 'CARD'>('UPI');
  const [billItems, setBillItems] = useState<{ name: string; amount: number }[]>([
    { name: 'Consultation Fee', amount: 500 },
  ]);

  // Rx modal + preview step
  const [rxAppt, setRxAppt] = useState<QueueAppointment | null>(null);
  const [rxMode, setRxMode] = useState<'photo' | 'digital'>('photo');
  const [rxStep, setRxStep] = useState<'edit' | 'preview'>('edit');
  const [rxFile, setRxFile] = useState<File | null>(null);
  const [rxPreviewUrl, setRxPreviewUrl] = useState<string | null>(null);
  const [rxDiagnosis, setRxDiagnosis] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxMedsText, setRxMedsText] = useState('');

  function flash(msg: string, type: 'success' | 'error' = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (payAppt) setPayAppt(null);
      else if (noShowAppt) setNoShowAppt(null);
      else if (showWalkIn) setShowWalkIn(false);
      else if (billingAppt) {
        setBillingAppt(null);
        setBillStep('edit');
      } else if (rxAppt) {
        setRxAppt(null);
        setRxStep('edit');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [payAppt, noShowAppt, showWalkIn, billingAppt, rxAppt]);

  useEffect(() => {
    if (!rxFile) {
      setRxPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(rxFile);
    setRxPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [rxFile]);

  async function loadQueue(token: string, doctorId?: string | null) {
    try {
      const targetDoc = doctorId !== undefined ? doctorId : selectedDoctorId;
      const url = targetDoc
        ? `${API_ENDPOINTS.APPOINTMENTS.QUEUE}?doctorId=${encodeURIComponent(targetDoc)}`
        : API_ENDPOINTS.APPOINTMENTS.QUEUE;
      const data = await apiFetch<QueueBoardResponse>(url, { token });
      setBoard(data);
      setLoadError('');
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('unauthorized')) {
        clearAuth('staff');
        router.push('/clinic/login');
      } else {
        setLoadError(err?.message || 'Unable to load clinic queue right now');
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

  function openBillingModal(appt: QueueAppointment) {
    setBillingAppt(appt);
    setBillStep('edit');
    setPaymentMode('UPI');
    setBillItems([{ name: 'Consultation Fee', amount: board?.doctor.consultationFee || 500 }]);
  }

  function openRxModal(appt: QueueAppointment) {
    setRxAppt(appt);
    setRxMode('photo');
    setRxStep('edit');
    setRxFile(null);
    setRxDiagnosis('');
    setRxNotes('');
    setRxMedsText('');
  }

  function parseDigitalMeds() {
    return rxMedsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [name, dosage = '1-0-1', duration = '5 days'] = line.split('|').map((s) => s.trim());
        return { name, dosage, duration };
      });
  }

  async function handleCallNext() {
    if (!auth || !board) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ currentToken: number }>(API_ENDPOINTS.APPOINTMENTS.CALL_NEXT, {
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
      flash(err?.message || 'Failed to advance queue', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleDelay(deltaMinutes: number) {
    if (!auth || !board) return;
    setBusy(true);
    try {
      const res = await apiFetch<{ delayMinutes: number }>(API_ENDPOINTS.APPOINTMENTS.DELAY, {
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
    } catch (err: any) {
      flash(err?.message || 'Failed to update doctor delay', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || !board) return;
    setBusy(true);
    try {
      const created = await apiFetch<{ tokenNumber: number }>(API_ENDPOINTS.APPOINTMENTS.WALK_IN, {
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
      flash(`Walk-in Token #${created.tokenNumber} added to Waiting Queue!`);
    } catch (err: any) {
      flash(err?.message || 'Walk-in failed', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateBill() {
    if (!auth || !billingAppt) return;
    setBusy(true);
    try {
      await apiFetch(API_ENDPOINTS.BILLING.CREATE, {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          appointmentId: billingAppt.id,
          paymentMode,
          items: billItems.filter((i) => i.name.trim()),
        }),
      });
      setBillingAppt(null);
      setBillStep('edit');
      await loadQueue(auth.accessToken);
      flash('PDF Receipt generated & sent via WhatsApp!');
    } catch (err: any) {
      flash(err?.message || 'Billing failed', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveRx() {
    if (!auth || !rxAppt) return;
    setBusy(true);
    try {
      if (rxMode === 'photo') {
        if (!rxFile) {
          flash('Please select or capture a prescription photo', 'error');
          setBusy(false);
          return;
        }
        const form = new FormData();
        form.append('file', rxFile);
        form.append('appointmentId', rxAppt.id);
        if (rxNotes.trim()) form.append('notes', rxNotes.trim());

        await apiFetch(API_ENDPOINTS.PRESCRIPTIONS.UPLOAD_PHOTO, {
          method: 'POST',
          token: auth.accessToken,
          body: form,
        });
      } else {
        await apiFetch(API_ENDPOINTS.PRESCRIPTIONS.SAVE_DIGITAL, {
          method: 'POST',
          token: auth.accessToken,
          body: JSON.stringify({
            appointmentId: rxAppt.id,
            diagnosis: rxDiagnosis.trim(),
            notes: rxNotes.trim(),
            medicines: parseDigitalMeds(),
          }),
        });
      }

      setRxAppt(null);
      setRxStep('edit');
      setRxFile(null);
      setRxDiagnosis('');
      setRxNotes('');
      setRxMedsText('');
      await loadQueue(auth.accessToken);
      flash('Prescription saved & sent via WhatsApp!');
    } catch (err: any) {
      flash(err?.message || 'Failed to save prescription', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleStatusChange(appointmentId: string, status: string, label?: string) {
    if (!auth) return;
    setBusy(true);
    try {
      await apiFetch(API_ENDPOINTS.APPOINTMENTS.STATUS(appointmentId), {
        method: 'PATCH',
        token: auth.accessToken,
        body: JSON.stringify({ status }),
      });
      await loadQueue(auth.accessToken);
      if (label) flash(label);
    } catch (err: any) {
      flash(err?.message || 'Failed to update status', 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdatePayment(
    appointmentId: string,
    feePaid: boolean,
    paidAmount?: number,
    label?: string,
  ) {
    if (!auth) return;
    setPayingId(appointmentId);
    try {
      await apiFetch(API_ENDPOINTS.APPOINTMENTS.PAYMENT(appointmentId), {
        method: 'PATCH',
        token: auth.accessToken,
        body: JSON.stringify({
          feePaid,
          ...(feePaid && paidAmount !== undefined ? { paidAmount } : {}),
        }),
      });
      await loadQueue(auth.accessToken);
      if (label) flash(label);
    } catch (err: any) {
      flash(err?.message || 'Failed to update payment status', 'error');
    } finally {
      setPayingId(null);
    }
  }

  async function handleMoveQueue(index: number, direction: 'up' | 'down' | 'top') {
    if (!auth || !board) return;
    const list = [...board.waiting];
    if (list.length < 2) return;
    const current = list[index];
    if (!current) return;

    let targetIndex = index;
    if (direction === 'up') targetIndex = Math.max(0, index - 1);
    if (direction === 'down') targetIndex = Math.min(list.length - 1, index + 1);
    if (direction === 'top') targetIndex = 0;
    if (targetIndex === index) return;

    list.splice(index, 1);
    list.splice(targetIndex, 0, current);

    setReorderingId(current.id);
    try {
      await apiFetch(API_ENDPOINTS.APPOINTMENTS.REORDER, {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          doctorId: board.doctor.id,
          appointmentDate: board.date,
          orderedIds: list.map((a) => a.id),
        }),
      });
      await loadQueue(auth.accessToken);
      flash(
        direction === 'top'
          ? `Token #${current.tokenNumber} moved to Next Up!`
          : `Queue order updated for Token #${current.tokenNumber}`,
      );
    } catch (err: any) {
      flash(err?.message || 'Failed to reorder queue', 'error');
    } finally {
      setReorderingId(null);
    }
  }

  const validBillItems = billItems.filter((i) => i.name.trim());
  const totalBillAmount = validBillItems.reduce((s, i) => s + Number(i.amount || 0), 0);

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
          <div
            role="status"
            aria-live="polite"
            className={`fixed right-4 bottom-4 left-4 z-50 flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg sm:left-auto sm:max-w-md ${
              toast.type === 'error' ? 'bg-rose-600' : 'bg-emerald-600'
            }`}
          >
            <span>{toast.msg}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToast(null)}
              className="rounded-lg p-0.5 text-white/80 hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {loadError && !board && (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-rose-700">{loadError}</p>
            <button
              type="button"
              onClick={() => auth && loadQueue(auth.accessToken)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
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
                    {board.doctor.name} — Live Queue Board
                  </h1>
                  {board.clinicDoctors && board.clinicDoctors.length > 1 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {board.clinicDoctors.map((doc) => {
                        const active = doc.id === board.doctor.id;
                        return (
                          <button
                            key={doc.id}
                            type="button"
                            onClick={() => {
                              setSelectedDoctorId(doc.id);
                              if (auth) loadQueue(auth.accessToken, doc.id);
                            }}
                            className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                              active
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {doc.name}
                            <span
                              className={`ml-1.5 text-[10px] font-semibold ${
                                active ? 'text-emerald-100' : 'text-slate-500'
                              }`}
                            >
                              {doc.specialty}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => auth && loadQueue(auth.accessToken)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                  <Link
                    href="/clinic/settings"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Staff &amp; Settings
                  </Link>
                  <a
                    href={getClinicBaseUrl(board.clinic)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Public Booking Page
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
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
                            onClick={() => openRxModal(appt)}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
                          >
                            <Camera className="h-4 w-4" />
                            {appt.prescription ? 'Update Rx' : 'Snap / Rx'}
                          </button>

                          <button
                            onClick={() => openBillingModal(appt)}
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
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-700">
                    Waiting Queue
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                      {board.waiting.filter((a) => a.feePaid).length} paid
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">
                      {board.waiting.length} waiting
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  {board.waiting.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                      No patients waiting right now.
                    </p>
                  ) : (
                    board.waiting.map((appt, index) => {
                      const estMins = index * board.doctor.avgConsultMins + board.doctor.delayMinutes;
                      const isPaid = Boolean(appt.feePaid);
                      const isMoving = reorderingId === appt.id;
                      const isPaying = payingId === appt.id;
                      return (
                        <div
                          key={appt.id}
                          className={`rounded-2xl border-2 p-4 transition ${
                            isPaid
                              ? 'border-emerald-500 bg-emerald-50/80'
                              : index === 0
                                ? 'border-slate-300 bg-white'
                                : 'border-slate-200 bg-slate-50/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-lg font-black text-slate-900">
                                #{appt.tokenNumber}
                              </span>
                              {index === 0 && (
                                <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
                                  NEXT UP
                                </span>
                              )}
                              {isPaid ? (
                                <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  PAID{appt.paidAmount ? ` ₹${appt.paidAmount}` : ''}
                                </span>
                              ) : (
                                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                                  UNPAID
                                </span>
                              )}
                              {appt.isWalkIn && (
                                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                  WALK-IN
                                </span>
                              )}
                            </div>

                            {/* Queue reorder buttons */}
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                title="Move Up"
                                onClick={() => handleMoveQueue(index, 'up')}
                                disabled={index === 0 || isMoving || busy}
                                className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                              >
                                {isMoving ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <ArrowUp className="h-3.5 w-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                title="Move Down"
                                onClick={() => handleMoveQueue(index, 'down')}
                                disabled={index === board.waiting.length - 1 || isMoving || busy}
                                className="rounded-lg border border-slate-200 bg-white p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-35"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-1 font-bold text-slate-900">{appt.patientName}</p>
                          <p className="text-xs text-slate-600">
                            +91 {appt.patientPhone} • Est. wait ~{estMins}m • Pos #{index + 1}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {isPaid ? (
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdatePayment(
                                    appt.id,
                                    false,
                                    undefined,
                                    `Token #${appt.tokenNumber} marked Unpaid`,
                                  )
                                }
                                disabled={isPaying || busy}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                              >
                                {isPaying && <Loader2 className="h-3 w-3 animate-spin" />}
                                Mark Unpaid
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setPayAppt(appt);
                                  setPayAmount(String(board.doctor.consultationFee));
                                }}
                                disabled={isPaying || busy}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                              >
                                <IndianRupee className="h-3 w-3" />
                                Mark Paid
                              </button>
                            )}
                            {index > 0 && isPaid && (
                              <button
                                type="button"
                                onClick={() => handleMoveQueue(index, 'top')}
                                disabled={isMoving || busy}
                                className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                              >
                                Move Next Up
                              </button>
                            )}
                            {appt.status === 'BOOKED' && (
                              <button
                                onClick={() =>
                                  handleStatusChange(
                                    appt.id,
                                    'CHECKED_IN',
                                    `Token #${appt.tokenNumber} checked in`,
                                  )
                                }
                                disabled={busy}
                                className="rounded-lg bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-sky-800 hover:bg-sky-200"
                              >
                                Check In
                              </button>
                            )}
                            <button
                              onClick={() => setNoShowAppt(appt)}
                              disabled={busy}
                              className="rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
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
                      );
                    })
                  )}
                </div>

                {/* No-Show / Skipped list with Restore option */}
                {board.noShow && board.noShow.length > 0 && (
                  <div className="mt-5 border-t border-slate-200 pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      No-Show ({board.noShow.length})
                    </h3>
                    <div className="mt-2 space-y-2">
                      {board.noShow.map((appt) => (
                        <div
                          key={appt.id}
                          className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-700">#{appt.tokenNumber}</span>{' '}
                            <span className="text-slate-600">{appt.patientName}</span>
                          </div>
                          <button
                            onClick={() =>
                              handleStatusChange(
                                appt.id,
                                'CHECKED_IN',
                                `Restored Token #${appt.tokenNumber} to Waiting Queue`,
                              )
                            }
                            disabled={busy}
                            className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 shadow-xs hover:bg-emerald-50"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Restore
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                              onClick={() => openBillingModal(appt)}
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
                              onClick={() => openRxModal(appt)}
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

      {/* Mark Paid / Registration Fee Modal */}
      {payAppt && board && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  Confirm Payment — #{payAppt.tokenNumber}
                </h3>
                <p className="text-xs text-slate-600">{payAppt.patientName}</p>
              </div>
              <button
                onClick={() => setPayAppt(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setPayAmount(String(board.doctor.consultationFee))}
                className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Full Fee ₹{board.doctor.consultationFee}
              </button>
              <button
                type="button"
                onClick={() => setPayAmount('100')}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Min Reg ₹100
              </button>
              <button
                type="button"
                onClick={() => setPayAmount('200')}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Min Reg ₹200
              </button>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700">
                Amount Received at Reception (₹)
              </label>
              <input
                type="number"
                min={0}
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                placeholder="e.g. 100 or 500"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPayAppt(null)}
                className="rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={payingId === payAppt.id}
                onClick={async () => {
                  const target = payAppt;
                  const amt = Number(payAmount) || 0;
                  setPayAppt(null);
                  await handleUpdatePayment(
                    target.id,
                    true,
                    amt,
                    `Token #${target.tokenNumber} marked PAID (₹${amt})`,
                  );
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                Confirm Paid
              </button>
            </div>
          </div>
        </div>
      )}

      {/* No-Show Confirmation Modal */}
      {noShowAppt && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <button
                onClick={() => setNoShowAppt(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3 className="mt-4 text-lg font-extrabold text-slate-900">
              Mark Token #{noShowAppt.tokenNumber} as No-Show?
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              <strong className="text-slate-900">{noShowAppt.patientName}</strong> (+91{' '}
              {noShowAppt.patientPhone}) will be removed from the active waiting queue and live
              patient wait times will update immediately.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              If they arrive later, you can restore them from the No-Show list below the queue.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setNoShowAppt(null)}
                className="rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const target = noShowAppt;
                  setNoShowAppt(null);
                  await handleStatusChange(
                    target.id,
                    'NO_SHOW',
                    `Token #${target.tokenNumber} (${target.patientName}) marked as No-Show`,
                  );
                }}
                className="rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                Confirm No-Show
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Walk-In Modal */}
      {showWalkIn && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4">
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
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {busy ? 'Issuing Token...' : 'Issue Walk-In Token'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 1-Click Billing Modal with Receipt Preview */}
      {billingAppt && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {billStep === 'edit' ? 'Create Bill' : 'Preview Receipt'} — #{billingAppt.tokenNumber}
              </h3>
              <button
                onClick={() => {
                  setBillingAppt(null);
                  setBillStep('edit');
                }}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {billStep === 'edit' ? (
              <div className="mt-4 space-y-4">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setBillItems([
                        { name: 'Consultation Fee', amount: board?.doctor.consultationFee || 500 },
                      ])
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
                    onClick={() =>
                      setBillItems([...billItems, { name: 'Procedure / Dressing', amount: 300 }])
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Item
                  </button>
                </div>

                <div className="space-y-2">
                  {billItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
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
                      {billItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setBillItems(billItems.filter((_, i) => i !== idx))}
                          className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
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
                  type="button"
                  disabled={validBillItems.length === 0}
                  onClick={() => setBillStep('preview')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  <Eye className="h-4 w-4" />
                  Preview ₹{totalBillAmount} Receipt
                </button>
              </div>
            ) : (() => {
              const billBranding = mergeBranding(board?.clinic.branding);
              const billPrimary = billBranding.primaryColor || '#059669';
              const fullClinicAddress = [
                board?.clinic.address,
                board?.clinic.locality,
                board?.clinic.city,
              ]
                .filter(Boolean)
                .join(', ');

              return (
              <div className="mt-4 space-y-4">
                {/* Proper A5 Invoice / Letterhead Preview */}
                <div
                  className="overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm"
                  style={
                    billBranding.billBackgroundUrl
                      ? {
                          backgroundImage: `url(${billBranding.billBackgroundUrl})`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : undefined
                  }
                >
                  <div
                    className={`p-5 text-sm ${
                      billBranding.billBackgroundUrl ? 'bg-white/85 backdrop-blur-[1px]' : 'bg-white'
                    }`}
                  >
                    {/* Header: Logo + Clinic Name & Full Address */}
                    <div className="flex flex-col items-center border-b border-slate-200 pb-3 text-center">
                      {billBranding.logoUrl && (
                        <img
                          src={billBranding.logoUrl}
                          alt={board?.clinic.name || 'Clinic Logo'}
                          className="mb-2 h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                        />
                      )}
                      <p className="text-base font-extrabold text-slate-900">
                        {board?.clinic.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{fullClinicAddress}</p>
                      {board?.clinic.phone && (
                        <p className="text-[11px] text-slate-500">
                          Phone: +91 {board.clinic.phone}
                        </p>
                      )}
                      <span
                        className="mt-2 inline-block rounded-full px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                        style={{ backgroundColor: billPrimary }}
                      >
                        Payment Receipt • {paymentMode}
                      </span>
                    </div>

                    {/* Invoice Metadata Grid */}
                    <div className="mt-3 grid grid-cols-2 gap-3 text-[11px]">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Patient Details
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-slate-900">
                          {billingAppt.patientName}
                        </p>
                        <p className="text-slate-600">+91 {billingAppt.patientPhone}</p>
                        <p className="mt-0.5 font-medium text-slate-700">{board?.doctor.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Receipt Details
                        </p>
                        <p className="mt-0.5 font-semibold text-slate-800">
                          Token #{billingAppt.tokenNumber}
                        </p>
                        <p className="text-slate-600">{board?.date}</p>
                        <p className="mt-0.5 font-bold" style={{ color: billPrimary }}>
                          Paid via {paymentMode}
                        </p>
                      </div>
                    </div>

                    {/* Line Item Table */}
                    <div className="mt-4 overflow-hidden rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-[10px] font-bold uppercase text-slate-500">
                          <tr>
                            <th className="px-3 py-2">#</th>
                            <th className="px-3 py-2">Description</th>
                            <th className="px-3 py-2 text-right">Amount</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white/90">
                          {validBillItems.map((item, idx) => (
                            <tr key={idx}>
                              <td className="px-3 py-2 text-slate-400">{idx + 1}</td>
                              <td className="px-3 py-2 font-medium text-slate-800">{item.name}</td>
                              <td className="px-3 py-2 text-right font-semibold text-slate-900">
                                ₹{item.amount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Total Bar */}
                    <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-extrabold text-white">
                      <span>TOTAL PAID</span>
                      <span>₹{totalBillAmount}</span>
                    </div>

                    <p className="mt-3 text-center text-[10px] text-slate-500">
                      Computer-generated receipt • Powered by Illajwala
                    </p>
                  </div>
                </div>

                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  Confirming generates the PDF receipt (with logo, address &amp; background) and
                  sends it on WhatsApp to <strong>+91 {billingAppt.patientPhone}</strong>.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBillStep('edit')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleCreateBill}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {busy ? 'Generating PDF...' : 'Confirm & Send'}
                  </button>
                </div>
              </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Hybrid Rx Modal with Preview Before Sending */}
      {rxAppt && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-3 pb-8 sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">
                {rxStep === 'edit' ? 'Prescription' : 'Preview Prescription'} — #{rxAppt.tokenNumber}
              </h3>
              <button
                onClick={() => {
                  setRxAppt(null);
                  setRxStep('edit');
                }}
                className="text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {rxStep === 'edit' ? (
              <>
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

                <div className="mt-4 space-y-3">
                  {rxMode === 'photo' ? (
                    <>
                      <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-sky-300 bg-sky-50/50 p-4 text-center hover:bg-sky-50">
                        {rxPreviewUrl ? (
                          <img
                            src={rxPreviewUrl}
                            alt="Prescription preview"
                            className="max-h-48 w-full rounded-xl object-contain bg-white"
                          />
                        ) : (
                          <Camera className="h-8 w-8 text-sky-600" />
                        )}
                        <span className="mt-2 text-sm font-bold text-slate-800">
                          {rxFile ? `${rxFile.name} (tap to change)` : 'Tap to Snap or Upload Rx Pad Photo'}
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
                        placeholder={
                          'Medicines (one per line: Name | Dosage | Days)\nParacetamol 650 | 1-0-1 | 3 days'
                        }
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
                    type="button"
                    disabled={rxMode === 'photo' ? !rxFile : !rxDiagnosis.trim() && !rxMedsText.trim()}
                    onClick={() => setRxStep('preview')}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <Eye className="h-4 w-4" />
                    Preview Prescription
                  </button>
                </div>
              </>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-xs">
                    <span className="font-bold text-slate-900">
                      {rxAppt.patientName} (#{rxAppt.tokenNumber})
                    </span>
                    <span className="text-slate-500">{board?.doctor.name}</span>
                  </div>

                  {rxMode === 'photo' && rxPreviewUrl ? (
                    <div className="mt-3">
                      <img
                        src={rxPreviewUrl}
                        alt="Rx upload preview"
                        className="max-h-64 w-full rounded-xl border border-slate-200 bg-white object-contain"
                      />
                      {rxNotes.trim() && (
                        <p className="mt-2 text-xs text-slate-700">
                          <strong>Notes:</strong> {rxNotes}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2 text-xs">
                      {rxDiagnosis.trim() && (
                        <p className="text-slate-800">
                          <strong>Diagnosis:</strong> {rxDiagnosis}
                        </p>
                      )}
                      {parseDigitalMeds().length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                          <p className="font-bold text-slate-700">Medicines</p>
                          <ul className="mt-1 space-y-1">
                            {parseDigitalMeds().map((m, idx) => (
                              <li key={idx} className="flex justify-between text-slate-700">
                                <span className="font-semibold">{m.name}</span>
                                <span>
                                  {m.dosage} • {m.duration}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {rxNotes.trim() && (
                        <p className="text-slate-700">
                          <strong>Advice:</strong> {rxNotes}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-900">
                  Confirming will save this prescription and send the summary on WhatsApp to{' '}
                  <strong>+91 {rxAppt.patientPhone}</strong>.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRxStep('edit')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Edit
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSaveRx}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 text-sm font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                  >
                    <Send className="h-4 w-4" />
                    {busy ? 'Sending...' : 'Confirm & Send Rx'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
