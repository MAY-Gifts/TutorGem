# TutorGem — Cloudflare Pages deployment

TutorGem is a Vite single-page application. The production build is written to `dist/` and deployed to the Cloudflare Pages project named `tutorgem`.

## 1. Create the Pages project

In the Cloudflare dashboard:

1. Open **Workers & Pages**.
2. Create a **Pages** project named exactly `tutorgem`.
3. Choose **Direct Upload** if prompted for the initial setup. The GitHub Actions workflow will handle subsequent deployments.
4. The expected production hostname is `tutorgem.pages.dev`, unless a custom domain is later configured.

Do not configure a second Git integration deployment if using the GitHub Actions workflow in this repository.

## 2. Add GitHub Actions secrets

In GitHub, open **MAY-Gifts/TutorGem → Settings → Secrets and variables → Actions → New repository secret**.

Add these four secrets:

| Secret | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare API token with permission to deploy/manage Cloudflare Pages for the target account |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID |
| `VITE_SUPABASE_URL` | `https://yakimttmrenkjzuynern.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The existing Supabase publishable key |

Use a Cloudflare API token with the minimum required permissions for Pages deployment. Never add the Supabase service-role key or any private server secret to GitHub frontend build secrets.

The Supabase URL and publishable key are compiled into browser code; the publishable key is designed for public clients and must be protected by correct Supabase RLS and Edge Function authorization.

## 3. Deploy

Once the Pages project and four GitHub secrets exist:

- Every push/merge to `main` runs tests, builds the frontend, and deploys `dist` to Cloudflare Pages.
- A manual deployment can be started from **GitHub → Actions → Deploy TutorGem to Cloudflare Pages → Run workflow**.

A failed test or build prevents deployment.

## 4. Verify the deployment

After the workflow succeeds, open:

- `https://tutorgem.pages.dev`

Verify:

1. The sign-in and sign-up screens load.
2. A student can authenticate.
3. Dashboard, subjects, exams, saved questions, progress, settings, and notifications load.
4. A page refresh on a nested route returns the app rather than a 404.
5. A timed session can be started, refreshed, resumed, submitted, and reviewed.
6. Browser push permission/subscription works on HTTPS.

Cloudflare Pages hosts the frontend only. Supabase remains responsible for authentication, database access, grading, scheduled reminders, and Edge Functions. The Supabase notification database webhook for Web Push remains a separate configuration step.

## 5. Release caveats

A successful Pages deployment does not by itself mean TutorGem is ready for public launch. Complete authenticated browser testing, academic content review, migration-history reconciliation, and the deferred Supabase leaked-password protection setting before opening registration broadly.
