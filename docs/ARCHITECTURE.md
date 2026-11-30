# Illajwala System Architecture

## 1. High-Level Overview

Illajwala operates as a single multi-tenant engine serving three views:

```text
+-----------------------+      REST + Socket.io      +------------------------+
|   Next.js App Router  | <------------------------> |     NestJS Backend     |
|                       |                            |                        |
| - /[clinicSlug]       |                            | - Auth & Tenant Guard  |
| - /track/[tokenId]    |                            | - Queue & Token Engine |
| - /clinic/*           |                            | - Billing (PDFKit)     |
| - /admin/*            |                            | - Hybrid Rx Upload     |
| - /my-visits          |                            | - AI Triage            |
| - /doctors            |                            | - Socket.io Gateway    |
+-----------------------+                            +-----------+------------+
                                                                 |
                      +--------------------+---------------------+--------------------+
                      |                    |                                          |
                      v                    v                                          v
            +-------------------+  +-------------------+                    +-------------------+
            | PostgreSQL 14+    |  | Object Storage    |                    | Meta WhatsApp API |
            | (Prisma 7 ORM)    |  | (R2 / S3 / Local) |                    | (Async + Logs)    |
            +-------------------+  +-------------------+                    +-------------------+
```

---

## 2. Core Architectural Rules

### A. Strict Multi-Tenant Isolation
- Every tenant-scoped model (`Doctor`, `Appointment`, `Invoice`, `WhatsAppLog`, and staff `User`) carries `clinicId`.
- In all `/clinic` staff endpoints (`DOCTOR` and `RECEPTIONIST`), `clinicId` is read strictly from the verified JWT payload (`req.user.clinicId`), **never** from the request body or query parameters.
- `SUPER_ADMIN` endpoints under `/admin/*` are protected by `@Roles(Role.SUPER_ADMIN)` and operate across clinics for onboarding, verification, and quota monitoring.

### B. Idempotent Token Generation
Two patients scanning a clinic QR standee simultaneously must never receive the same daily token number.
1. `Appointment` enforces `@@unique([doctorId, appointmentDate, tokenNumber])` at the PostgreSQL level.
2. `AppointmentsService.bookToken` executes inside `prisma.$transaction`, querying the maximum `tokenNumber` for `(doctorId, appointmentDate)` and inserting `max + 1`.
3. If a concurrent transaction causes a Prisma `P2002` unique constraint conflict, the service retries up to 3 times automatically.

### C. Graceful WhatsApp Degradation
Booking and queue advancement **must never block or fail** if Meta's WhatsApp Cloud API is slow, rate-limited, or unconfigured:
1. PostgreSQL writes commit first and the HTTP response returns immediately.
2. `WhatsAppService.dispatchAsync` runs out-of-band (`setImmediate`) inside a `try/catch`.
3. Every attempt is recorded in `WhatsAppLog` with status `SENT`, `MOCK_SENT` (when `WHATSAPP_TOKEN` is absent in local dev/demo), or `FAILED` (with `errorMessage` and `retryCount`).
4. Super Admins can inspect failed logs and trigger retries from `/admin`.

### D. Zero-Login Booking & Patient Health Locker
- **Booking & Live Tracking**: Patients only provide `Name` + `10-digit Phone` (optional `Age`). The generated `Appointment.id` powers `/track/[tokenId]` with no login wall.
- **Historical Locker (`/my-visits`)**: Protected by OTP login (`POST /auth/patient/request-otp` + `verify-otp`). In development/demo without live SMS/WhatsApp OTP templates, the OTP is logged and returned in a `devOtp` field when `NODE_ENV !== 'production'` so demos run smoothly.

### E. File Storage Separation (R2 / S3 / Local)
- Prescriptions (`Prescription.imageUrl`) and PDF receipts (`Invoice.pdfUrl`) are never stored as blobs in PostgreSQL.
- `StorageService` uploads files to Cloudflare R2 / AWS S3 if `S3_ENDPOINT`, `S3_BUCKET`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` are configured; otherwise it writes safely to `backend/uploads/` and serves them via `/uploads/...`.

---

## 3. Clinic-First B2B2C Rollout Strategy
1. **Phase 1 (Weeks 1–3, Sprints 1–3)**: Onboard individual clinics via `/admin`, hand them their branded link (`/[clinicSlug]`) and printable QR standee, and run live queue + WhatsApp + 1-click PDF billing + camera Rx capture.
2. **Phase 2 (Week 4, Sprint 4)**: Activate `/doctors` directory (showing only `isVerified && isActive` clinics) + `/my-visits` patient health locker + `/ai-triage` Hindi/Hinglish symptom matcher.
