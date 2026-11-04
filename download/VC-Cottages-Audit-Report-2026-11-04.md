# VC Cottages — Full Site Audit Report
**Date:** 4 Nov 2026 (IST) · **Auditor scope:** QA / beta / security / content
**Tested against:** local dev server `http://localhost:3000` (the public URL https://ooty-royal-mist-retreat.space-z.ai currently returns **410 Gone — "Recycled"**, see REL-01)
**Method:** full source review (src/, prisma/, next.config, Caddyfile, git index) + live black-box testing (curl API probes, Chromium at 360/1440 px, full booking journey, admin panel) + one labelled UI test booking (ORM-U8SHOT). No live/destructive tests on real data; all bookings created were named TEST – DELETE and cancelled.

---

## 1. Executive summary

**Health score: 4 / 10 — Verdict: NOT READY to launch.**

The guest-facing experience is genuinely good — the booking journey, taxi popup, UPI QR + tap-to-pay, mobile layout and theming all work — but the site is held together by client-side trust. Every admin/data API is wide open to the internet, the admin "login" displays its own password on screen, the production URL is dead, and a guest who pays by UPI can end up with money sent and no booking. Any one of the top 3 risks below is launch-blocking.

**Top 5 risks (plain language):**
1. **The entire admin area is unprotected.** Anyone on the internet can list every booking with guest names/phones/emails/UPI references, cancel bookings, mark payments as "verified", read inquiries, and block your calendar dates. The passcode (`royal2026`) is printed on the login screen itself.
2. **The production site is offline.** The public URL returns 410 Gone ("Recycled"). Right now the site exists only on the dev machine.
3. **Guests pay before the booking exists.** The UPI payment happens at step 3; the booking row is only created when they submit the UTR. If the dates sell out in between, the API rejects the booking — money already left the guest's account. There is also no email/SMS/WhatsApp confirmation, so a guest who closes the tab has no record.
4. **Room-type overbooking is possible.** The server counts only "total bedrooms sold per night", not which type. I booked the single Master Suite twice and the 2 Ground-Floor bedrooms three times for the same night — all accepted.
5. **Fake bookings need zero payment and there's no rate limiting.** Anyone can script thousands of "confirmed" bookings and black out your calendar indefinitely.

---

## 2. Scorecard

| Area | Score /10 | One-line rationale |
|---|---|---|
| Functionality | 7 | All flows work E2E; minor traps (calendar dead-clicks, step reset on failure) |
| Security | 2 | All data/mutation APIs unauthenticated; decorative login; passcode printed on screen; secrets in git |
| Mobile UX | 8 | Clean at 360–390 px, sticky bars coexist, 4 theme combos legible |
| Accessibility | 6 | Labels/alts/ARIA good; no focus trap, no reduced-motion, 36px targets |
| Performance | 4 | 11 MB of raw JPEGs, no next/image, no sitemap; QR+heavy libs in bundle |
| SEO | 3 | Site offline; hash-only routing; no sitemap/JSON-LD/OG image; NAP inconsistencies |
| Content | 5 | Strong copy but misleading claims (96 "verified" reviews, "pay nothing today"), Acra/Acre, ORM-/old email remnants |
| Reliability | 3 | Production 410; no notifications, backups or monitoring |
| Legal | 4 | No privacy/terms/refund pages; DPDP exposure; GST display unverified; review claims risky |

---

## 3. Findings

Severity: 🔴 Critical · 🟠 High · 🟡 Medium · ⚪ Low. Status: VERIFIED (reproduced or seen in code/live) · SUSPECTED (needs confirmation).

### C. Security (highest priority)

**SEC-01 🔴 VERIFIED — All bookings readable by anyone (guest PII dump)**
- Location: `src/app/api/bookings/route.ts:11-19` (GET)
- Repro: `curl http://localhost:3000/api/bookings` → 200 with every booking: name, email, phone, dates, amounts, **UPI/UTR reference**, special requests.
- Expected: 401/403 without host session. Actual: full dump. This endpoint also feeds the admin dashboard, so it must serve both after a real auth layer exists.
- Fix: session-based auth (signed HttpOnly cookie set by `/api/admin/auth`) checked in middleware for all `/api/*` except public availability/booking-create. Effort **M**.

**SEC-02 🔴 VERIFIED — Anyone can cancel any booking or mark any payment VERIFIED**
- Location: `src/app/api/bookings/[id]/route.ts` (PATCH)
- Repro: `curl -X PATCH /api/bookings/<id> -d '{"status":"CANCELLED"}'` → 200; same with `{"paymentStatus":"VERIFIED"}` → 200 (payment spoofing — a "paid" status without any money moving).
- Fix: same auth layer; never trust client for payment verification. Effort S once SEC-01 auth exists.

**SEC-03 🔴 VERIFIED — Inquiries, config-requests and blocked-dates fully open**
- Locations: `src/app/api/inquiries/route.ts` (GET leaks inquiry PII), `inquiries/[id]` (PATCH), `config-requests` (GET leaks owner name/phone + all change requests; POST spam), `config-requests/[id]` (PATCH/DELETE), `blocked-dates` (POST/DELETE — **anyone can block or unblock any date**, i.e. inventory sabotage).
- Repro: unauthenticated POST `/api/blocked-dates {"date":"2099-01-01"}` → 200 (cleaned up afterwards).
- Fix: auth layer (same as SEC-01). Effort S after auth exists.

**SEC-04 🔴 VERIFIED — The host login is decorative and leaks its own password**
- Locations: `src/components/cottage/views/AdminView.tsx:60,93` ("Hint for the demo: royal2026" toast + "Demo passcode: royal2026" printed on the public login card); `src/app/api/admin/auth/route.ts:5` (`process.env.HOST_PASSCODE ?? "royal2026"` — no env file sets it, so the code default IS the password); gate is `sessionStorage.setItem("orm-admin-ok","1")` — client-side only; 6 rapid wrong attempts → no lockout, no rate limit.
- Fix: remove hints, set a strong secret via env, rate-limit the endpoint, replace sessionStorage gate with a real HttpOnly session cookie the APIs verify. Effort **M**.

**SEC-05 🟠 VERIFIED — Booking creation has no rate limit, captcha or verification; unpaid bookings block inventory**
- Location: `src/app/api/bookings/route.ts` (POST creates `status:"CONFIRMED", paymentStatus:"PENDING"` immediately).
- Repro: 7 instant test bookings created via curl, each blocking real dates with zero payment.
- Fix: rate-limit per IP/phone (e.g. 3/day), add a hold window with auto-release (e.g. cancel CONFIRMED+PENDING after 12h if unverified — cron or lazy check at availability time). Effort M.

**SEC-06 🟡 VERIFIED — `.env` and `db/custom.db` (guest PII) are committed to git**
- Evidence: `git ls-files` lists both. No remote is configured today, but any push (GitHub backup, CI) leaks guest data and DATABASE_URL.
- Fix: `git rm --cached`, add to .gitignore (db file), rotate the admin passcode. Effort S.

**SEC-07 🟡 VERIFIED (dev; prod unverifiable — site down) — No security headers**
- No CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy anywhere (next.config.ts has none, Caddyfile none, no middleware.ts). `X-Powered-By: Next.js` exposed. Clickjacking risk is low (no session), but headers are free wins.
- Fix: headers in next.config `headers()` or Caddy. Effort S.

**SEC-08 ⚪ VERIFIED — Prisma query logging on** (`src/lib/db.ts` `log:['query']`) → guest PII written to server logs (visible in dev.log). Fix: remove in production. Effort S.

**SEC-09 ⚪ VERIFIED — UTR not unique-checked**: the same UPI reference can be attached to multiple bookings; only manual reconciliation catches it. Effort S (unique index + friendly 409).

**SEC-10 ⚪ VERIFIED — robots.txt doesn't `Disallow: /api/`** (all endpoints crawlable). Effort S.

**SEC-11 ⚪ VERIFIED — Stored XSS is escaped by React (no exec), payloads store verbatim** (`<script>alert(1)</script>` accepted in name/specialRequests and rendered inert). Recommend trimming/flagging anyway. Not exploitable today. Effort S.

### A/B. Functional + business logic

**BIZ-01 🟠 VERIFIED — Room-type inventory not enforced (overbooking)**
- Location: `src/app/api/bookings/route.ts:83-102` counts only total rooms/night (`roomSold >= ROOMS_TOTAL`); `roomTypeId` is used for pricing only.
- Repro: 2× Master Suite (property has 1) accepted for 25 Nov; 3× Ground Floor Bedroom (has 2) accepted for 26 Nov. All cancelled afterwards.
- Fix: per-type per-night counters (gf 2 / ff 2 / suite 1) in the conflict check + availability API. Effort **M**.

**BIZ-02 🟠 VERIFIED — Guest pays before the booking exists**
- Flow: step 3 shows QR/amount → guest pays in UPI app → types UTR → only then POST /api/bookings. If dates were taken meanwhile → 409 → UI toast "Booking failed" and step reset to 1. Money is already gone; no hold, no warning, no refund path. Combined with no email confirmation, worst case is: paid + no booking + no record.
- Fix: create booking first (`AWAITING_PAYMENT`, 30-60 min hold), then pay; or at minimum warn + capture contact before payment. Effort **M** (ties into REL-02 notifications).

**BIZ-03 🟠 VERIFIED — Unverified payment still "CONFIRMED"**: booking blocks dates while `paymentStatus=PENDING`; fine as a business rule, but needs the auto-release from SEC-05 to avoid free calendar DoS. Effort S (after SEC-05).

**BIZ-04 🟡 VERIFIED (code) — Server "today" is UTC, not IST**
- `bookings/route.ts:61` uses `new Date().toISOString().slice(0,10)`. Between 00:00–05:30 IST, UTC date = yesterday → same-day check-in passes server-side while the UI calendar (local) blocks it; message says "future date" though today is accepted. Fix: compute Asia/Kolkata date. Effort S.

**BIZ-05 ⚪ SUSPECTED (not reproduced) — check-then-create race**: conflict check and `create` are not in one transaction. A 5-way parallel POST test produced exactly 1 success + 4×409 (SQLite serializes writes in this single-process deployment). Re-test under production build/multi-instance. Effort S (wrap in transaction).

**BIZ-06 ⚪ VERIFIED (code) — Enter-key double-submit**: step-3 form `onSubmit` calls `placeBooking()` without checking `placing`; rapid Enter can fire twice (mouse path is guarded by `disabled`). Room mode could create a duplicate booking. Effort S.

**FUN-01 ✔ VERIFIED OK** — Header/nav/footer/hero CTAs all navigate; `wa.me/919489392414` links correct with prefilled text; `tel:`/`mailto:` valid; mobile menu contains "Check dates" CTA (known issue #8 **not reproduced** — works at 360px).

**FUN-02 ✔ VERIFIED OK — Full journey E2E**: dates → details → taxi popup (Yes → 4 services selectable, No → straight to payment) → payment (plans math correct: ₹25,000 / ₹6,250 + ₹18,750) → UTR gate → confirmation with code, taxi list, GSTIN, WhatsApp deep link. Admin saw the booking and cancelled it. UI test booking: **ORM-U8SHOT**.

**FUN-03 ✔ VERIFIED OK — Calendar/server edge cases**: past dates & blocked dates disabled; 15-night selection refused in UI and API; 0/21 guests and 4-in-a-room rejected; checkout-before-checkin rejected; villa correctly 409s over room-booked nights and vice-versa; 1–14 nights enforced.

**FUN-04 🟡 VERIFIED — Calendar dead-click trap**: after picking a check-in, clicking any date >14 nights out silently does nothing (and can't restart the range — only dates ≤ check-in restart). No feedback; users get "stuck". Fix: toast/hint or allow any click to restart. Effort S.

**FUN-05 ✔ VERIFIED OK** — Gallery albums/chips/counts, lightbox arrows/Escape, "View all 22 photos" all work.

**FUN-06 ⚪ VERIFIED** — Inquiry form: short message → server 400 but UI shows a generic error (specific message dropped). Effort S.

**FUN-07 ⚪ VERIFIED** — Refresh mid-booking keeps `#booking` but resets to step 1 with data loss. Acceptable; note only.

**FUN-08 ⚪ VERIFIED** — Booking failure always resets to step 1 even when the issue was UTR/validation at step 3. Effort S (stay on step, show reason).

### UPI payments (user-reported "UPI apps not opening")

**UPI-01 🟠 VERIFIED (code + desktop) — Deep-link encoding & environment caveats; real-device test required**
- Generated link: `upi://pay?pa=vccottage%40kbl&pn=VC+Cottages&am=25000.00&cu=INR&tn=Stay+booking+payment`. Spaces are encoded as `+` (URLSearchParams) and `@` as `%40`. Several UPI apps (notably some Paytm/BHIM builds) treat `+` literally or choke — NPCI-style links conventionally use `%20`. Plausible contributor to "not opening" on some Androids. Fix: encode with `encodeURIComponent`-style `%20` (S).
- The tap handler itself is correct: direct navigation in the user gesture (`window.location.href`), Android `intent://…#Intent;scheme=upi;end` hand-off, iOS raw `upi://`, desktop intentionally shows a "scan the QR" toast. **Cannot be verified here** — needs real GPay/PhonePe/Paytm on Android + iOS, including inside WhatsApp/Instagram in-app browsers (the most common real-world failure; the site already shows a fallback tip after tapping).
- Desktop behavior is by design (no UPI apps on laptops) — if your report came from a laptop, that's the expected fallback, not a bug.

**UPI-02 🟡 VERIFIED (design)** — UPI apps may let the payer edit the pre-filled amount before confirming; only manual verification catches a short payment. Note for Reception SOP.

**UPI-03 ⚪ VERIFIED** — Switching FULL↔ADVANCE after typing a UTR isn't guarded (UTR may refer to the other amount). Effort S.

### H. Content & branding

**CON-01 🟡 VERIFIED — Old-brand remnants after the rename**: site/header/footer/title all say "VC Cottages" ✓, but: email `ootyroyalmistretreat@gmail.com` (footer + About + configDoc), confirmation codes `ORM-…`, localStorage key `orm-brand`, `public/images/vg-logo.svg` (old "VG Cottage" mark) still shipped, `prisma/schema.prisma` comment "Ooty Royal Mist Retreat". GSTIN prefix `33AIBPC…` doesn't match "VC" — presumably the legal entity's PAN; confirm against the certificate. Effort S–M.

**CON-02 🟡 VERIFIED — Address spelling inconsistent on the same page**: contact block says "Bengal 7 **Acra**, Near **Begal** Tea Factory" while the footer copyright 3 lines below says "Bengal 7 **Acre**"; description and metadata use "Acre". Pick the real spelling (check the owner's address/GBD) and unify. Effort S.

**CON-03 🟡 VERIFIED — GSTIN `33AIBPC7538GlZL` contains a lowercase "l"** (13th char). GSTINs are uppercase-only; char 13 should be an entity digit (1-9) or letter A-J. Likely typo for `1`/`I`/`L`. Displayed in footer, payment step and confirmations — verify against the GST certificate before invoicing. (Earlier instruction was to keep it as-is; flagging because it will fail validation.) Effort S.

**CON-04 🟠 VERIFIED — Unverifiable marketing claims**: "4.88 · **96 verified guest reviews**" (only 6 hardcoded reviews exist; their actual average is **4.83**; no verification system), "Booked 9× this month", "Guest favourite · 2026", "Superhost since 2022" (Airbnb trademark), "250+ weekends hosted", "over 300 weekends hosted, zero bad ones", "Weekends fill up 4–6 weeks ahead". All in `src/lib/cottage.ts` constants. Consumer-protection + trust risk. Fix: use only real numbers; reword badges. Effort S.

**CON-05 🟠 VERIFIED — Contradictory payment promise**: About page CTA says "**pay nothing today** until checkout confirmation" while step 3 *requires* full or 25% UPI payment before confirmation. Highest-risk sentence on the site. Effort S.

**CON-06 🟡 VERIFIED — "Instant booking confirmation" / "confirmed straight away"** vs the confirmation screen's own "Verification pending" badge. Reword to "instant booking, payment verified by Reception". Effort S.

**CON-07 🟡 VERIFIED — Missing pages**: no Privacy Policy, Terms, Cancellation/Refund policy page, or House Rules page (only a 3-card summary on the Cottage view). The 24h cancellation rule is consistent everywhere it appears ✓. DPDP Act 2023 consent notice absent (no analytics/cookies in use, which helps). Effort M.

**CON-08 ⚪ VERIFIED** — Fake "1" notification badge on the WhatsApp float (dark pattern). Effort S.

**CON-09 ✔ VERIFIED OK** — Breakfast/driver-room/hot-water/Wi-Fi/check-in-out/cancellation claims are consistent across home, cottage, FAQ, booking and confirmation. Villa-vs-sum-of-rooms premium (₹25,000 vs 5×₹3,000) is never explained next to the price — one line of copy would fix it. Effort S.

**CON-10 ⚪ VERIFIED** — "Sleeps 20" (villa) vs "2 adults + 1 child" ×5 rooms = 15 vs About page "Group bigger than 15?" — three capacity stories. Pick one canon (e.g. "up to 20 with extra beds — 15 in beds, rest on mattresses") and use it everywhere. Effort S.

### D/E. UI/UX, mobile, accessibility

**UX-01 ✔ VERIFIED OK at 360 px** — no horizontal overflow; hero, forms, payment (QR 176px, Tap-to-pay 52px tall), taxi popup, footer all clean; sticky Reserve bar doesn't collide with the WhatsApp float (verified geometry); 4 theme combinations (royal/classic × light/dark) legible.

**ACC-01 🟡 VERIFIED — No focus trap / focus move in the taxi popup & lightbox** (Escape works, background remains tab-reachable). Effort S–M.

**ACC-02 ⚪ VERIFIED — No `prefers-reduced-motion` handling** (fade-up animations always run). Effort S.

**ACC-03 ⚪ VERIFIED OK** — labels, alt text, aria-pressed/aria-labels, calendar day labels, heading order all present; tap targets 36px (passes WCAG AA 24px minimum; below the 44px mobile ideal); `document.title` static across views.

### F. Performance

**PERF-01 🟠 VERIFIED — 11 MB of unoptimized JPEGs; `next/image` never used (0 matches)**. Hero `exterior.jpeg` is 816 KB; several 700–920 KB images; no srcset/WebP/AVIF; gallery loads all 22 at full size. Heavy on Indian mobile 4G. Fix: next/image + pre-resized assets. Effort M.

**PERF-02 🟡 VERIFIED (dev-mode caveat)** — bundle carries unused scaffold libs (recharts, mdxeditor, dnd-kit, syntax highlighter…); measure on a production build. Panorama iframe is properly poster-gated ✓. Effort M.

**PERF-03 ⚪** — Compression/caching/CDN unverifiable while the site is down (manual check on deploy).

### G. SEO

**SEO-01 🟡 VERIFIED — Single-page hash routing**: only `/#home` exists for crawlers; gallery/booking/cottage content not separately indexable; no per-view `<title>`; no canonical; no OG image; no Twitter card; **no JSON-LD** (LodgingBusiness/VacationRental) anywhere. Effort M.

**SEO-02 🟡 VERIFIED — No sitemap.xml (404)**; robots.txt allows all and doesn't exclude `/api/`. Effort S.

**SEO-03 🟡 VERIFIED — Production URL dead (see REL-01)**; custom subdomain also weakens brand trust — recommend a real domain (e.g. vccottages.in). Effort S.

**SEO-04 ⚪ VERIFIED — NAP inconsistencies** (name vs email; Acra/Acre) will hurt Google Business Profile matching. Effort S.

### I. Reliability & operations

**REL-01 🔴 VERIFIED — Production is down**: `https://ooty-royal-mist-retreat.space-z.ai` → HTTP 410 "Recycled". The deployed sandbox was recycled; only the dev server runs. Redeploy + add uptime monitoring. Effort S (redeploy) + S (monitor).

**REL-02 🟠 VERIFIED — Zero notifications**: no email/SMS/WhatsApp integration. Host must watch the dashboard; guests get nothing in writing (the UI *promises* "email the receipt" and "Reception WhatsApps you within an hour" — the email part is not implemented anywhere). Minimum viable: a WhatsApp "New booking" deep-link/notification to the host + the confirmation shown remains the guest's only record. Effort M.

**REL-03 ⚪ VERIFIED** — No backups/monitoring; `db:push --accept-data-loss` script is risky; SQLite file inside the repo (SEC-06). Effort S.

**REL-04 ✔ VERIFIED OK** — 404 page works; 500s return graceful JSON; availability API degrades to empty with error flag.

### J. Legal (flag only)

**LEG-01 🟡** — No privacy notice; guest PII stored indefinitely in SQLite with no retention/deletion process. DPDP Act exposure. Consult professional.
**LEG-02 🟡** — GST: number displayed, prices say "no extra taxes", no GST breakdown/invoice fields; whether GST applies at these tariffs needs a CA's confirmation. Also fix CON-03 first.
**LEG-03 🟡** — Reviews/ratings/badges (CON-04) under consumer-protection rules. Consult professional.

---

## 4. Fix plan (ordered by severity)

**Fix today (launch blockers)**
1. SEC-01/02/03/04 — real auth: signed HttpOnly session cookie from `/api/admin/auth`, middleware guarding every `/api/*` except `availability` + `bookings POST`; remove passcode hints; move secret to env; rate-limit the auth endpoint. (M)
2. REL-01 — redeploy production; add uptime ping. (S)
3. BIZ-02 — booking-first flow: create the booking (30-60 min hold, `AWAITING_PAYMENT`) *before* showing the QR; submit UTR against the existing booking. (M)
4. SEC-05/BIZ-03 — rate-limit booking POST + auto-release unverified holds. (M)
5. CON-05 — fix the "pay nothing today" sentence. (S)
6. UPI-01 — `%20` encoding in `upiLink()`; then real-device test. (S)
7. CON-03 — verify GSTIN against the certificate; correct the typo. (S)

**Fix this week**
8. BIZ-01 — per-room-type inventory (server + availability API). (M)
9. REL-02 — host WhatsApp/email notification on new booking; stop promising email receipts until real. (M)
10. BIZ-04 — IST date on the server. (S) · BIZ-06 — `placing` guard. (S) · FUN-08 — don't jump to step 1 on failure. (S)
11. CON-01/02 — unify email/prefix/address spelling. (S) · CON-04/06/10 — claims & capacity copy. (S)
12. CON-07 — Privacy/Terms/Refund/House-rules pages + DPDP notice. (M)
13. PERF-01 — next/image + compressed assets. (M) · SEO-01/02 — sitemap, JSON-LD, OG image, canonical. (M)
14. SEC-06/07/08/09/10 — git untrack .env+db, security headers, kill query logs, unique UTR, robots. (S each)

**Fix later**
15. ACC-01 focus traps; ACC-02 reduced-motion; FUN-04 calendar UX; UPI-03; UX legend; CON-08 badge; CON-09 villa premium line; PERF-02 bundle trim; SEO-03 custom domain; BIZ-05 transaction; REL-03 backups.

---

## 5. Manual checks I could not perform
1. **UPI on real devices** — GPay/PhonePe/Paytm on Android & iOS: does Tap-to-pay open the app with the amount pre-filled? QR scans with correct amount? Behavior inside WhatsApp/Instagram in-app browsers? (I verified the code path and link format only.)
2. **HTTPS/security headers in production** — impossible while the site is 410.
3. **Core Web Vitals on a production build** (my numbers are dev-mode).
4. **Cross-browser** — Safari/iOS, Firefox, Edge, Samsung Internet (tested Chromium only).
5. **Real emails/notifications** — none are configured (that's the finding).
6. **Screen-reader pass** (VoiceOver/TalkBack) and 200% zoom.
7. **GSTIN correctness** against the GST certificate; **GST applicability** with a CA.
8. **Ground truth for** "Bengal 7 Acra/Acre", "Begal Tea Factory" spelling, phone numbers, photo rights/ownership.
9. **Payment reconciliation SOP** — who checks UTRs against the bank statement, and how often.

## 6. Test data to clean up
All audit bookings were **cancelled** (dates freed) but rows remain in the DB (no delete endpoint):
- Bookings: `ORM-U8SHOT` (UI journey), `ORM-CFXUAK`, `ORM-JKHQ56`, `ORM-BW89V0`, `ORM-AUGWVI`, `ORM-XAREUS`, `ORM-QDZE1C`, `ORM-D6A7A5` (API probes) — guest names "TEST – DELETE …".
- Inquiries: one "TEST – DELETE" (inq-test@example.com) — note: **no DELETE endpoint exists for inquiries**; remove via DB.
- Blocked date 2099-01-01 — created and deleted during the test (no residue).
- Pre-existing from an earlier session: `ORM-6KW0O7` "Test Guest" (already CANCELLED) — safe to purge.

## 7. Retest checklist (after fixes)
- [ ] `curl /api/bookings` (and every other /api/*) without a session cookie → 401/403.
- [ ] Login: wrong passcode ×10 → lockout/rate-limit; no hint visible; password not in client bundle (`grep royal2026 .next -r` empty).
- [ ] Book 2× Master Suite same night → second attempt 409; availability calendar reflects per-type counts.
- [ ] Booking created before QR shown; hold auto-expires; UTR submit on expired hold → friendly message.
- [ ] Rapid double-click/Enter on "I've paid" → exactly one booking.
- [ ] `upi://` link contains `%20`; real-device matrix passes (Android GPay/PhonePe/Paytm, iOS, in-app browsers).
- [ ] UPPERCASE-correct GSTIN matches certificate; invoice fields agreed with CA.
- [ ] Site reachable 24h on production URL; headers present (`curl -I`); CWV measured.
- [ ] New booking → host gets WhatsApp/email within a minute.
- [ ] All copy checks: no "pay nothing today", single capacity claim, single address spelling, review numbers match reality.
- [ ] `npx tsc --noEmit` clean in src; images ≤ ~150 KB each; Lighthouse ≥ 90 mobile.
