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
  Palette,
  Save,
  ShieldCheck,
} from 'lucide-react';

export interface ClinicDomainAndBrandingData {
  id: string;
  name: string;
  slug: string;
  customDomain?: string | null;
  customDomainVerified?: boolean;
  branding?: Partial<ClinicBranding> | null;
}

interface Props {
  clinic: ClinicDomainAndBrandingData;
  isAdmin?: boolean;
  onSaveDomain: (payload: {
    slug?: string;
    customDomain: string | null;
    customDomainVerified?: boolean;
  }) => Promise<void>;
  onSaveBranding: (payload: ClinicBranding) => Promise<void>;
}

export default function ClinicSettingsEditor({
  clinic,
  isAdmin = false,
  onSaveDomain,
  onSaveBranding,
}: Props) {
  const [slug, setSlug] = useState(clinic.slug);
  const [customDomain, setCustomDomain] = useState(clinic.customDomain || '');
  const [customDomainVerified, setCustomDomainVerified] = useState(
    Boolean(clinic.customDomainVerified),
  );
  const [branding, setBranding] = useState<ClinicBranding>(mergeBranding(clinic.branding));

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
      setMessage('Landing page design & colors saved!');
    } catch (err: any) {
      setError(err?.message || 'Failed to save landing page settings');
    } finally {
      setSavingBranding(false);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className="rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 border border-rose-200">
          {error}
        </div>
      )}

      {/* Domain Configuration */}
      <form
        onSubmit={handleSaveDomain}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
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
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {savingDomain ? 'Saving Domain...' : 'Save Domain Settings'}
        </button>
      </form>

      {/* Landing Page Customization */}
      <form
        onSubmit={handleSaveBranding}
        className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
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
          <div>
            <label className="block text-xs font-semibold text-slate-700">Logo Image URL</label>
            <input
              type="url"
              value={branding.logoUrl}
              onChange={(e) => setBranding({ ...branding, logoUrl: e.target.value })}
              placeholder="https://assets.illajwala.com/logo.png"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Banner Image URL</label>
            <input
              type="url"
              value={branding.bannerUrl}
              onChange={(e) => setBranding({ ...branding, bannerUrl: e.target.value })}
              placeholder="https://assets.illajwala.com/banner.jpg"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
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
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold text-white hover:opacity-95 disabled:opacity-50"
          style={{ backgroundColor: branding.primaryColor }}
        >
          <Save className="h-4 w-4" />
          {savingBranding ? 'Saving Theme...' : 'Save Landing Page Design'}
        </button>
      </form>
    </div>
  );
}
