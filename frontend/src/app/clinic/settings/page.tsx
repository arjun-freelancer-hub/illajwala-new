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
import { ClinicBranding, getClinicBaseUrl } from '@/lib/domain';
import {
  ArrowLeft,
  ExternalLink,
  Globe,
  LogOut,
  MapPin,
  Palette,
  Users,
} from 'lucide-react';

type ClinicSettingsTab = 'staff' | 'profile' | 'domain' | 'branding';

const TABS: {
  id: ClinicSettingsTab;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof Users;
}[] = [
  {
    id: 'staff',
    label: 'Counter Staff',
    shortLabel: 'Staff',
    description: 'Manage receptionist and counter logins for your queue desk.',
    icon: Users,
  },
  {
    id: 'profile',
    label: 'Clinic Info',
    shortLabel: 'Info',
    description: 'Address, phone number, and timings shown on bills and your public page.',
    icon: MapPin,
  },
  {
    id: 'domain',
    label: 'Domain & URLs',
    shortLabel: 'Domain',
    description: 'Shareable booking links, counter login URL, and custom domain DNS setup.',
    icon: Globe,
  },
  {
    id: 'branding',
    label: 'Design & Bills',
    shortLabel: 'Design',
    description: 'Theme colors, hero layout, logo, banner, and A5 bill letterhead background.',
    icon: Palette,
  },
];

function parseTabParam(raw: string | null): ClinicSettingsTab {
  if (raw === 'staff' || raw === 'profile' || raw === 'domain' || raw === 'branding') {
    return raw;
  }
  return 'staff';
}

export default function ClinicSettingsPage() {
  const router = useRouter();
  const [auth, setLocalAuth] = useState<StoredAuth | null>(null);
  const [clinic, setClinic] = useState<ClinicDomainAndBrandingData | null>(null);
  const [activeTab, setActiveTab] = useState<ClinicSettingsTab>('staff');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadSettings(token: string) {
    try {
      const data = await apiFetch<ClinicDomainAndBrandingData>(API_ENDPOINTS.CLINICS.ME_SETTINGS, {
        token,
      });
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
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setActiveTab(parseTabParam(params.get('tab')));
    }
    const saved = getAuth('staff');
    if (!saved) {
      router.push('/clinic/login');
      return;
    }
    setLocalAuth(saved);
    loadSettings(saved.accessToken);
  }, []);

  function selectTab(tab: ClinicSettingsTab) {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  }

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

  const currentTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      {/* Clean single-row sticky top bar */}
      <header
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:h-16">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/clinic"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back to Queue</span>
              <span className="sm:hidden">Queue</span>
            </Link>
            <span className="hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <span className="truncate text-sm font-bold text-slate-900 sm:text-base">
              {clinic ? clinic.name : 'Clinic Settings'}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {clinic && (
              <a
                href={getClinicBaseUrl(clinic)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100"
              >
                <span className="hidden sm:inline">Live Site</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                clearAuth('staff');
                router.push('/clinic/login');
              }}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">
        {/* Page Heading */}
        <div className="mb-5">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
            Clinic Settings
          </h1>
          <p className="mt-1 text-sm text-slate-500">{currentTabMeta.description}</p>
        </div>

        {/* Clean underline tab bar (scrollable on mobile) */}
        <div className="mb-6 border-b border-slate-200">
          <div
            role="tablist"
            aria-label="Clinic settings navigation"
            className="-mb-px flex gap-1 overflow-x-auto sm:gap-6"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => selectTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold whitespace-nowrap transition sm:px-1 sm:text-sm ${
                    isActive
                      ? 'border-emerald-600 text-emerald-700'
                      : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="animate-pulse space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="h-5 w-44 rounded bg-slate-200" />
            <div className="h-10 w-full rounded-xl bg-slate-100" />
            <div className="h-10 w-full rounded-xl bg-slate-100" />
            <div className="h-24 w-full rounded-xl bg-slate-100" />
          </div>
        ) : error || !clinic ? (
          <div className="rounded-2xl border border-rose-200 bg-white p-6 text-center text-sm text-rose-700">
            {error || 'Clinic settings not available'}
          </div>
        ) : activeTab === 'staff' && auth ? (
          <ClinicStaffManager token={auth.accessToken} currentUserId={auth.user.userId} />
        ) : (
          <ClinicSettingsEditor
            clinic={clinic}
            isAdmin={false}
            activeSection={activeTab === 'staff' ? 'profile' : activeTab}
            onSaveDomain={handleSaveDomain}
            onSaveBranding={handleSaveBranding}
            onSaveProfile={handleSaveProfile}
            onUploadAsset={handleUploadAsset}
          />
        )}
      </main>
    </div>
  );
}
