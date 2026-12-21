'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import ClinicAccountsEditor, { EditableDoctor, EditableStaff } from '@/components/ClinicAccountsEditor';
import ClinicSettingsEditor from '@/components/ClinicSettingsEditor';
import { apiFetch, clearAuth, getAuth, StoredAuth } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { ClinicBranding, ROOT_DOMAIN, getClinicBaseUrl } from '@/lib/domain';
import {
  BadgeCheck,
  Building2,
  ExternalLink,
  Globe,
  Loader2,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';

interface AdminStats {
  totalClinics: number;
  verifiedClinics: number;
  totalDoctors: number;
  todayAppointments: number;
  whatsappUsed: number;
  whatsappQuota: number;
}

interface AdminClinic {
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  customDomainVerified?: boolean;
  branding?: Partial<ClinicBranding> | null;
  locality: string;
  city: string;
  address?: string;
  phone?: string | null;
  timings?: string;
  isVerified: boolean;
  isActive: boolean;
  whatsappUsed: number;
  whatsappQuota: number;
  doctors: EditableDoctor[];
  staff: EditableStaff[];
  _count: { appointments: number; invoices: number };
}

interface WhatsAppLogItem {
  id: string;
  recipient: string;
  templateName: string;
  status: string;
  messageId?: string | null;
  errorMessage?: string | null;
  retryCount: number;
  createdAt: string;
  clinic: { name: string; slug: string };
}

export default function SuperAdminConsolePage() {
  const router = useRouter();
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [clinics, setClinics] = useState<AdminClinic[]>([]);
  const [logs, setLogs] = useState<WhatsAppLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
  const [togglingVerifyId, setTogglingVerifyId] = useState<string | null>(null);
  const [togglingActiveId, setTogglingActiveId] = useState<string | null>(null);
  const [retryingLogId, setRetryingLogId] = useState<string | null>(null);

  // Onboarding form
  const [showForm, setShowForm] = useState(false);
  const [creatingClinic, setCreatingClinic] = useState(false);
  const [editingClinic, setEditingClinic] = useState<AdminClinic | null>(null);
  const [accountsClinic, setAccountsClinic] = useState<AdminClinic | null>(null);
  const [clinicName, setClinicName] = useState('');
  const [slug, setSlug] = useState('');
  const [locality, setLocality] = useState('');
  const [address, setAddress] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [doctorPhone, setDoctorPhone] = useState('');
  const [doctorPassword, setDoctorPassword] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [qualification, setQualification] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [consultationFee, setConsultationFee] = useState('');
  const [receptionistName, setReceptionistName] = useState('');
  const [receptionistPhone, setReceptionistPhone] = useState('');
  const [receptionistPassword, setReceptionistPassword] = useState('');

  function flash(msg: string, type: 'success' | 'error' = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (editingClinic) setEditingClinic(null);
      else if (accountsClinic) setAccountsClinic(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editingClinic, accountsClinic]);

  async function loadAll(token: string) {
    try {
      const [s, c, l] = await Promise.all([
        apiFetch<AdminStats>(API_ENDPOINTS.ADMIN.STATS, { token }),
        apiFetch<AdminClinic[]>(API_ENDPOINTS.ADMIN.CLINICS, { token }),
        apiFetch<WhatsAppLogItem[]>(API_ENDPOINTS.ADMIN.WHATSAPP_LOGS, { token }),
      ]);
      setStats(s);
      setClinics(c);
      setLogs(l);
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('unauthorized') || err?.message?.toLowerCase().includes('forbidden')) {
        clearAuth('admin');
        router.replace('/admin/login');
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = getAuth('admin');
    if (!saved) {
      router.replace('/admin/login');
      return;
    }
    setLocalAuth(saved);
    loadAll(saved.accessToken);
  }, []);

  async function handleOnboard(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || creatingClinic) return;
    setCreatingClinic(true);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.CLINICS, {
        method: 'POST',
        token: auth.accessToken,
        body: JSON.stringify({
          clinicName,
          slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
          locality,
          city: 'Patna',
          address,
          doctorName,
          doctorPhone,
          doctorPassword,
          specialty,
          qualification,
          registrationNo,
          consultationFee: Number(consultationFee),
          receptionistName,
          receptionistPhone,
          receptionistPassword,
        }),
      });
      setShowForm(false);
      setClinicName('');
      setSlug('');
      setLocality('');
      setAddress('');
      setDoctorName('');
      setDoctorPhone('');
      setDoctorPassword('');
      setSpecialty('');
      setQualification('');
      setRegistrationNo('');
      setConsultationFee('');
      setReceptionistName('');
      setReceptionistPhone('');
      setReceptionistPassword('');
      await loadAll(auth.accessToken);
      flash('New Patna clinic onboarded!');
    } catch (err: any) {
      flash(err?.message || 'Onboarding failed', 'error');
    } finally {
      setCreatingClinic(false);
    }
  }

  async function handleToggleVerify(id: string) {
    if (!auth || togglingVerifyId) return;
    setTogglingVerifyId(id);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.VERIFY_CLINIC(id), { method: 'PATCH', token: auth.accessToken });
      await loadAll(auth.accessToken);
    } catch (err: any) {
      flash(err?.message || 'Failed to update verification status', 'error');
    } finally {
      setTogglingVerifyId(null);
    }
  }

  async function handleToggleActive(id: string) {
    if (!auth || togglingActiveId) return;
    setTogglingActiveId(id);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.TOGGLE_CLINIC_ACTIVE(id), { method: 'PATCH', token: auth.accessToken });
      await loadAll(auth.accessToken);
    } catch (err: any) {
      flash(err?.message || 'Failed to update clinic status', 'error');
    } finally {
      setTogglingActiveId(null);
    }
  }

  async function handleRetryLog(id: string) {
    if (!auth || retryingLogId) return;
    setRetryingLogId(id);
    try {
      await apiFetch(API_ENDPOINTS.ADMIN.RETRY_WHATSAPP_LOG(id), { method: 'POST', token: auth.accessToken });
      await loadAll(auth.accessToken);
      flash('Retried WhatsApp message');
    } catch (err: any) {
      flash(err?.message || 'Failed to retry WhatsApp message', 'error');
    } finally {
      setRetryingLogId(null);
    }
  }

  if (!auth) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-500">
          Checking admin session...
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8">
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

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Illajwala Super Admin</h1>
            <p className="text-sm text-slate-600">
              Multi-tenant onboarding, verification, and WhatsApp credit monitoring.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowForm(!showForm)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Onboard New Clinic
            </button>
            <button
              onClick={() => {
                clearAuth('admin');
                router.push('/admin/login');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>

        {/* Stats */}
        {stats && (
          <div className="mt-6 grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-500">Total Clinics</span>
              <p className="mt-1 text-3xl font-black text-slate-900">{stats.totalClinics}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-500">Verified Active</span>
              <p className="mt-1 text-3xl font-black text-emerald-600">{stats.verifiedClinics}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-500">Today&rsquo;s Tokens</span>
              <p className="mt-1 text-3xl font-black text-sky-600">{stats.todayAppointments}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-semibold text-slate-500">WhatsApp Usage</span>
              <p className="mt-1 text-3xl font-black text-slate-900">
                {stats.whatsappUsed} <span className="text-sm font-normal text-slate-400">/ {stats.whatsappQuota}</span>
              </p>
            </div>
          </div>
        )}

        {/* Onboarding Form */}
        {showForm && (
          <form
            onSubmit={handleOnboard}
            className="mt-6 rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-extrabold text-slate-900">
              Onboard Clinic + Doctor + Receptionist
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <input
                required
                placeholder="Clinic Name (e.g. Boring Road Health)"
                value={clinicName}
                onChange={(e) => {
                  setClinicName(e.target.value);
                  if (!slug) {
                    setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                  }
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="URL Slug (e.g. boring-road-health)"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Locality (e.g. Boring Road)"
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Full Clinic Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <input
                required
                placeholder="Doctor Name"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                maxLength={10}
                placeholder="Doctor 10-digit Phone"
                value={doctorPhone}
                onChange={(e) => setDoctorPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Doctor Password"
                value={doctorPassword}
                onChange={(e) => setDoctorPassword(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />

              <input
                required
                placeholder="Specialty (e.g. General Physician)"
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Qualification (e.g. MBBS, MD)"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="flex gap-2">
                <input
                  required
                  placeholder="Reg No (e.g. BMC-12345)"
                  value={registrationNo}
                  onChange={(e) => setRegistrationNo(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  required
                  type="number"
                  min={0}
                  placeholder="Fee (e.g. 500)"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(e.target.value)}
                  className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <input
                required
                placeholder="Receptionist Name"
                value={receptionistName}
                onChange={(e) => setReceptionistName(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                maxLength={10}
                placeholder="Receptionist 10-digit Phone"
                value={receptionistPhone}
                onChange={(e) => setReceptionistPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                placeholder="Receptionist Password"
                value={receptionistPassword}
                onChange={(e) => setReceptionistPassword(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={creatingClinic}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {creatingClinic && <Loader2 className="h-4 w-4 animate-spin" />}
              {creatingClinic ? 'Creating Clinic & Credentials...' : 'Create Clinic & Credentials'}
            </button>
          </form>
        )}

        {/* Clinics Table */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Building2 className="h-5 w-5 text-emerald-600" />
            Onboarded Clinics
          </h2>

          {loading ? (
            <p className="mt-4 text-sm text-slate-500">Loading clinics...</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Clinic & Slug</th>
                    <th className="py-2 pr-4">Doctor</th>
                    <th className="py-2 pr-4">Appointments</th>
                    <th className="py-2 pr-4">WhatsApp</th>
                    <th className="py-2 pr-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clinics.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4">
                        <p className="font-bold text-slate-900">{c.name}</p>
                        <a
                          href={getClinicBaseUrl(c)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                        >
                          {c.customDomain && c.customDomainVerified
                            ? c.customDomain
                            : `${c.slug}.${ROOT_DOMAIN}`}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        {c.customDomain && !c.customDomainVerified && (
                          <p className="text-[10px] font-semibold text-amber-700">
                            Pending DNS: {c.customDomain}
                          </p>
                        )}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-700">
                        {c.doctors.map((d) => (
                          <div key={d.id}>
                            {d.user.name} • {d.specialty} (₹{d.consultationFee})
                          </div>
                        ))}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {c._count.appointments} tokens • {c._count.invoices} bills
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600">
                        {c.whatsappUsed} / {c.whatsappQuota}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => setAccountsClinic(c)}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
                          >
                            <Users className="h-3 w-3" />
                            Doctors &amp; Staff
                          </button>
                          <button
                            onClick={() => setEditingClinic(c)}
                            className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-800"
                          >
                            <Globe className="h-3 w-3" />
                            Domain &amp; Design
                          </button>
                          <button
                            onClick={() => handleToggleVerify(c.id)}
                            disabled={togglingVerifyId === c.id}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-60 ${
                              c.isVerified
                                ? 'bg-sky-100 text-sky-800 hover:bg-sky-200'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {togglingVerifyId === c.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <BadgeCheck className="h-3 w-3" />
                            )}
                            {togglingVerifyId === c.id
                              ? 'Updating...'
                              : c.isVerified
                                ? 'Verified'
                                : 'Unverified'}
                          </button>
                          <button
                            onClick={() => handleToggleActive(c.id)}
                            disabled={togglingActiveId === c.id}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-60 ${
                              c.isActive
                                ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                : 'bg-rose-100 text-rose-800 hover:bg-rose-200'
                            }`}
                          >
                            {togglingActiveId === c.id && (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            )}
                            {togglingActiveId === c.id
                              ? 'Updating...'
                              : c.isActive
                                ? 'Active'
                                : 'Paused'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* WhatsApp Delivery Logs */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <MessageSquare className="h-5 w-5 text-emerald-600" />
            WhatsApp Delivery Logs
          </h2>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-slate-200 uppercase text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Clinic</th>
                  <th className="py-2 pr-4">Recipient</th>
                  <th className="py-2 pr-4">Template</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      No WhatsApp dispatches logged yet. Book a token or complete a visit to test.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 pr-4 font-semibold">{log.clinic.name}</td>
                      <td className="py-2.5 pr-4">{log.recipient}</td>
                      <td className="py-2.5 pr-4 font-mono">{log.templateName}</td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 font-bold ${
                            log.status === 'SENT'
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.status === 'MOCK_SENT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4">
                        {log.status === 'FAILED' && (
                          <button
                            onClick={() => handleRetryLog(log.id)}
                            disabled={retryingLogId === log.id}
                            className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                          >
                            {retryingLogId === log.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <RefreshCw className="h-3 w-3" />
                            )}
                            {retryingLogId === log.id ? 'Retrying...' : 'Retry'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Admin Domain & Branding Modal */}
      {editingClinic && auth && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:py-10">
          <div className="w-full max-w-3xl rounded-3xl bg-slate-50 p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{editingClinic.name}</h2>
                <p className="text-xs text-slate-500">
                  Manage subdomain, custom domain DNS verification, and landing page theme.
                </p>
              </div>
              <button
                onClick={() => setEditingClinic(null)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ClinicSettingsEditor
              clinic={editingClinic}
              isAdmin={true}
              onSaveDomain={async (payload) => {
                await apiFetch(API_ENDPOINTS.ADMIN.CLINIC_DOMAIN(editingClinic.id), {
                  method: 'PATCH',
                  token: auth.accessToken,
                  body: JSON.stringify(payload),
                });
                await loadAll(auth.accessToken);
              }}
              onSaveBranding={async (payload) => {
                await apiFetch(API_ENDPOINTS.ADMIN.CLINIC_BRANDING(editingClinic.id), {
                  method: 'PATCH',
                  token: auth.accessToken,
                  body: JSON.stringify(payload),
                });
                await loadAll(auth.accessToken);
              }}
              onSaveProfile={async (payload) => {
                await apiFetch(API_ENDPOINTS.ADMIN.CLINIC_PROFILE(editingClinic.id), {
                  method: 'PATCH',
                  token: auth.accessToken,
                  body: JSON.stringify(payload),
                });
                await loadAll(auth.accessToken);
              }}
              onUploadAsset={async (kind, file) => {
                const form = new FormData();
                form.append('file', file);
                const res = await apiFetch<{ url: string }>(
                  API_ENDPOINTS.ADMIN.UPLOAD_CLINIC_ASSET(editingClinic.id, kind),
                  {
                    method: 'POST',
                    token: auth.accessToken,
                    body: form,
                  },
                );
                return res.url;
              }}
            />
          </div>
        </div>
      )}

      {/* Admin Doctors & Staff Accounts Modal */}
      {accountsClinic && auth && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 sm:py-10">
          <div className="w-full max-w-2xl rounded-3xl bg-slate-50 p-5 shadow-2xl sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-900">{accountsClinic.name}</h2>
                <p className="text-xs text-slate-500">
                  Update doctor &amp; receptionist details, login phone numbers, or reset passwords.
                </p>
              </div>
              <button
                onClick={() => setAccountsClinic(null)}
                className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <ClinicAccountsEditor
              clinicId={accountsClinic.id}
              doctors={
                clinics.find((c) => c.id === accountsClinic.id)?.doctors ||
                accountsClinic.doctors
              }
              staff={
                clinics.find((c) => c.id === accountsClinic.id)?.staff ||
                accountsClinic.staff
              }
              token={auth.accessToken}
              onSaved={() => loadAll(auth.accessToken)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
