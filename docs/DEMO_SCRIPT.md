# 5-Minute Patna Clinic Demo Script

Use this script when walking into a clinic (e.g. Boring Road / Kankarbagh) after Sprint 3 is running.

---

## Pre-Demo Prep
1. Open `/clinic` on your laptop and log in as the Receptionist (`9876543211` / `Staff@123`).
2. Keep the clinic's printed QR standee (generated from `/city-care` -> **Print QR Standee**) on the table.
3. Have a blank prescription pad and pen ready on the desk.

---

## Step 1: The QR Scan (30 seconds)
1. Ask the doctor to scan the QR standee with their phone camera (opens `/city-care`).
2. Enter the doctor's own name and 10-digit WhatsApp number, and tap **Book Token**.
3. The phone immediately navigates to `/track/[tokenId]` showing their token number, and their phone receives the `booking_confirmed` WhatsApp message (or simulated log in dev).

## Step 2: The Crowd Reducer (30 seconds)
1. On your laptop (`/clinic`), point out that the new token appeared on the **Waiting** board immediately.
2. Tap **Call Next Token**.
3. Watch the doctor's phone screen update **live without refreshing** via WebSockets. Explain that when a patient is 3 tokens away, WhatsApp automatically nudges them to reach the clinic so the waiting room stays calm.
4. Optionally tap **+15m Delay** to show live delay broadcasting.

## Step 3: The Paperless Handoff (30 seconds)
1. In the **In Consultation** card on `/clinic`, tap **Upload Rx Photo** and snap a photo of the handwritten pad on the desk (or upload a test image).
2. Tap **Bill ₹500 (UPI)** -> **Generate Receipt**.
3. Show the generated A4/thermal PDF receipt and the combined `visit_summary` WhatsApp notification containing the Bill + Prescription links—all completed in under 90 seconds.
