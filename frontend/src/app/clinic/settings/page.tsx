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

const TABS: { id: ClinicSettingsTab; label: string; shortLabel: string; description: string; icon: typeof Users }[] = [
  {
    id: 'staff',
    label: 'Counter Staff',
    shortLabel: 'Staff',
    description: 'Add, edit, reset passwords, or remove receptionist/counter logins.',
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
      <header
        className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/clinic"
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Back to Queue</span>
              <span className="sm:hidden">Queue</span>
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                {clinic ? clinic.name : 'Clinic Settings'}
              </h1>
              <p className="hidden truncate text-[11px] text-slate-500 sm:block">
                Staff logins, clinic details, domain &amp; page design
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {clinic && (
              <a
                href={getClinicBaseUrl(clinic)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 sm:px-3"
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
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:px-3"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile-friendly horizontal tab bar inside sticky header */}
        <div className="border-t border-slate-100 bg-white">
          <div
            role="tablist"
            aria-label="Clinic settings navigation"
            className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 py-2 sm:gap-2 sm:px-4"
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
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition sm:px-4 ${
                    isActive
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-3 py-5 sm:px-4 sm:py-8">
        <div className="mb-4 sm:mb-5">
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">
            {currentTabMeta.label}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{currentTabMeta.description}</p>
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
