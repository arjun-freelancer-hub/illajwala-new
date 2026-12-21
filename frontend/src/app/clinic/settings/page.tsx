'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import ClinicSettingsEditor, {
  ClinicDomainAndBrandingData,
  ClinicProfilePayload,
} from '@/components/ClinicSettingsEditor';
import ClinicStaffManager from '@/components/ClinicStaffManager';
import { apiFetch, clearAuth, getAuth, StoredAuth } from '@/lib/api';
import { API_ENDPOINTS } from '@/lib/endpoints';
import { ClinicBranding } from '@/lib/domain';
import { ArrowLeft, LogOut } from 'lucide-react';

export default function ClinicSettingsPage() {
  const router = useRouter();
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [clinic, setClinic] = useState<ClinicDomainAndBrandingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSettings(token: string) {
    try {
      const data = await apiFetch<ClinicDomainAndBrandingData>(API_ENDPOINTS.CLINICS.ME_SETTINGS, { token });
      setClinic(data);
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('unauthorized')) {
        clearAuth('staff');
        router.push('/clinic/login');
      } else {
        setError(err?.message || 'Unable to load clinic settings');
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
    loadSettings(saved.accessToken);
  }, []);

  async function handleSaveDomain(payload: {
    slug?: string;
    customDomain: string | null;
    customDomainVerified?: boolean;
  }) {
    if (!auth) return;
    const updated = await apiFetch<ClinicDomainAndBrandingData>(API_ENDPOINTS.CLINICS.ME_DOMAIN, {
      method: 'PATCH',
      token: auth.accessToken,
      body: JSON.stringify({ customDomain: payload.customDomain }),
    });
    setClinic(updated);
  }

  async function handleSaveBranding(payload: ClinicBranding) {
    if (!auth) return;
    const updated = await apiFetch<ClinicDomainAndBrandingData>(API_ENDPOINTS.CLINICS.ME_BRANDING, {
      method: 'PATCH',
      token: auth.accessToken,
      body: JSON.stringify(payload),
    });
    setClinic(updated);
  }

  async function handleSaveProfile(payload: ClinicProfilePayload) {
    if (!auth) return;
    const updated = await apiFetch<ClinicDomainAndBrandingData>(API_ENDPOINTS.CLINICS.ME_PROFILE, {
      method: 'PATCH',
      token: auth.accessToken,
      body: JSON.stringify(payload),
    });
    setClinic(updated);
  }

  async function handleUploadAsset(kind: 'logo' | 'banner' | 'bill-bg', file: File) {
    if (!auth) throw new Error('Not authenticated');
    const form = new FormData();
    form.append('file', file);
    const res = await apiFetch<{ url: string }>(API_ENDPOINTS.CLINICS.ME_UPLOAD_ASSET(kind), {
      method: 'POST',
      token: auth.accessToken,
      body: form,
    });
    return res.url;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              href="/clinic"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Queue
            </Link>
            <div>
              <h1 className="text-sm font-extrabold text-slate-900 sm:text-base">
                {clinic ? `${clinic.name} — Domain & Site Design` : 'Domain & Site Design'}
              </h1>
            </div>
          </div>

          <button
            onClick={() => {
              clearAuth('staff');
              router.push('/clinic/login');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
            Loading domain & landing page settings...
          </div>
        ) : error || !clinic ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center text-sm text-rose-700">
            {error || 'Clinic settings not available'}
          </div>
        ) : (
          <>
            {auth && (
              <ClinicStaffManager token={auth.accessToken} currentUserId={auth.user.userId} />
            )}
            <ClinicSettingsEditor
              clinic={clinic}
              isAdmin={false}
              onSaveDomain={handleSaveDomain}
              onSaveBranding={handleSaveBranding}
              onSaveProfile={handleSaveProfile}
              onUploadAsset={handleUploadAsset}
            />
          </>
        )}
      </main>
    </div>
  );
}
