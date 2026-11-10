# 🚀 VC Cottages — Pre-Launch Checklist

> **Crucial Pre-Launch Action Item**
>
> **Task:** Complete Google Business Profile Verification & Update Review Link
> **Status:** ⏳ Pending user confirmation with Google
> **Target:** Before final production domain rollout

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
- [ ] Confirm pricing rules (Villa @ ₹25,000/night, Bedroom @ ₹3,500/night).
- [ ] Test UPI QR code generation and 25% advance / 100% full payment flows.

---

### 3. 📧 Automated Email & Auto-mail System
- [ ] Verify Gmail App Password in `SMTP_PASS` is active.
- [ ] Test booking confirmation emails, payment verification alerts, and checkout review auto-mail via `/admin` → Email & Auto-mail tab.

---

### 4. 🔒 Host Passcode & Security
- [ ] Verify `HOST_PASSCODE` in production.
- [ ] Verify database connection (`DATABASE_URL` Neon Postgres pooler).

