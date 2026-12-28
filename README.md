# EDS Academy Registration Portal

A mobile-first, multi-page student registration and one-time payment portal for EDS Academy.

## Included
- Separate homepage, registration, review, payment and success pages
- Student form includes gender and course selection for Cohort 001
- Fixed ₦30,000 payment (3,000,000 kobo)
- Paystack transaction initialization on the server
- Server-side verification of payment status, amount and currency
- Paystack webhook endpoint
- Student group link released only after payment verification
- PDF registration record download
- Reference lookup after leaving the page

## 1. Supabase setup
1. Create a Supabase project.
2. Open SQL Editor and run `schema.sql`.
3. Copy Project URL and the `service_role` secret key. Never put the service-role key in browser code or commit it to GitHub.

## 2. Paystack setup
1. Create/verify your Paystack business account and get your TEST secret key first.
2. Set `PAYSTACK_SECRET_KEY` to the test secret key in Vercel.
3. The app charges exactly NGN 30,000. Test the full flow before switching to your LIVE secret key.
4. After deployment, set your Paystack webhook URL to `https://YOUR-DOMAIN/api/paystack-webhook`.
5. The webhook handler verifies the HMAC signature and checks amount/currency before marking the record paid.

## 3. Vercel environment variables
Set all variables from `.env.example` in Vercel:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `PAYSTACK_SECRET_KEY`
- `PAYSTACK_WEBHOOK_SECRET` (optional; use the webhook signing secret from your Paystack dashboard if provided; otherwise the handler falls back to the secret key)
- `SITE_URL`
- `STUDENT_GROUP_LINK`

`STUDENT_GROUP_LINK` should be your private WhatsApp or Telegram group invite URL. Do not paste a private invite link into frontend files.

## 4. Deploy from GitHub
1. Create a GitHub repository named `eds-academy-registration`.
2. Upload all files and folders from this project.
3. In Vercel, choose Add New > Project and import that GitHub repository.
4. Add the environment variables above before testing.
5. Deploy. Vercel will serve `index.html` and the `/api` serverless functions.

## 5. Test safely
- Keep Paystack in TEST mode first.
- Complete a test registration and test payment.
- Confirm a pending record appears in Supabase before payment.
- Confirm the record changes to `paid` only after Paystack verification.
- Confirm the group link is not returned for pending/failed payments.
- Confirm the PDF contains the correct student and payment reference.
- Only switch to live credentials after successful testing.

## Important
- Do not commit `.env` files or secret keys to GitHub.
- Do not manually mark a student paid based on a screenshot or browser redirect.
- This starter returns the group invite link after payment is verified. For stronger control, periodically reset/revoke the invite link in WhatsApp/Telegram if it is shared outside the class.
- The PDF is a registration record, not a government-accredited certificate.
