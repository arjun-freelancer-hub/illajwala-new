# 5-Minute Clinic Live Demo Script

Use this script when presenting Illajwala to a clinic owner or doctor.

---

## Pre-Demo Prep
1. Onboard the clinic from **`https://admin.illajwala.com`** (creates the clinic subdomain, Doctor login, and Receptionist login).
2. Confirm the clinic status pills show **`Verified`** (blue) and **`Active`** (green).
3. Open **`https://<slug>.illajwala.com/clinic/settings`**:
   - Upload the clinic **Logo** and optional **Bill Background / Letterhead**.
   - Verify the **Address**, **Phone**, and **Timings**.
   - Pick the clinic's **Theme Colors** & **Layout** (`Classic`, `Modern`, or `Minimal`).
4. Open **`https://<slug>.illajwala.com/clinic`** on your laptop and print the QR standee from **`https://<slug>.illajwala.com`** → **QR Standee** (encodes **`/book`**).

---

## Step 1: The QR Scan (30 seconds)
1. Ask the doctor to scan the QR standee on their phone (opens **`https://<slug>.illajwala.com/book`** — clean patient-only booking page with **no Counter Login**).
2. Point out the **`My Visits`** button where patients can view past prescriptions & bills.
3. Enter a name and 10-digit WhatsApp number → tap **Get Token Now**.
4. The phone jumps to **`/track/[tokenId]`** showing the live token number and waiting count.

## Step 2: Reception Payment & Queue Reordering (45 seconds)
1. On your laptop (`/clinic`), point out the new token in the **Waiting Queue**.
2. Tap **Mark Paid** (choose Full Fee or Minimum Registration ₹100 / ₹200) → the card turns **green** (`PAID ₹...`).
3. Use the **`↑` / `↓`** arrows (or **Move Next Up**) to prioritize the paid patient in the queue.
4. Tap **Call Next Token** → watch the patient's phone update **live via WebSockets** without refreshing!
5. Tap **+15m Delay** to show live delay broadcasting.

## Step 3: Branded Paperless Billing & Rx (45 seconds)
1. Inside the **In Consultation** card, tap **Snap / Rx** to capture a handwritten pad photo (uploaded to **Cloudflare R2**).
2. Tap **Bill ₹...** → review the **A5 Receipt Preview** showing the clinic's **Logo, Full Address, and custom Bill Background** → tap **Confirm & Send**.
3. Open the generated PDF receipt URL (`https://assets.illajwala.com/receipts/...`) to show the final paperless bill.
