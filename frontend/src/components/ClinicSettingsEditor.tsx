'use client';

import { useState } from 'react';
import {
  COLOR_PRESETS,
  ClinicBranding,
  ROOT_DOMAIN,
  getClinicBaseUrl,
  mergeBranding,
} from '@/lib/domain';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Palette,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';

export interface ClinicDomainAndBrandingData {
  id: string;
  name: string;
  slug: string;
  locality?: string;
  city?: string;
  address?: string;
  phone?: string | null;
  timings?: string;
  customDomain?: string | null;
  customDomainVerified?: boolean;
  branding?: Partial<ClinicBranding> | null;
}

export interface ClinicProfilePayload {
  name?: string;
  address?: string;
  locality?: string;
  city?: string;
  phone?: string;
  timings?: string;
}

export type SettingsSection = 'domain' | 'profile' | 'branding';

interface Props {
  clinic: ClinicDomainAndBrandingData;
  isAdmin?: boolean;
  /** When provided, only this section is rendered (parent controls tabs). */
  activeSection?: SettingsSection;
  onSaveDomain: (payload: {
    slug?: string;
    customDomain: string | null;
    customDomainVerified?: boolean;
  }) => Promise<void>;
  onSaveBranding: (payload: ClinicBranding) => Promise<void>;
  onSaveProfile?: (payload: ClinicProfilePayload) => Promise<void>;
  onUploadAsset?: (kind: 'logo' | 'banner' | 'bill-bg', file: File) => Promise<string>;
}

export default function ClinicSettingsEditor({
  clinic,
  isAdmin = false,
  activeSection,
  onSaveDomain,
  onSaveBranding,
  onSaveProfile,
  onUploadAsset,
}: Props) {
  const [internalTab, setInternalTab] = useState<SettingsSection>(
    onSaveProfile ? 'profile' : 'domain',
  );
  const currentSection = activeSection ?? internalTab;
  const [slug, setSlug] = useState(clinic.slug);
  const [customDomain, setCustomDomain] = useState(clinic.customDomain || '');
  const [customDomainVerified, setCustomDomainVerified] = useState(
    Boolean(clinic.customDomainVerified),
  );
  const [branding, setBranding] = useState<ClinicBranding>(mergeBranding(clinic.branding));

  const [profileName, setProfileName] = useState(clinic.name || '');
  const [profileAddress, setProfileAddress] = useState(clinic.address || '');
  const [profileLocality, setProfileLocality] = useState(clinic.locality || '');
  const [profileCity, setProfileCity] = useState(clinic.city || 'Patna');
  const [profilePhone, setProfilePhone] = useState(clinic.phone || '');
  const [profileTimings, setProfileTimings] = useState(clinic.timings || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingKind, setUploadingKind] = useState<'logo' | 'banner' | 'bill-bg' | null>(null);

  const [savingDomain, setSavingDomain] = useState(false);
  const [savingBranding, setSavingBranding] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');

  const liveUrl = getClinicBaseUrl({
    slug: slug || clinic.slug,
    customDomain: customDomain || null,
    customDomainVerified,
  });
  const counterUrl = `${liveUrl}/clinic`;

  function copyText(label: string, text: string) {
    navigator.clipboard?.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  }

  async function handleSaveDomain(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingDomain(true);
    try {
      await onSaveDomain({
        ...(isAdmin ? { slug: slug.trim().toLowerCase() } : {}),
        customDomain: customDomain.trim() || null,
        ...(isAdmin ? { customDomainVerified } : {}),
      });
      setMessage('Domain configuration saved!');
    } catch (err: any) {
      setError(err?.message || 'Failed to save domain settings');
    } finally {
      setSavingDomain(false);
    }
  }

  async function handleSaveBranding(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setSavingBranding(true);
    try {
      await onSaveBranding(branding);
      setMessage('Landing page & bill design saved!');
    } catch (err: any) {
      setError(err?.message || 'Failed to save landing page settings');
    } finally {
      setSavingBranding(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!onSaveProfile) return;
    setError('');
    setMessage('');
    setSavingProfile(true);
    try {
      await onSaveProfile({
        name: profileName.trim(),
        address: profileAddress.trim(),
        locality: profileLocality.trim(),
        city: profileCity.trim(),
        phone: profilePhone.trim(),
        timings: profileTimings.trim(),
      });
      setMessage('Clinic address & contact details saved!');
    } catch (err: any) {
      setError(err?.message || 'Failed to save clinic profile');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleAssetUpload(kind: 'logo' | 'banner' | 'bill-bg', file?: File | null) {
    if (!file || !onUploadAsset) return;
    setError('');
    setMessage('');
    setUploadingKind(kind);
    try {
      const url = await onUploadAsset(kind, file);
      if (kind === 'logo') setBranding((b) => ({ ...b, logoUrl: url }));
      if (kind === 'banner') setBranding((b) => ({ ...b, bannerUrl: url }));
      if (kind === 'bill-bg') setBranding((b) => ({ ...b, billBackgroundUrl: url }));
      setMessage('Image uploaded to Cloudflare R2! Click "Save Landing Page & Bill Design" to apply.');
    } catch (err: any) {
      setError(err?.message || 'Image upload failed');
    } finally {
      setUploadingKind(null);
    }
  }

  const showTabs = !activeSection;
  const tabItems: { id: SettingsSection; label: string; icon: typeof Globe }[] = [
    ...(onSaveProfile ? [{ id: 'profile' as const, label: 'Clinic Info', icon: MapPin }] : []),
    { id: 'domain', label: 'Domain & URLs', icon: Globe },
    { id: 'branding', label: 'Design & Bills', icon: Palette },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {showTabs && (
        <div
          role="tablist"
          aria-label="Clinic settings sections"
          className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs"
        >
          {tabItems.map((tab) => {
            const Icon = tab.icon;
            const active = currentSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setInternalTab(tab.id);
                  setMessage('');
                  setError('');
                }}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition sm:text-sm ${
                  active
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {message && (
        <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-xs">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Domain Configuration */}
      {currentSection === 'domain' && (
      <form
        onSubmit={handleSaveDomain}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">Domain Configuration</h2>
          </div>
          <a
            href={liveUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline"
          >
            Open Live Site
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Live URLs */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-[11px] font-bold uppercase text-slate-500">
              Patient Booking Site
            </span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-slate-900">{liveUrl}</span>
              <button
                type="button"
                onClick={() => copyText('site', liveUrl)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100"
              >
                <Copy className="h-3 w-3" />
                {copied === 'site' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="text-[11px] font-bold uppercase text-slate-500">
              Clinic Counter Login
            </span>
            <div className="mt-1 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-slate-900">{counterUrl}</span>
              <button
                type="button"
                onClick={() => copyText('counter', counterUrl)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100"
              >
                <Copy className="h-3 w-3" />
                {copied === 'counter' ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Subdomain ({isAdmin ? 'Editable' : 'Managed by Admin'})
            </label>
            <div className="mt-1 flex rounded-xl border border-slate-300 bg-white overflow-hidden">
              <input
                type="text"
                disabled={!isAdmin}
                value={slug}
                onChange={(e) =>
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))
                }
                className="w-full px-3 py-2 text-sm outline-none disabled:bg-slate-100 disabled:text-slate-500"
              />
              <span className="flex items-center border-l border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-500">
                .{ROOT_DOMAIN}
              </span>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Custom Domain (Optional)
              </label>
              {customDomain && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    customDomainVerified
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {customDomainVerified ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Verified
                    </>
                  ) : (
                    'Pending DNS'
                  )}
                </span>
              )}
            </div>
            <input
              type="text"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="e.g. citycarepatna.com"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {isAdmin && customDomain.trim() && (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={customDomainVerified}
              onChange={(e) => setCustomDomainVerified(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Mark custom domain DNS as verified
          </label>
        )}

        {customDomain.trim() && (
          <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
            <p className="font-bold">DNS Setup Instructions:</p>
            <p className="mt-1">
              Add a <strong>CNAME</strong> record at your domain registrar pointing{' '}
              <code className="rounded bg-white px-1.5 py-0.5 font-mono">{customDomain.trim()}</code>{' '}
              → <code className="rounded bg-white px-1.5 py-0.5 font-mono">cname.vercel-dns.com</code>{' '}
              (or your frontend host), then ask Illajwala Admin to mark it verified.
            </p>
          </div>
        )}

        <button
          type="submit"
          disabled={savingDomain}
          className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
        >
          <Save className="h-4 w-4" />
          {savingDomain ? 'Saving Domain...' : 'Save Domain Settings'}
        </button>
      </form>
      )}

      {/* Clinic Address & Contact (shown on Bills & Public Page) */}
      {currentSection === 'profile' && onSaveProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-extrabold text-slate-900">
              Clinic Address &amp; Contact (Shown on Bills)
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            This address, phone number, and timings appear on every printed &amp; PDF billing
            receipt.
          </p>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Clinic Name</label>
              <input
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Full Address</label>
              <input
                type="text"
                required
                value={profileAddress}
                onChange={(e) => setProfileAddress(e.target.value)}
                placeholder="e.g. 2nd Floor, Alankar Place, Boring Road Crossing"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Locality</label>
              <input
                type="text"
                required
                value={profileLocality}
                onChange={(e) => setProfileLocality(e.target.value)}
                placeholder="e.g. Boring Road"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                required
                value={profileCity}
                onChange={(e) => setProfileCity(e.target.value)}
                placeholder="e.g. Patna"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Timings</label>
              <input
                type="text"
                value={profileTimings}
                onChange={(e) => setProfileTimings(e.target.value)}
                placeholder="e.g. 10:00 AM - 2:00 PM, 5:00 PM - 8:00 PM"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50 sm:w-auto"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {savingProfile ? 'Saving Address...' : 'Save Address & Contact'}
          </button>
        </form>
      )}

      {/* Landing Page Customization */}
      {currentSection === 'branding' && (
      <form
        onSubmit={handleSaveBranding}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Custom Landing Page & Theme Colors
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Customize how your clinic&rsquo;s public booking page looks to patients.
        </p>

        {/* Color Presets */}
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700">Quick Color Themes</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() =>
                  setBranding((b) => ({
                    ...b,
                    primaryColor: preset.primaryColor,
                    accentColor: preset.accentColor,
                    backgroundColor: preset.backgroundColor,
                  }))
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white shadow-xs"
                  style={{ backgroundColor: preset.primaryColor }}
                />
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Hex Colors */}
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Primary Color</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={branding.primaryColor}
                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                value={branding.primaryColor}
                onChange={(e) => setBranding({ ...branding, primaryColor: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Accent Color</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={branding.accentColor}
                onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                value={branding.accentColor}
                onChange={(e) => setBranding({ ...branding, accentColor: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Background Color</label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="color"
                value={branding.backgroundColor}
                onChange={(e) => setBranding({ ...branding, backgroundColor: e.target.value })}
                className="h-10 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
              />
              <input
                type="text"
                value={branding.backgroundColor}
                onChange={(e) => setBranding({ ...branding, backgroundColor: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Layout Selector */}
        <div className="mt-4">
          <label className="block text-xs font-semibold text-slate-700">Layout Style</label>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(['classic', 'modern', 'minimal'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => setBranding({ ...branding, layoutStyle: style })}
                className={`rounded-xl border px-3 py-2.5 text-xs font-bold capitalize transition ${
                  branding.layoutStyle === style
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>

        {/* Copy & Images */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Custom Hero Heading
            </label>
            <input
              type="text"
              value={branding.heroTitle}
              onChange={(e) => setBranding({ ...branding, heroTitle: e.target.value })}
              placeholder={clinic.name}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Top Announcement Banner (Optional)
            </label>
            <input
              type="text"
              value={branding.announcement}
              onChange={(e) => setBranding({ ...branding, announcement: e.target.value })}
              placeholder="e.g. Sunday morning camp 9 AM - 12 PM"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Hero Subtitle</label>
            <input
              type="text"
              value={branding.heroSubtitle}
              onChange={(e) => setBranding({ ...branding, heroSubtitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              About Our Clinic (Optional)
            </label>
            <textarea
              rows={3}
              value={branding.aboutText}
              onChange={(e) => setBranding({ ...branding, aboutText: e.target.value })}
              placeholder="Tell patients about your clinic, experience, specialties, and facilities..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          {/* Logo Upload */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">Clinic Logo</label>
              {branding.logoUrl && (
                <button
                  type="button"
                  onClick={() => setBranding({ ...branding, logoUrl: '' })}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center gap-3">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt="Clinic logo"
                  className="h-12 w-12 rounded-xl border border-slate-200 bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-[10px] font-bold text-slate-400">
                  LOGO
                </div>
              )}
              {onUploadAsset && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingKind === 'logo' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingKind === 'logo' ? 'Uploading...' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleAssetUpload('logo', e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <input
              type="url"
              value={branding.logoUrl}
              onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
              placeholder="Or paste https://assets.illajwala.com/logo.png"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          {/* Banner Upload */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-slate-700">
                Landing Page Banner (Optional)
              </label>
              {branding.bannerUrl && (
                <button
                  type="button"
                  onClick={() => setBranding({ ...branding, bannerUrl: '' })}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              )}
            </div>
            <div className="mt-2 flex items-center gap-3">
              {branding.bannerUrl && (
                <img
                  src={branding.bannerUrl}
                  alt="Clinic banner"
                  className="h-12 w-20 rounded-xl border border-slate-200 bg-white object-cover"
                />
              )}
              {onUploadAsset && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingKind === 'banner' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  {uploadingKind === 'banner' ? 'Uploading...' : 'Upload Banner'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleAssetUpload('banner', e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <input
              type="url"
              value={branding.bannerUrl}
              onChange={(e) => setBranding({ ...branding, bannerUrl: e.target.value })}
              placeholder="Or paste https://assets.illajwala.com/banner.jpg"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
          </div>

          {/* Bill Background / Letterhead Upload */}
          <div className="sm:col-span-2 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-800">
                  Bill Background / Letterhead Image (A5 Receipt)
                </label>
                <p className="text-[11px] text-slate-600">
                  Upload your clinic&rsquo;s printed letterhead or background image — all bill
                  fields will be overlaid cleanly on top of it.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {branding.billBackgroundUrl && (
                  <button
                    type="button"
                    onClick={() => setBranding({ ...branding, billBackgroundUrl: '' })}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
                {onUploadAsset && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700">
                    {uploadingKind === 'bill-bg' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploadingKind === 'bill-bg' ? 'Uploading...' : 'Upload Bill Background'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAssetUpload('bill-bg', e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>
            <input
              type="url"
              value={branding.billBackgroundUrl}
              onChange={(e) => setBranding({ ...branding, billBackgroundUrl: e.target.value })}
              placeholder="Or paste https://assets.illajwala.com/letterhead.png"
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
            {branding.billBackgroundUrl && (
              <div
                className="relative mt-3 overflow-hidden rounded-xl border border-slate-300 p-4"
                style={{
                  backgroundImage: `url(${branding.billBackgroundUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                }}
              >
                <div className="rounded-lg bg-white/85 p-3 text-center text-[11px] text-slate-700 backdrop-blur-[1px]">
                  <p className="font-extrabold text-slate-900">
                    {profileName || clinic.name} — Bill Background Preview
                  </p>
                  <p className="text-slate-600">
                    {profileAddress || clinic.address || 'Clinic address will appear here'}
                  </p>
                  <p className="mt-1 font-semibold text-emerald-700">
                    Receipt fields overlay clearly on top of your background
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Toggles */}
        <div className="mt-4 flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={branding.showTimings}
              onChange={(e) => setBranding({ ...branding, showTimings: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            Show Timings
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={branding.showAddress}
              onChange={(e) => setBranding({ ...branding, showAddress: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            Show Address
          </label>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={branding.showQrStandee}
              onChange={(e) => setBranding({ ...branding, showQrStandee: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300"
            />
            Show QR Standee Button
          </label>
        </div>

        {/* Live Mini Preview */}
        <div
          className="mt-5 overflow-hidden rounded-2xl border border-slate-200 p-4"
          style={{ backgroundColor: branding.backgroundColor }}
        >
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Live Theme Preview ({branding.layoutStyle})
          </p>
          {branding.announcement && (
            <div
              className="mb-2 rounded-lg px-3 py-1 text-center text-[11px] font-semibold text-white"
              style={{ backgroundColor: branding.accentColor }}
            >
              {branding.announcement}
            </div>
          )}
          <div
            className={`rounded-xl p-4 ${
              branding.layoutStyle === 'modern'
                ? 'text-white'
                : 'border border-slate-200 bg-white text-slate-900'
            }`}
            style={
              branding.layoutStyle === 'modern'
                ? {
                    background: `linear-gradient(135deg, ${branding.primaryColor}, ${branding.accentColor})`,
                  }
                : undefined
            }
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-base font-extrabold">{branding.heroTitle || clinic.name}</p>
                <p
                  className={`mt-0.5 text-xs ${
                    branding.layoutStyle === 'modern' ? 'text-white/85' : 'text-slate-600'
                  }`}
                >
                  {branding.heroSubtitle}
                </p>
              </div>
              <span
                className="shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold text-white"
                style={{
                  backgroundColor:
                    branding.layoutStyle === 'modern' ? 'rgba(255,255,255,0.2)' : branding.primaryColor,
                }}
              >
                Get Token
              </span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={savingBranding}
          className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50 sm:w-auto"
          style={{ backgroundColor: branding.primaryColor }}
        >
          <Save className="h-4 w-4" />
          {savingBranding ? 'Saving Theme...' : 'Save Landing Page Design'}
        </button>
      </form>
      )}
    </div>
  );
}
