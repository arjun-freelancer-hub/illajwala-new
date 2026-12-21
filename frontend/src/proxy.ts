import { NextRequest, NextResponse } from 'next/server';
import { API_ENDPOINTS } from './lib/endpoints';

const ROOT_DOMAIN = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'illajwala.com').toLowerCase();
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

const RESERVED_SUBDOMAINS = new Set(['www', 'admin', 'api', 'assets', 'app', 'mail', 'cdn']);

function stripPort(host: string): string {
  return host.toLowerCase().trim().replace(/:\d+$/, '');
}

async function resolveCustomDomainSlug(host: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2000);
    const res = await fetch(
      `${API_BASE_URL}/api${API_ENDPOINTS.CLINICS.BY_DOMAIN(host)}`,
      { signal: controller.signal, next: { revalidate: 60 } },
    );
    clearTimeout(timeout);
    if (!res.ok) return null;
    const data = (await res.json()) as { slug?: string };
    return data.slug || null;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Skip Next.js internals and static assets
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/robots.txt') ||
    pathname.startsWith('/sitemap.xml') ||
    /\.(svg|png|jpg|jpeg|webp|ico|css|js|map)$/i.test(pathname)
  ) {
    return NextResponse.next();
  }

  const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host') || '';
  const host = stripPort(rawHost);

  const isLocalRoot = host === 'localhost' || host === '127.0.0.1';
  const isProdRoot = host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`;

  // 1. Admin Subdomain: admin.illajwala.com / admin.localhost
  const isAdminHost = host === `admin.${ROOT_DOMAIN}` || host === 'admin.localhost';
  if (isAdminHost) {
    // Redirect patient-only routes back to the main domain instead of 404
    if (
      pathname === '/doctors' ||
      pathname.startsWith('/doctors/') ||
      pathname === '/my-visits' ||
      pathname.startsWith('/my-visits/') ||
      pathname.startsWith('/track/')
    ) {
      const targetBase =
        host === 'admin.localhost'
          ? `${req.nextUrl.protocol}//localhost:${req.nextUrl.port || '3000'}`
          : `https://${ROOT_DOMAIN}`;
      return NextResponse.redirect(`${targetBase}${pathname}${search}`);
    }
    if (pathname === '/') {
      const url = req.nextUrl.clone();
      url.pathname = '/admin';
      return NextResponse.rewrite(url);
    }
    if (pathname === '/login') {
      const url = req.nextUrl.clone();
      url.pathname = '/admin/login';
      return NextResponse.rewrite(url);
    }
    if (!pathname.startsWith('/admin')) {
      const url = req.nextUrl.clone();
      url.pathname = `/admin${pathname}`;
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // 2. Main Domain: illajwala.com / www.illajwala.com / localhost
  if (isProdRoot || isLocalRoot) {
    // Allow direct /clinic and /admin paths during local dev only
    if (isProdRoot && (pathname === '/admin' || pathname.startsWith('/admin/'))) {
      const subPath = pathname.replace(/^\/admin/, '') || '/';
      return NextResponse.redirect(`https://admin.${ROOT_DOMAIN}${subPath}${search}`);
    }
    return NextResponse.next();
  }

  // 3. Clinic Subdomain: <slug>.illajwala.com or <slug>.localhost
  let clinicSlug: string | null = null;
  if (host.endsWith('.localhost')) {
    const sub = host.slice(0, -'.localhost'.length);
    if (sub && !RESERVED_SUBDOMAINS.has(sub) && !sub.includes('.')) {
      clinicSlug = sub;
    }
  } else if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = host.slice(0, -(`.${ROOT_DOMAIN}`.length));
    if (sub && !RESERVED_SUBDOMAINS.has(sub) && !sub.includes('.')) {
      clinicSlug = sub;
    }
  } else {
    // 4. Custom domain lookup (e.g. citycarepatna.com)
    clinicSlug = await resolveCustomDomainSlug(host);
  }

  if (clinicSlug) {
    // Redirect main-platform patient pages back to illajwala.com
    if (
      pathname === '/doctors' ||
      pathname.startsWith('/doctors/') ||
      pathname === '/my-visits' ||
      pathname.startsWith('/my-visits/')
    ) {
      const targetBase = host.endsWith('.localhost')
        ? `${req.nextUrl.protocol}//localhost:${req.nextUrl.port || '3000'}`
        : `https://${ROOT_DOMAIN}`;
      return NextResponse.redirect(`${targetBase}${pathname}${search}`);
    }

    const requestHeaders = new Headers(req.headers);
    requestHeaders.set('x-clinic-slug', clinicSlug);

    // Keep clinic counter and live tracker accessible on the clinic's domain
    if (
      pathname === '/clinic' ||
      pathname.startsWith('/clinic/') ||
      pathname.startsWith('/track/')
    ) {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }

    // Dedicated patient QR booking page: <slug>.illajwala.com/book -> /<slug>/book
    if (pathname === '/book' || pathname === '/book/') {
      const url = req.nextUrl.clone();
      url.pathname = `/${clinicSlug}/book`;
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }

    // Root of clinic subdomain -> clinic's custom landing & booking page
    if (pathname === '/') {
      const url = req.nextUrl.clone();
      url.pathname = `/${clinicSlug}`;
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
