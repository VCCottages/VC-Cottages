# 🚀 VC Cottages — Pre-Launch Checklist

> **Crucial Pre-Launch Action Item**
>
> **Task:** Complete Google Business Profile Verification & Update Review Link
> **Status:** ⏳ Pending user confirmation with Google
> **Target:** Before final production domain rollout

---

### 0. 🌐 Custom Domain Setup (`vccottages.com` via Spaceship & Vercel)
- [x] **Codebase updated for `vccottages.com`**:
  - `src/lib/siteUrl.ts` fallback set to `https://vccottages.com`
  - Automated emails and calendar feeds set to `vccottages.com`
  - Local `.env` and `.env.example` canonical URL updated
- [ ] **Vercel Project Domain Linking**:
  1. Open [Vercel Dashboard](https://vercel.com) → Select **VC Cottages** project.
  2. Navigate to **Settings** → **Domains**.
  3. Add `vccottages.com` (Vercel will recommend adding `www.vccottages.com` with redirect).
- [ ] **Spaceship DNS Configuration**:
  1. Log into your [Spaceship Dashboard](https://spaceship.com) → **Domain List** → **vccottages.com** → **Advanced DNS**.
  2. Remove default Spaceship parking `A` records (e.g. `54.149.79.189`, `34.216.117.25`).
  3. Add the Vercel DNS records:
     - **Record 1 (Apex):** Type: `A`, Host: `@`, Value: `76.76.21.21`, TTL: `1 min` (or Automatic)
     - **Record 2 (Subdomain):** Type: `CNAME`, Host: `www`, Value: `cname.vercel-dns.com`, TTL: `1 min` (or Automatic)
  4. Save changes and wait 2–5 minutes for SSL certificates to provision.
- [ ] **Vercel Production Environment Variables**:
  - `NEXT_PUBLIC_SITE_URL`: `https://vccottages.com`
  - `NEXTAUTH_URL`: `https://vccottages.com`
- [ ] **Google Cloud OAuth Console**:
  - Open Google Cloud Console → APIs & Services → Credentials → Your OAuth 2.0 Client.
  - Add Authorized JavaScript Origins: `https://vccottages.com`, `https://www.vccottages.com`
  - Add Authorized Redirect URIs: `https://vccottages.com/api/auth/callback/google`, `https://www.vccottages.com/api/auth/callback/google`

---

### 1. 📍 Google Business Profile & Reviews (High Priority)
- [ ] Complete Google Business Profile verification for **VC Cottages** (address: *Bengal 7 Acre, near Bengal Tea Factory, Coonoor, The Nilgiris*).
- [ ] Once verified, open your Google Business Profile dashboard on [business.google.com](https://business.google.com).
- [ ] Click **"Ask for reviews"** / **"Get more reviews"** to copy your direct review link (looks like: `https://g.page/r/.../review` or `https://search.google.com/local/writereview?placeid=...`).
- [ ] Update your production environment variables (e.g. in Vercel dashboard and `.env`):
  ```env
  GOOGLE_REVIEW_URL="https://g.page/r/YOUR_VERIFIED_LINK/review"
  NEXT_PUBLIC_GOOGLE_REVIEW_URL="https://g.page/r/YOUR_VERIFIED_LINK/review"
  ```
- [ ] Test the link on the live site (`/#reviews` and checkout thank-you emails) to ensure it opens the direct review composer.

---

### 2. 💳 Payments & Booking Verification
- [ ] Verify UPI ID `vccottage@kbl` is active and receiving payments.
- [ ] Confirm pricing rules (Royal Misty Villa from ₹16,000/night for 10 adults + ₹500/extra adult up to 15 adults; Royal Blossom Villa from ₹12,500/night for 12 adults + ₹500/extra adult up to 16 adults; Bedrooms from ₹2,750 / ₹2,500 per night).
- [ ] Test UPI QR code generation and 25% advance / 100% full payment flows.

---

### 3. 📧 Automated Email & Auto-mail System
- [ ] Verify Gmail App Password in `SMTP_PASS` is active.
- [ ] Test booking confirmation emails, payment verification alerts, and checkout review auto-mail via `/admin` → Email & Auto-mail tab.

---

### 4. 🔒 Host Passcode & Security
- [ ] Verify `HOST_PASSCODE` in production.
- [ ] Verify database connection (`DATABASE_URL` Neon Postgres pooler).

