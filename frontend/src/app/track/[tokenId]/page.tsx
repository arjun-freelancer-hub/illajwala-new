'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { io } from 'socket.io-client';
import Navbar from '@/components/Navbar';
import { API_BASE_URL, apiFetch } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileImage,
  MapPin,
  Radio,
  Receipt,
  RefreshCw,
} from 'lucide-react';

interface TrackerData {
  id: string;
  tokenNumber: number;
  status: string;
  patientName: string;
  appointmentDate: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  avgConsultMins: number;
  delayMinutes: number;
  clinicName: string;
  clinicSlug: string;
  clinicLocality: string;
  clinicAddress: string;
  currentToken: number;
  tokensAhead: number;
  invoice?: {
    invoiceNumber: string;
    amount: number;
    paymentMode: string;
    pdfUrl?: string | null;
  } | null;
  prescription?: {
    imageUrl?: string | null;
    diagnosis?: string | null;
    notes?: string | null;
    medicines?: { name: string; dosage: string; duration: string }[] | null;
  } | null;
}

export default function LiveTokenTrackerPage() {
  const params = useParams<{ tokenId: string }>();
  const tokenId = params?.tokenId || '';

  const [data, setData] = useState<TrackerData | null>(null);
  const [currentToken, setCurrentToken] = useState(0);
  const [delayMinutes, setDelayMinutes] = useState(0);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadTracker() {
    if (!tokenId) return;
    try {
      const res = await apiFetch<TrackerData>(API_ENDPOINTS.APPOINTMENTS.TRACK(tokenId));
      setData(res);
      setCurrentToken(res.currentToken);
      setDelayMinutes(res.delayMinutes);
      setError('');
    } catch (err: any) {
      setError(err?.message || 'Unable to load token');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTracker();
  }, [tokenId]);

  useEffect(() => {
    if (!data) return;

    const socket = io(API_BASE_URL, { transports: ['websocket', 'polling'] });
    const roomKey = `${data.doctorId}_${data.appointmentDate}`;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('joinQueueRoom', roomKey);
    });

    socket.on('disconnect', () => setConnected(false));

    socket.on(
      'queueUpdated',
      (payload: { currentToken: number; delayMinutes: number; totalWaiting: number }) => {
        setCurrentToken(payload.currentToken);
        setDelayMinutes(payload.delayMinutes);
        // Refresh full tracker state so completed status / invoice / prescription also appear live
        loadTracker();
      },
    );

    return () => {
      socket.disconnect();
    };
  }, [data?.doctorId, data?.appointmentDate]);

  // Fallback polling when WebSocket is disconnected and visit is still active
  useEffect(() => {
    if (connected || !data) return;
    if (data.status === 'COMPLETED' || data.status === 'NO_SHOW') return;

    const timer = setInterval(() => {
      loadTracker();
    }, 15000);

    return () => clearInterval(timer);
  }, [connected, data?.status, tokenId]);

  const effectiveAhead =
    data?.status === 'COMPLETED' ||
    data?.status === 'IN_CONSULTATION' ||
    data?.status === 'NO_SHOW'
      ? 0
      : data?.tokensAhead ?? 0;

  const estimatedWait = effectiveAhead * (data?.avgConsultMins || 10) + delayMinutes;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-lg px-4 py-8">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Connecting to live clinic queue...
          </div>
        ) : !data ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
            <h1 className="text-lg font-bold text-slate-900">Token Not Found</h1>
            <p className="mt-1 text-sm text-slate-600">{error}</p>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Live Status Card */}
            <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                  {data.clinicName} • {data.clinicLocality}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    connected
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <Radio className="h-3 w-3" />
                  {connected ? 'Live Sync' : 'Polling'}
                </span>
              </div>

              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Dr. {data.doctorName}</h1>
              <p className="text-sm text-slate-600">
                {data.specialty} • Patient: <span className="font-semibold">{data.patientName}</span>
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-4 text-center">
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <span className="text-[11px] font-semibold uppercase text-slate-500">
                    Your Token
                  </span>
                  <p className="mt-1 text-4xl font-black text-slate-900">#{data.tokenNumber}</p>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-xs">
                  <span className="text-[11px] font-semibold uppercase text-slate-500">
                    Now Serving
                  </span>
                  <p className="mt-1 text-4xl font-black text-emerald-600">
                    {currentToken > 0 ? `#${currentToken}` : 'Soon'}
                  </p>
                </div>
              </div>

              {delayMinutes > 0 && data.status !== 'COMPLETED' && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  Doctor is currently running {delayMinutes} mins behind schedule.
                </div>
              )}

              <div className="mt-5">
                {data.status === 'COMPLETED' ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    Consultation Completed — Thank you for visiting!
                  </div>
                ) : data.status === 'NO_SHOW' ? (
                  <div className="flex items-center justify-center gap-2 rounded-2xl bg-rose-50 p-4 text-center text-sm font-bold text-rose-800">
                    <AlertTriangle className="h-5 w-5 shrink-0" />
                    Marked as No-Show — Please contact the clinic reception desk to re-queue.
                  </div>
                ) : data.status === 'IN_CONSULTATION' ||
                  (currentToken > 0 && currentToken === data.tokenNumber) ? (
                  <div className="rounded-2xl bg-emerald-600 p-4 text-center font-bold text-white shadow-sm">
                    It is your turn! Please proceed to Dr. {data.doctorName}&rsquo;s cabin.
                  </div>
                ) : effectiveAhead <= 3 && currentToken > 0 ? (
                  <div className="rounded-2xl bg-amber-100 p-4 text-center text-sm font-bold text-amber-900">
                    Almost your turn! Only {effectiveAhead} patient(s) ahead. Please reach the
                    clinic waiting area.
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-2xl bg-slate-100 p-4 text-sm text-slate-700">
                    <span>
                      <strong className="text-slate-900">{effectiveAhead} patients</strong> ahead of
                      you
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                      <Clock className="h-4 w-4 text-emerald-600" />~{estimatedWait} mins
                    </span>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {data.clinicAddress}
                </span>
                <button
                  onClick={loadTracker}
                  className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Refresh
                </button>
              </div>
            </div>

            {/* Bill & Prescription Ready Card */}
            {(data.invoice || data.prescription) && (
              <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-bold text-slate-900">Visit Summary & Documents</h2>

                {data.invoice && (
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center gap-3">
                      <Receipt className="h-5 w-5 text-emerald-600" />
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          Bill Paid: ₹{data.invoice.amount} ({data.invoice.paymentMode})
                        </p>
                        <p className="text-xs text-slate-500">{data.invoice.invoiceNumber}</p>
                      </div>
                    </div>
                    {data.invoice.pdfUrl && (
                      <a
                        href={data.invoice.pdfUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PDF Bill
                      </a>
                    )}
                  </div>
                )}

                {data.prescription && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FileImage className="h-5 w-5 text-sky-600" />
                        <span className="text-sm font-bold text-slate-900">Prescription</span>
                      </div>
                      {data.prescription.imageUrl && (
                        <a
                          href={data.prescription.imageUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Download className="h-3.5 w-3.5" />
                          View Rx Photo
                        </a>
                      )}
                    </div>

                    {data.prescription.diagnosis && (
                      <p className="mt-2 text-xs text-slate-700">
                        <strong>Diagnosis:</strong> {data.prescription.diagnosis}
                      </p>
                    )}
                    {data.prescription.notes && (
                      <p className="mt-1 text-xs text-slate-600">{data.prescription.notes}</p>
                    )}
                    {data.prescription.imageUrl && (
                      <img
                        src={data.prescription.imageUrl}
                        alt="Uploaded Prescription"
                        className="mt-3 max-h-64 w-full rounded-xl border border-slate-200 object-contain bg-white"
                      />
                    )}
                  </div>
                )}

                <Link
                  href="/my-visits"
                  className="mt-4 block text-center text-xs font-semibold text-emerald-700 hover:underline"
                >
                  View all your past visits in Patient Health Locker →
                </Link>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
