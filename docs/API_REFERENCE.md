# Illajwala API & WebSocket Reference

Base URL (Local): `http://localhost:4000/api`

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
| `GET` | `/admin/stats` | Platform counts (clinics, verified clinics, today's tokens, WhatsApp usage) |
| `GET` | `/admin/clinics` | List all clinics with doctor counts and WhatsApp quota usage |
| `POST` | `/admin/clinics` | Onboard clinic + slug + initial Doctor & Receptionist credentials |
| `PATCH` | `/admin/clinics/:id/verify` | Toggle `isVerified` |
| `PATCH` | `/admin/clinics/:id/toggle-active` | Toggle `isActive` |
| `GET` | `/admin/whatsapp-logs` | Recent WhatsApp delivery logs across clinics |
| `POST` | `/admin/whatsapp-logs/:id/retry` | Retry a failed WhatsApp message |

---

## 3. Public Clinic & Directory (`/api/clinics`, `/api/doctors`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/clinics/:slug` | Public | Fetch clinic profile, doctors, timings, consultation fees, and today's live token count |
| `GET` | `/doctors` | Public | Search verified active doctors by `city`, `locality`, `specialty`, `q` |

---

## 4. Appointments & Live Queue (`/api/appointments`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/appointments/book` | Public | No-login booking (`clinicId`, `doctorId`, `patientName`, `patientPhone`, `patientAge?`, `appointmentDate?`) |
| `GET` | `/appointments/track/:id` | Public | Live token status, current serving token, tokens ahead, delay, Rx & Invoice URLs |
| `POST` | `/appointments/walk-in` | `DOCTOR`, `RECEPTIONIST` | Quick counter walk-in using JWT `clinicId` |
| `GET` | `/appointments/queue` | `DOCTOR`, `RECEPTIONIST` | Waiting, In Consultation, Completed lists for a doctor & date |
| `POST` | `/appointments/call-next` | `DOCTOR`, `RECEPTIONIST` | Completes current token, activates next token, fires 3-away WhatsApp alert, emits Socket.io event |
| `POST` | `/appointments/delay` | `DOCTOR`, `RECEPTIONIST` | Sets/adds `delayMinutes` (+15 mins) and broadcasts update |
| `PATCH` | `/appointments/:id/status` | `DOCTOR`, `RECEPTIONIST` | Update status (`CHECKED_IN`, `NO_SHOW`, `CANCELLED`, `COMPLETED`) |

---

## 5. Billing & Prescriptions

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/billing` | `DOCTOR`, `RECEPTIONIST` | Creates `Invoice` + generates PDF receipt (`pdfUrl`) |
| `GET` | `/billing/:appointmentId` | `DOCTOR`, `RECEPTIONIST`, `PATIENT` | Fetches invoice JSON |
| `POST` | `/prescriptions/upload` | `DOCTOR`, `RECEPTIONIST` | Multipart photo upload + optional digital fields -> triggers `visit_summary` WhatsApp |
| `POST` | `/prescriptions/digital` | `DOCTOR`, `RECEPTIONIST` | Save structured digital Rx (`diagnosis`, `medicines`, `notes`, `followUpDate`) -> triggers `visit_summary` WhatsApp |

---

## 6. Patient Portal & AI Triage

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/patient/my-visits` | `PATIENT` | Returns all visits, invoices, and prescriptions matching the patient's verified phone |
| `POST` | `/ai-triage` | Public | Maps Hindi/Hinglish/English symptoms to matching Patna directory specialty |

---

## 7. WebSocket Events (Socket.io)

- **Client -> Server**: `joinQueueRoom` with payload `"<doctorId>_<YYYY-MM-DD>"`
- **Server -> Client**: `queueUpdated` with payload:
  ```json
  {
    "doctorId": "...",
    "appointmentDate": "2026-12-01",
    "currentToken": 4,
    "delayMinutes": 15,
    "totalWaiting": 7
  }
  ```
