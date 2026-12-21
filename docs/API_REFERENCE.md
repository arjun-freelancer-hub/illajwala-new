# Illajwala API & WebSocket Reference

Production Base URL: `https://api.illajwala.com/api`  
Local Base URL: `http://localhost:4000/api`  
Frontend route constants: `frontend/src/lib/endpoints.ts` (`API_ENDPOINTS`)

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/login` | Public | Phone + password login for `SUPER_ADMIN`, `DOCTOR`, `RECEPTIONIST` |
| `POST` | `/auth/patient/request-otp` | Public | Sends 6-digit OTP to patient phone (dispatched via WhatsApp/log) |
| `POST` | `/auth/patient/verify-otp` | Public | Verifies OTP and issues `PATIENT` JWT |
| `GET` | `/auth/me` | Authenticated | Returns current user + clinic/doctor context |

---

## 2. Super Admin (`/api/admin`) — `SUPER_ADMIN` only

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/admin/stats` | Platform counts (clinics, verified active, today's tokens, WhatsApp usage) |
| `GET` | `/admin/clinics` | List all clinics with doctors, staff, branding, domain & usage stats |
| `POST` | `/admin/clinics` | Onboard clinic + subdomain slug + initial Doctor & Receptionist credentials |
| `PATCH` | `/admin/clinics/:id/verify` | Toggle `isVerified` |
| `PATCH` | `/admin/clinics/:id/toggle-active` | Toggle `isActive` (inactive clinics block staff/doctor logins) |
| `PATCH` | `/admin/clinics/:id/domain` | Update `slug`, `customDomain`, and `customDomainVerified` |
| `PATCH` | `/admin/clinics/:id/branding` | Update clinic landing page & bill branding JSON |
| `PATCH` | `/admin/clinics/:id/profile` | Update clinic name, address, locality, city, phone & timings |
| `POST` | `/admin/clinics/:id/upload-asset?kind=logo\|banner\|bill-bg` | Upload clinic logo, banner, or bill background directly to Cloudflare R2 |
| `POST` | `/admin/clinics/:clinicId/doctors` | Add another doctor under an existing hospital/clinic |
| `PATCH` | `/admin/clinics/:clinicId/doctors/:doctorId` | Update doctor details, login phone, or reset password |
| `POST` | `/admin/clinics/:clinicId/staff` | Add another receptionist/counter staff login under a clinic |
| `PATCH` | `/admin/clinics/:clinicId/staff/:userId` | Update receptionist/staff name, login phone, or reset password |
| `GET` | `/admin/whatsapp-logs` | Recent WhatsApp delivery logs across clinics |
| `POST` | `/admin/whatsapp-logs/:id/retry` | Retry a failed WhatsApp message |

---

## 3. Public Clinic, Settings & Directory (`/api/clinics`, `/api/doctors`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/clinics/by-domain?host=...` | Public | Resolve a custom domain to `{ id, name, slug, customDomainVerified }` |
| `GET` | `/clinics/:slug` | Public | Fetch clinic profile, branding, doctors, fees & today's live token count |
| `GET` | `/clinics/me/settings` | `DOCTOR`, `RECEPTIONIST` | Fetch own clinic's domain, address & branding settings |
| `PATCH` | `/clinics/me/domain` | `DOCTOR`, `RECEPTIONIST` | Update own clinic's `customDomain` (resets verification until admin confirms DNS) |
| `PATCH` | `/clinics/me/branding` | `DOCTOR`, `RECEPTIONIST` | Update own clinic's theme colors, layout, copy, logo, banner & bill background |
| `PATCH` | `/clinics/me/profile` | `DOCTOR`, `RECEPTIONIST` | Update own clinic's name, address, locality, city, phone & timings |
| `POST` | `/clinics/me/upload-asset?kind=logo\|banner\|bill-bg` | `DOCTOR`, `RECEPTIONIST` | Upload JPG/PNG/WebP image to Cloudflare R2; returns `{ url, kind }` |
| `GET` | `/clinics/me/staff` | `DOCTOR`, `RECEPTIONIST` | List all counter/receptionist staff logins for own clinic |
| `POST` | `/clinics/me/staff` | `DOCTOR`, `RECEPTIONIST` | Add a new counter/receptionist staff login (`name`, 10-digit `phone`, `password`) |
| `PATCH` | `/clinics/me/staff/:userId` | `DOCTOR`, `RECEPTIONIST` | Update a counter staff login's name, phone, or reset password |
| `DELETE` | `/clinics/me/staff/:userId` | `DOCTOR`, `RECEPTIONIST` | Remove a counter staff login (cannot remove your own active account) |
| `GET` | `/doctors/filters?city=...` | Public | Returns distinct sorted `{ localities, specialties }` from verified active clinics |
| `GET` | `/doctors` | Public | Search verified active doctors by `city`, `locality`, `specialty`, `q` |

---

## 4. Appointments & Live Queue (`/api/appointments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/appointments/book` | Public | No-login booking (`clinicId`, `doctorId`, `patientName`, `patientPhone`, `patientAge?`, `appointmentDate?`) |
| `GET` | `/appointments/track/:id` | Public | Live token status, current serving token, tokens ahead (respects `queueOrder`), delay, Rx & Invoice URLs |
| `POST` | `/appointments/walk-in` | `DOCTOR`, `RECEPTIONIST` | Quick counter walk-in using JWT `clinicId` |
| `GET` | `/appointments/queue` | `DOCTOR`, `RECEPTIONIST` | Waiting, In Consultation, Completed & No-Show lists (optional `?doctorId=...`, sorted by `queueOrder`, `tokenNumber`) + `clinic.branding` + `clinicDoctors` |
| `POST` | `/appointments/call-next` | `DOCTOR`, `RECEPTIONIST` | Completes current token, activates next token in rearranged order, fires WhatsApp alert & Socket.io update |
| `POST` | `/appointments/delay` | `DOCTOR`, `RECEPTIONIST` | Adds/clears `delayMinutes` and broadcasts update |
| `PATCH` | `/appointments/:id/status` | `DOCTOR`, `RECEPTIONIST` | Update status (`CHECKED_IN`, `NO_SHOW`, `CANCELLED`, `COMPLETED`) |
| `PATCH` | `/appointments/:id/payment` | `DOCTOR`, `RECEPTIONIST` | Mark consultation / registration fee paid (`{ feePaid, paidAmount? }`); auto checks in `BOOKED` patients |
| `POST` | `/appointments/reorder` | `DOCTOR`, `RECEPTIONIST` | Persist custom waiting queue order (`{ doctorId?, appointmentDate?, orderedIds }`) |

---

## 5. Billing & Prescriptions

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/billing` | `DOCTOR`, `RECEPTIONIST` | Creates `Invoice` + generates branded A5 PDF receipt (with logo, address & optional bill background) uploaded to R2 |
| `GET` | `/billing/:appointmentId` | `DOCTOR`, `RECEPTIONIST`, `PATIENT` | Fetches invoice JSON |
| `POST` | `/prescriptions/upload` | `DOCTOR`, `RECEPTIONIST` | Multipart Rx photo upload to R2 -> triggers `visit_summary` WhatsApp |
| `POST` | `/prescriptions/digital` | `DOCTOR`, `RECEPTIONIST` | Save structured digital Rx (`diagnosis`, `medicines`, `notes`, `followUpDate`) -> triggers `visit_summary` WhatsApp |

---

## 6. Patient Portal & AI Triage

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/patient/my-visits` | `PATIENT` | Returns all visits, invoices, and prescriptions matching the patient's verified phone |
| `POST` | `/ai-triage` | Public | Maps Hindi/Hinglish/English symptoms to matching specialty |

---

## 7. WebSocket Events (Socket.io)

- **Client → Server**: `joinQueueRoom` with `"<doctorId>_<YYYY-MM-DD>"`
- **Server → Client**: `queueUpdated`
  ```json
  {
    "doctorId": "...",
    "appointmentDate": "2026-12-22",
    "currentToken": 4,
    "delayMinutes": 15,
    "totalWaiting": 7
  }
  ```
