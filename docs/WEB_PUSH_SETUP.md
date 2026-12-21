# TutorGem Web Push setup

## 1. Supabase Edge Function secrets

In Supabase Dashboard → Edge Functions → Secrets, add:

- `VAPID_PUBLIC_KEY` — the VAPID public key.
- `VAPID_PRIVATE_KEY` — the VAPID private key. Keep it server-side.
- `VAPID_SUBJECT` — `mailto:oghenetegaumunadi@gmail.com`.

Never put the private key in Vite environment variables or GitHub.

## 2. Frontend public key

The public VAPID key is configured in `src/lib/web-push.ts`. It is intentionally public and safe to ship to browsers. The private key must remain in Supabase Edge Function secrets.

## 3. Apply the database migration

Apply `supabase/migrations/20261221030151_add_web_push_subscriptions.sql` to the existing TutorGem Supabase project.

## 4. Deploy the Edge Function

Deploy `supabase/functions/send-web-push/index.ts` as `send-web-push` with JWT verification enabled.

## 5. Create the database webhook

In Supabase Dashboard → Database Webhooks, create a webhook with:

- Table: `public.notifications`
- Event: `INSERT`
- Type: Supabase Edge Function
- Function: `send-web-push`
- Method: `POST`
- Headers: `Content-Type: application/json` and the dashboard's service-key authorization header.

This webhook sends every newly created in-app notification to that user's registered devices. The Edge Function removes expired subscriptions (HTTP 404/410).

## 6. Student activation

A signed-in student opens Notifications and chooses **Enable device notifications**. The browser asks for permission, registers the service worker, and saves the subscription against that student's account.

Web Push requires HTTPS (localhost is allowed for development). Android Chrome and Chromium browsers on laptops/Chromebooks are supported where push is available. Browser permission must be granted; notifications can still be blocked by device or OS settings.
