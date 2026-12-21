export interface ClinicBranding {
  primaryColor: string;
  accentColor: string;
  backgroundColor: string;
  layoutStyle: 'classic' | 'modern' | 'minimal';
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  announcement: string;
  logoUrl: string;
  bannerUrl: string;
  billBackgroundUrl: string;
  showTimings: boolean;
  showAddress: boolean;
  showQrStandee: boolean;
}

export const DEFAULT_CLINIC_BRANDING: ClinicBranding = {
  primaryColor: '#059669',
  accentColor: '#0284c7',
  backgroundColor: '#f8fafc',
  layoutStyle: 'classic',
  heroTitle: '',
  heroSubtitle: 'Book your live queue token in 10 seconds. No password or app download required.',
  aboutText: '',
  announcement: '',
  logoUrl: '',
  bannerUrl: '',
  billBackgroundUrl: '',
  showTimings: true,
  showAddress: true,
  showQrStandee: true,
};

export const COLOR_PRESETS: { name: string; primaryColor: string; accentColor: string; backgroundColor: string }[] = [
  { name: 'Clinic Emerald', primaryColor: '#059669', accentColor: '#0284c7', backgroundColor: '#f8fafc' },
  { name: 'Trust Blue', primaryColor: '#2563eb', accentColor: '#0ea5e9', backgroundColor: '#f8fafc' },
  { name: 'Care Teal', primaryColor: '#0d9488', accentColor: '#6366f1', backgroundColor: '#f0fdfa' },
  { name: 'Warm Indigo', primaryColor: '#4f46e5', accentColor: '#ec4899', backgroundColor: '#f8fafc' },
  { name: 'Classic Slate', primaryColor: '#0f172a', accentColor: '#059669', backgroundColor: '#ffffff' },
  { name: 'Rose Care', primaryColor: '#e11d48', accentColor: '#f97316', backgroundColor: '#fff1f2' },
];

export const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'illajwala.com').toLowerCase();

export function getClinicBaseUrl(clinic: {
  slug: string;
  customDomain?: string | null;
  customDomainVerified?: boolean;
}): string {
  if (typeof window !== 'undefined') {
    const { hostname, port, protocol } = window.location;
    if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
      const portPart = port ? `:${port}` : '';
      return `${protocol}//${clinic.slug}.localhost${portPart}`;
    }
  }
  if (clinic.customDomain && clinic.customDomainVerified) {
    return `https://${clinic.customDomain}`;
  }
  return `https://${clinic.slug}.${ROOT_DOMAIN}`;
}

export function getMainSiteUrl(path = ''): string {
  if (typeof window !== 'undefined') {
    const { hostname, port, protocol } = window.location;
    if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
      const portPart = port ? `:${port}` : '';
      return `${protocol}//localhost${portPart}${path}`;
    }
  }
  return `https://${ROOT_DOMAIN}${path}`;
}

export function getCurrentSubdomainSlug(): string | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname.toLowerCase();
  if (host === 'localhost' || host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`) {
    return null;
  }
  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    return sub && sub !== 'admin' && sub !== 'www' ? sub : null;
  }
  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = host.slice(0, -(`.${ROOT_DOMAIN}`.length));
    return sub && sub !== 'admin' && sub !== 'www' ? sub : null;
  }
  return null;
}

export function mergeBranding(raw?: Partial<ClinicBranding> | null): ClinicBranding {
  return {
    ...DEFAULT_CLINIC_BRANDING,
    ...(raw || {}),
  };
}
