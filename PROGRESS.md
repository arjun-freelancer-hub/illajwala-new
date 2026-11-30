# Illajwala — Build & Sprint Progress Tracker

Last updated: `2026-12-01`

---

## Architectural Guardrails Checklist

| Rule | Status | Implementation |
| :--- | :--- | :--- |
| **Single Source of Truth (PostgreSQL + Prisma 7)** | Done | `prisma.config.ts` + `@prisma/adapter-pg` + `clinicId` tenant columns |
| **Tenant Isolation Middleware / Guards** | Done | `clinicId` extracted exclusively from verified JWT (`req.user.clinicId`), checked in `RolesGuard` & service mutations |
| **Idempotent Token Generation** | Done | `prisma.$transaction` (`Serializable`) + `@@unique([doctorId, appointmentDate, tokenNumber])` + retry on `P2002`/`P2034` |
| **Graceful WhatsApp Degradation** | Done | Booking & queue updates commit first; WhatsApp dispatches asynchronously via `setImmediate` and logs `SENT` / `MOCK_SENT` / `FAILED` in `WhatsAppLog` |
| **No Login Wall for Booking** | Done | Public `/[clinicSlug]` books with Name + 10-digit Mobile; `/track/[tokenId]` requires no login |
| **Object Storage Separation** | Done | `StorageService` supports Cloudflare R2 / AWS S3 (`@aws-sdk/client-s3`) with local `/uploads` fallback for dev/demo |

---

## 4-Week Sprint Tracker

### Sprint 1: Foundation, Multi-Tenancy & Super Admin
- [x] PostgreSQL + Prisma 7 schema (`User`, `Clinic`, `Doctor`, `Appointment`, `Prescription`, `Invoice`, `WhatsAppLog`) + initial migration (`20261130203102_init`) + seed (`prisma/seed.ts`)
- [x] NestJS Auth (`POST /auth/login`, JWT strategy, `@Roles()` guard, tenant isolation)
- [x] Super Admin API (`POST /admin/clinics`, clinic verification, active toggle, stats)
- [x] Super Admin Console UI (`/admin` & `/admin/login`)
- [x] Public Clinic Landing Page (`/[clinicSlug]`) with doctor profile, timings, fee, booking form & printable QR standee (`qrcode.react`)

### Sprint 2: Live Token Engine & Receptionist Counter
- [x] Atomic online booking (`POST /appointments/book`) + quick walk-in (`POST /appointments/walk-in`)
- [x] Receptionist & Doctor Queue Board API (`GET /appointments/queue`, `POST /appointments/call-next`, `POST /appointments/delay`, `PATCH /appointments/:id/status`)
- [x] WebSocket Gateway (`QueueGateway` with `joinQueueRoom` & `queueUpdated`)
- [x] Receptionist & Doctor POS Dashboard UI (`/clinic` & `/clinic/login`)
- [x] Real-Time Patient Token Tracker (`/track/[tokenId]`)

### Sprint 3: WhatsApp Alerts, Quick Billing & Hybrid Rx (Demo Milestone)
- [x] Meta WhatsApp Cloud API service (`booking_confirmed`, `queue_alert` at 3 tokens away, `visit_summary`) + `WhatsAppLog` + retry endpoint
- [x] 1-Click Billing & PDF Receipt generator (`POST /billing` -> PDFKit A5 receipt uploaded to storage -> `pdfUrl`)
- [x] Hybrid Prescription Module (`POST /prescriptions/upload` camera photo + digital Rx `POST /prescriptions/digital`)
- [x] End-to-end UI wiring in `/clinic` (Bill Modal, Camera/File Rx Upload, Print/Download PDF)

### Sprint 4: Patient Health Locker & Public Doctor Directory
- [x] WhatsApp/SMS OTP authentication (`POST /auth/patient/request-otp`, `POST /auth/patient/verify-otp`)
- [x] Patient Health Locker API (`GET /patient/my-visits`) & UI (`/my-visits`)
- [x] Patna Doctor Discovery Directory (`GET /doctors` filtered by locality & specialty for verified active clinics) & UI (`/doctors`)
- [x] AI Symptom Matcher (`POST /ai-triage` using Gemini API when `GEMINI_API_KEY` is set + deterministic Hindi/Hinglish/English medical triage fallback)

---

## Verification Log

| Check | Status | Notes |
| :--- | :--- | :--- |
| Documentation & Tracker Created | Done | `README.md`, `PROGRESS.md`, `docs/` |
| Prisma Migration & Seed | Done | `20261130203102_init` applied; 3 verified Patna clinics + Super Admin + sample tokens seeded |
| Backend Build (`nest build`) | Done | Clean production build (`dist/main.js`) |
| Backend Unit Tests (`npm test`) | Done | 2 suites, 6 tests passed (`ai-triage.service.spec.ts`, `appointments.service.spec.ts`) |
| Frontend Typecheck & Build (`tsc --noEmit && next build --webpack`) | Done | All 9 App Router routes built cleanly |
| End-to-End API + WebSocket Smoke Flow | Done | 10/10 checks passed (booking, Socket.io `queueUpdated`, walk-in, delay, PDF receipt, Rx upload, OTP `/my-visits`, Super Admin, AI triage) |
