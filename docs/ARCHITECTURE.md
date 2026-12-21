# Illajwala System Architecture

## 1. High-Level Overview

Illajwala runs as a **single multi-tenant platform** serving three isolated web experiences via host-based routing in Next.js 16 (`frontend/src/proxy.ts`):

```text
  illajwala.com            admin.illajwala.com          <slug>.illajwala.com (or customDomain)
  (Patients)               (Super Admin)                (Clinic Site, /book QR, /clinic POS)
        │                          │                                     │
        └──────────────────────────┴─────────────────────────────────────┘
                                   │  REST (API_ENDPOINTS) + Socket.io
                                   ▼
                     NestJS 11 Backend (api.illajwala.com)
             ┌─────────────────────┼─────────────────────┐
             ▼                     ▼                     ▼
     Neon PostgreSQL       Cloudflare R2          Meta WhatsApp API
     (Prisma 7 ORM)     (assets.illajwala.com)    (Async + Logs)
```

---

## 2. Host-Based Multi-Tenant Routing (`frontend/src/proxy.ts`)

1. **`illajwala.com` / `www.illajwala.com`**
   - Patient-only portal: `/`, `/doctors`, `/my-visits`, `/track/[tokenId]`, `/privacy`, `/terms`.
   - Branded `not-found.tsx`, `error.tsx`, and SVG favicon (`icon.svg`).
   - `/admin/*` redirects to `https://admin.illajwala.com`.
2. **`admin.illajwala.com`**
   - Rewrites `/` → `/admin` and `/login` → `/admin/login`.
   - Patient routes (`/doctors`, `/my-visits`, `/track/*`) redirect back to `https://illajwala.com`.
3. **`<slug>.illajwala.com` or verified `customDomain`**
   - `/` → rewrites to `/[clinicSlug]` (custom branded landing page using `Clinic.branding`).
   - `/book` → rewrites to `/[clinicSlug]/book` (dedicated patient-only QR booking page; no staff UI).
   - `/clinic`, `/clinic/login`, `/clinic/settings` → Clinic Counter POS & settings.
   - `/track/[tokenId]` → Live WebSocket token tracker.
   - Custom domains are resolved via `GET /api/clinics/by-domain?host=...`.
4. **Context-Aware Header & Footer (`Navbar.tsx`, `[clinicSlug]`)**
   - Main site (`illajwala.com`): `Find Doctors` & `My Visits`.
   - Admin (`admin.illajwala.com`): `Super Admin` badge + `Main Site ↗`.
   - Clinic Root (`<slug>.illajwala.com`): `QR Standee` + `Counter Login` (header & footer).
   - Patient QR Booking (`<slug>.illajwala.com/book`): `My Visits` only (header & footer; no staff UI).
   - Clinic Counter (`<slug>.illajwala.com/clinic`): `Clinic Counter` badge + `Public Site ↗` + multi-doctor switcher when a hospital has 2+ doctors.
   - Clinic Settings (`<slug>.illajwala.com/clinic/settings`): Tabbed, mobile-optimized workspace synced via `?tab=staff|profile|domain|branding` for **Counter Staff**, **Clinic Info**, **Domain & URLs**, and **Design & Bills**.

---

## 3. Core Architectural Rules

### A. Strict Multi-Tenant Isolation
- Every tenant-scoped model (`Doctor`, `Appointment`, `Invoice`, `WhatsAppLog`, and staff `User`) carries `clinicId`.
- All `/clinic` staff endpoints derive `clinicId` strictly from the verified JWT payload (`req.user.clinicId`), **never** from the request body or query parameters.
- `SUPER_ADMIN` endpoints under `/admin/*` are protected by `@Roles(Role.SUPER_ADMIN)`.

### B. Atomic Token Generation & Flexible Queue Reordering
1. `Appointment` enforces `@@unique([doctorId, appointmentDate, tokenNumber])` inside PostgreSQL.
2. Token creation runs in a `Serializable` transaction retrying `P2002` / `P2034` conflicts up to 3 times.
3. Each appointment also stores `queueOrder`, `feePaid`, and `paidAmount`:
   - Receptionists mark consultation / minimum registration fees paid (`PATCH /api/appointments/:id/payment`), turning queue cards **green**.
   - Receptionists reorder waiting patients (`POST /api/appointments/reorder`).
   - `getQueueBoard`, `callNext`, and `getPublicTracker` all sort by `[{ queueOrder: 'asc' }, { tokenNumber: 'asc' }]` so `Call Next` and patient "tokens ahead" counts always match the live order.

### C. Branded Landing Pages & Custom A5 PDF Billing
- `Clinic.branding` (`Json`) stores: `primaryColor`, `accentColor`, `backgroundColor`, `layoutStyle` (`classic` | `modern` | `minimal`), `heroTitle`, `heroSubtitle`, `aboutText`, `announcement`, `logoUrl`, `bannerUrl`, `billBackgroundUrl`, and visibility toggles.
- `BillingService` generates **A5 PDF receipts** with PDFKit, automatically overlaying all receipt fields on top of the clinic's `billBackgroundUrl` (with a translucent white panel for readability), plus clinic logo, full address, metadata grid, itemized table, and total bar.
- Assets (Rx photos, PDFs, logos, banners, bill backgrounds) are stored in **Cloudflare R2** (`R2_*` env vars, served via `https://assets.illajwala.com`), falling back to local `./uploads` in dev.

### D. Graceful WhatsApp Degradation
- PostgreSQL writes commit first; `WhatsAppService.dispatchTemplateAsync` runs out-of-band inside `try/catch`.
- Every dispatch logs to `WhatsAppLog` (`SENT`, `MOCK_SENT`, or `FAILED`) with admin retry support.

### E. Dynamic Doctor Directory Filters
- `GET /api/doctors/filters?city=...` returns distinct, sorted `localities` and `specialties` directly from verified, active clinics in Neon—no hardcoded filter lists.

### F. Mobile-First & iPhone Safari Readiness
- Global `viewportFit: 'cover'`, `min-h-dvh`, `env(safe-area-inset-*)` header/footer padding, and smooth scrolling.
- `16px` minimum input font size on `≤ 640px` to prevent iOS Safari auto-zoom.
- Scrollable underline/pill tab bars (`overflow-x-auto`) on `/clinic/settings` and inside `ClinicSettingsEditor` so long settings never stack into a confusing scroll wall.
- Floating success/error status toasts, Escape-to-close dialogs, skeleton loaders, password visibility toggles, and mobile `inputMode`/`autoComplete` attributes.
- All modals use scrollable overlays (`overflow-y-auto`) so buttons stay accessible above the mobile keyboard.
- Global `cursor: pointer` on enabled interactive elements and `:focus-visible` outlines for accessibility.
