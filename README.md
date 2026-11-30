# Illajwala — Clinic-First Live Queue, Hybrid Rx & WhatsApp Automation Platform

**Illajwala** is a multi-tenant, clinic-first (B2B2C) digital clinic engine designed for independent doctors and clinics (built initially for Patna, Bihar). It combines a zero-login patient QR booking & live WebSocket token tracker, a 1-tap receptionist/doctor POS queue console, hybrid prescription capture (1-click handwritten pad photo or digital Rx), 1-click PDF billing receipts, and asynchronous Meta WhatsApp Cloud API alerts.

---

## Project Structure

```text
illajwala-new/
├── backend/                  # NestJS + Prisma 7 (PostgreSQL) + Socket.io
│   ├── prisma/
│   │   ├── schema.prisma     # Multi-tenant schema with atomic token constraint
│   │   └── seed.ts           # Patna clinics, doctors, receptionists & sample queue
│   ├── prisma.config.ts      # Prisma 7 datasource configuration
│   └── src/
│       ├── prisma/           # Global PrismaService (@prisma/adapter-pg)
│       ├── auth/             # JWT + RBAC + Patient OTP + Tenant Isolation
│       ├── admin/            # Super Admin clinic onboarding & WhatsApp logs
│       ├── clinics/          # Public clinic profile & verified doctor directory
│       ├── appointments/     # Atomic booking, walk-in, queue & call-next engine
│       ├── gateway/          # Socket.io real-time queue broadcasts
│       ├── billing/          # 1-click billing + PDF receipt generation
│       ├── prescriptions/    # Camera Rx photo upload + digital Rx
│       ├── storage/          # S3/R2 compatible storage with local dev fallback
│       ├── whatsapp/         # Meta WhatsApp Cloud API + async WhatsAppLog
│       ├── patient-portal/   # /my-visits health locker across clinics
│       └── ai-triage/        # Hindi/Hinglish/English symptom -> specialty matcher
├── frontend/                 # Next.js 16 (App Router + Tailwind CSS)
│   └── src/app/
│       ├── page.tsx          # Platform landing & quick links
│       ├── [clinicSlug]/     # Public clinic booking page + printable QR standee
│       ├── track/[tokenId]/  # Real-time WebSocket token tracker (no login)
│       ├── clinic/           # Role-guarded Receptionist & Doctor POS workspace
│       ├── admin/            # Super Admin console
│       ├── my-visits/        # OTP-protected Patient Health Locker
│       └── doctors/          # Patna Doctor Directory + AI Symptom Matcher
└── docs/                     # Architecture, API reference, and demo playbook
```

---

## Quick Start (Local Development)

### Prerequisites
- Node.js `22.12+` (verified on `v24.14.0`)
- PostgreSQL `14+`

### 1. Backend Setup
```bash
cd backend
cp .env.example .env   # Configure DATABASE_URL and optional Meta/R2/Gemini keys
npm install
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```
Backend runs at `http://localhost:4000`.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```
Frontend runs at `http://localhost:3000`.

---

## Demo Credentials (Seeded)

| Role | Phone | Password | Access |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `9999999999` | `Admin@123` | `/admin` |
| **Doctor (City Care)** | `9876543210` | `Doctor@123` | `/clinic` |
| **Receptionist (City Care)** | `9876543211` | `Staff@123` | `/clinic` |
| **Patient (OTP Demo)** | Any 10-digit phone | Dev OTP shown in toast/response | `/my-visits` |

Public demo clinic link: `http://localhost:3000/city-care`

---

## Documentation
- [PROGRESS.md](./PROGRESS.md) — Live sprint-by-sprint build & verification tracker
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — Multi-tenancy, atomic token locking, graceful WhatsApp degradation
- [docs/API_REFERENCE.md](./docs/API_REFERENCE.md) — All REST & WebSocket contracts
- [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md) — 5-minute Patna clinic live demo guide
