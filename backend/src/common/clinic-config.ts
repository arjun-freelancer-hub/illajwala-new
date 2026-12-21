import { BadRequestException } from '@nestjs/common';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export const RESERVED_SLUGS = new Set([
  'www',
  'admin',
  'api',
  'assets',
  'app',
  'mail',
  'support',
  'help',
  'cdn',
  'status',
  'static',
  'docs',
  'blog',
  'dashboard',
  'clinic',
  'doctors',
  'my-visits',
  'track',
]);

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
  primaryColor: '#059669', // emerald-600
  accentColor: '#0284c7', // sky-600
  backgroundColor: '#f8fafc', // slate-50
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

export function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function assertValidSlug(slug: string): string {
  const clean = normalizeSlug(slug);
  if (!clean || clean.length < 2 || clean.length > 63) {
    throw new BadRequestException('Subdomain slug must be between 2 and 63 characters');
  }
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(clean)) {
    throw new BadRequestException(
      'Subdomain slug may only contain lowercase letters, numbers, and hyphens',
    );
  }
  if (RESERVED_SLUGS.has(clean)) {
    throw new BadRequestException(`Subdomain "${clean}" is reserved and cannot be used`);
  }
  return clean;
}

export function normalizeCustomDomain(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '');
  if (!cleaned) return null;
  if (
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(cleaned)
  ) {
    throw new BadRequestException(
      'Please enter a valid domain name (e.g. citycarepatna.com)',
    );
  }
  const rootDomain = (process.env.ROOT_DOMAIN || 'illajwala.com').toLowerCase();
  if (cleaned === rootDomain || cleaned.endsWith(`.${rootDomain}`)) {
    throw new BadRequestException(
      `Use the subdomain slug field for *.${rootDomain} addresses`,
    );
  }
  return cleaned;
}

export function sanitizeHexColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

export function sanitizeUrl(value: string | undefined): string {
  if (!value) return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

export function mergeClinicBranding(
  existing: unknown,
  patch: Partial<ClinicBranding>,
): ClinicBranding {
  const prev =
    existing && typeof existing === 'object' ? (existing as Partial<ClinicBranding>) : {};
  const base: ClinicBranding = { ...DEFAULT_CLINIC_BRANDING, ...prev };

  const layout =
    patch.layoutStyle && ['classic', 'modern', 'minimal'].includes(patch.layoutStyle)
      ? patch.layoutStyle
      : base.layoutStyle;

  return {
    primaryColor: sanitizeHexColor(patch.primaryColor, base.primaryColor),
    accentColor: sanitizeHexColor(patch.accentColor, base.accentColor),
    backgroundColor: sanitizeHexColor(patch.backgroundColor, base.backgroundColor),
    layoutStyle: layout,
    heroTitle: patch.heroTitle !== undefined ? patch.heroTitle.trim().slice(0, 120) : base.heroTitle,
    heroSubtitle:
      patch.heroSubtitle !== undefined
        ? patch.heroSubtitle.trim().slice(0, 240)
        : base.heroSubtitle,
    aboutText:
      patch.aboutText !== undefined ? patch.aboutText.trim().slice(0, 1000) : base.aboutText,
    announcement:
      patch.announcement !== undefined
        ? patch.announcement.trim().slice(0, 200)
        : base.announcement,
    logoUrl: patch.logoUrl !== undefined ? sanitizeUrl(patch.logoUrl) : base.logoUrl,
    bannerUrl: patch.bannerUrl !== undefined ? sanitizeUrl(patch.bannerUrl) : base.bannerUrl,
    billBackgroundUrl:
      patch.billBackgroundUrl !== undefined
        ? sanitizeUrl(patch.billBackgroundUrl)
        : base.billBackgroundUrl,
    showTimings: patch.showTimings !== undefined ? Boolean(patch.showTimings) : base.showTimings,
    showAddress: patch.showAddress !== undefined ? Boolean(patch.showAddress) : base.showAddress,
    showQrStandee:
      patch.showQrStandee !== undefined ? Boolean(patch.showQrStandee) : base.showQrStandee,
  };
}

export class UpdateClinicDomainDto {
  @IsOptional()
  @IsString()
  @Matches(/^[a-z0-9-]+$/, {
    message: 'Slug may only contain lowercase letters, numbers, and hyphens',
  })
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(253)
  customDomain?: string | null;

  @IsOptional()
  @IsBoolean()
  customDomainVerified?: boolean;
}

export class UpdateClinicBrandingDto {
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'primaryColor must be a 6-digit hex color' })
  primaryColor?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'accentColor must be a 6-digit hex color' })
  accentColor?: string;

  @IsOptional()
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'backgroundColor must be a 6-digit hex color' })
  backgroundColor?: string;

  @IsOptional()
  @IsIn(['classic', 'modern', 'minimal'])
  layoutStyle?: 'classic' | 'modern' | 'minimal';

  @IsOptional()
  @IsString()
  @MaxLength(120)
  heroTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  heroSubtitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  aboutText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  announcement?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  logoUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bannerUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  billBackgroundUrl?: string;

  @IsOptional()
  @IsBoolean()
  showTimings?: boolean;

  @IsOptional()
  @IsBoolean()
  showAddress?: boolean;

  @IsOptional()
  @IsBoolean()
  showQrStandee?: boolean;
}

export class UpdateClinicProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  locality?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  city?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  timings?: string;
}
