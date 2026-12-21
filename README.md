# Illajwala — Multi-Tenant Live Queue, Custom Clinic Sites, Billing & WhatsApp Platform

**Illajwala** is a multi-tenant, clinic-first (B2B2C) digital clinic engine built for independent doctors and clinics (Patna, Bihar). Each clinic gets its own **subdomain (`<slug>.illajwala.com`) or custom domain**, a **customizable landing page (colors, layout, logo, banner, announcement)**, a **dedicated patient-only QR booking page (`/book`)**, a **1-tap receptionist/doctor POS queue console** (with payment confirmation & manual queue reordering), **A5 PDF billing receipts with custom letterhead/background**, **hybrid Rx capture**, and **asynchronous WhatsApp alerts**.

---

## Multi-Tenant Domain Architecture

| Domain | Audience | What It Serves |
| :--- | :--- | :--- |
| **`illajwala.com`** / `www.illajwala.com` | Patients | **Find Doctors** (`/doctors`), **My Visits** (`/my-visits`), Live Token Tracker (`/track/[tokenId]`) |
| **`admin.illajwala.com`** | Super Admin | Clinic onboarding, verification, **Doctors & Staff account/password editing**, **Domain & Design**, WhatsApp logs |
| **`<slug>.illajwala.com`** *(or custom domain)* | Patients | Clinic's **custom branded landing page** (colors, layout, logo, banner, about, announcement) |
| **`<slug>.illajwala.com/book`** | Patients (QR Scan) | **Patient-only QR booking page** (no Counter Login or staff UI) with direct **`My Visits`** access |
| **`<slug>.illajwala.com/clinic`** | Doctor & Staff | **Live Queue Counter** (`Call Next`, `Walk-In`, `+15m Delay`, **Mark Paid** green queue, **↑/↓ reorder**, Billing Preview, Rx Upload) |
| **`<slug>.illajwala.com/clinic/settings`** | Doctor & Staff | **Domain Configuration**, **Clinic Address & Contact**, **Logo/Banner/Bill Background uploads (R2)**, & **Landing Page Theme Editor** |

> Local dev supports `*.localhost` automatically in Chrome:
> `http://localhost:3000` • `http://admin.localhost:3000` • `http://<slug>.localhost:3000` • `http://<slug>.localhost:3000/book` • `http://<slug>.localhost:3000/clinic`

---

## Project Structure

```text
illajwala-new/
├── backend/                  # NestJS 11 + Prisma 7 (PostgreSQL / Neon) + Socket.io
│   ├── prisma/
│   │   ├── schema.prisma     # Multi-tenant schema (customDomain, branding, feePaid, queueOrder)
│   │   ├── migrations/       # SQL migrations (deployed via prisma migrate deploy)
│   │   └── seed.ts           # Seeds Super Admin only (env-configurable)
│   ├── prisma.config.ts      # Prisma 7 datasource configuration
│   └── src/
│       ├── prisma/           # Global PrismaService (@prisma/adapter-pg)
│       ├── common/           # Guards, decorators & clinic-config (slug/domain/branding validation)
│       ├── auth/             # JWT + RBAC + Patient OTP + Tenant Isolation
│       ├── admin/            # Super Admin onboarding, domain/branding, doctor & staff editing, WA logs
│       ├── clinics/          # Public clinic/domain lookup, dynamic filters, settings & R2 asset uploads
│       ├── appointments/     # Atomic booking, walk-in, queue, payment status, reorder & call-next
│       ├── gateway/          # Socket.io real-time queue broadcasts
│       ├── billing/          # 1-click A5 PDF receipt with clinic logo, address & custom background
│       ├── prescriptions/    # Camera Rx photo upload + digital Rx
│       ├── storage/          # Cloudflare R2 object storage with local ./uploads fallback
│       ├── whatsapp/         # Meta WhatsApp Cloud API + async WhatsAppLog
│       ├── patient-portal/   # /my-visits health locker across clinics
│       └── ai-triage/        # Hindi/Hinglish/English symptom -> specialty matcher
├── frontend/                 # Next.js 16 (App Router + Tailwind CSS 4)
│   └── src/
│       ├── proxy.ts          # Host-based multi-tenant subdomain & custom domain router
│       ├── lib/
│       │   ├── api.ts        # Fetch wrapper + auth storage
│       │   ├── endpoints.ts  # Centralized API_ENDPOINTS constants
│       │   └── domain.ts     # Branding types, presets & subdomain URL helpers
│       ├── components/
│       │   ├── Navbar.tsx                # Context-aware header (Main / Admin / Clinic Counter)
│       │   ├── ClinicSettingsEditor.tsx  # Reusable Domain, Address, R2 Uploads & Theme editor
│       │   └── ClinicAccountsEditor.tsx  # Admin modal for editing Doctors/Staff & resetting passwords
│       └── app/
│           ├── page.tsx                  # Patient-first main landing page
│           ├── doctors/                  # Dynamic Patna Doctor Directory + AI Symptom Matcher
│           ├── my-visits/                # OTP-protected Patient Health Locker
│           ├── track/[tokenId]/          # Real-time WebSocket token tracker (no login)
│           ├── [clinicSlug]/             # Custom branded clinic landing page
│           │   └── book/                 # Dedicated patient-only QR booking page
│           ├── clinic/                   # Role-guarded Receptionist & Doctor POS workspace
│           │   ├── login/
│           │   └── settings/             # Domain, Address, Logo/Bill Background & Theme page
│           └── admin/                    # Super Admin console & login
└── docs/                     # Architecture, API reference & clinic demo playbook
```

---

## Hosting Stack

- **Frontend:** Vercel (`illajwala.com`, `admin.illajwala.com`, clinic subdomains)
- **Backend:** Render Web Service (`api.illajwala.com`)
  - **Build Command:** `npm ci --include=dev && npx prisma generate && npm run build`
  - **Start Command:** `npx prisma migrate deploy && npm run start:prod`
- **Database:** Neon Serverless PostgreSQL (`DATABASE_URL`)
- **File Storage:** Cloudflare R2 (`assets.illajwala.com`) for Rx photos, clinic logos, banners, bill backgrounds, and PDF receipts

---

## Local Development

### 1. Backend
```bash
cd backend
cp .env.example .env   # Configure DATABASE_URL, JWT_SECRET & optional R2/Meta/Gemini keys
npm install
npx prisma migrate deploy
npm run prisma:seed    # Seeds Super Admin only (override via ADMIN_PHONE/ADMIN_NAME/ADMIN_PASSWORD)
npm run start:dev
```
Backend runs at `http://localhost:4000/api`.

### 2. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

*(Production builds: `cd frontend && npx next build --webpack`.)*

---

## Documentation
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Multi-tenant routing, DB isolation, R2 storage, atomic tokens & billing PDFs
- [docs/API_REFERENCE.md](./docs/API_REFERENCE.md) — Complete REST & WebSocket contracts
- [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md) — Live clinic walkthrough script
