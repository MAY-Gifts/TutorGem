# TUTORGEM

**Prepare smarter. Achieve more.**

TutorGem is a Nigerian examination preparation and Computer-Based Testing (CBT) platform designed to help students prepare effectively for major examinations.

## Current examination coverage

- JAMB: active question bank and CBT practice.
- WAEC: product area planned; examination content is not yet published.
- NECO: product area planned; examination content is not yet published.

Do not advertise WAEC or NECO as available until their content libraries and exam flows have been completed and tested.

## Product areas

- Student registration and authentication
- Personalised student dashboard
- Examination and subject library
- Interactive CBT practice
- Timed examinations with automatic answer saving and interrupted-exam recovery
- Performance tracking and learning analytics
- Administrative content management

Features that are not yet implemented should remain hidden or clearly marked as coming soon.

## Technology

- React + TypeScript
- Vite
- Supabase Auth and PostgreSQL
- Supabase Edge Functions
- Lucide icons

## Local development

1. Install Node.js 20 or later.
2. Install dependencies with npm.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
5. Run `npm run dev`.

Only the Supabase publishable key belongs in browser code. Never expose a service-role key in the frontend. Privileged grading and administration must remain server-side.

## Existing Supabase project

TutorGem uses its existing Supabase project. Database migrations are stored in `supabase/migrations/` and Edge Functions in `supabase/functions/`.

Before applying schema changes to production:
- Review the migration.
- Verify it against the current database.
- Confirm that it is safe for existing student and question data.
- Keep the migration committed to GitHub.

The current production database has historical migrations that are still being reconciled with the repository. Do not assume that a fresh database can yet be reconstructed from the repository alone.

## Security and release status

TutorGem is undergoing pre-release hardening. Public launch requires:
- Leaked-password protection enabled in Supabase Auth.
- Complete and reproducible migration history.
- Automated tests for authentication, access control and grading.
- End-to-end verification of answer autosave, interrupted-exam recovery, timer expiry and grading.
- Academic review of the question bank.
- Verified hosting and deployment configuration.

## Design direction

A bright, student-focused interface using light blue, white and cobalt blue, with Montserrat typography and responsive layouts. Official JAMB, WAEC and NECO marks must be sourced from authentic/authorized assets rather than recreated.

## Project vision

To make quality examination preparation more accessible, engaging and effective for Nigerian students.

*A product of KOASTA Technologies.*

## Cloudflare Pages deployment

The production frontend is deployed to Cloudflare Pages using the GitHub Actions workflow in `.github/workflows/deploy-cloudflare-pages.yml`.

- Cloudflare Pages project: `tutorgem`
- Build command: `npm run build`
- Build output directory: `dist`
- Production branch: `main`
- Required GitHub Actions secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.

A successful GitHub Actions deployment run is required before treating the public site as live. See [the deployment guide](docs/CLOUDFLARE_PAGES_DEPLOYMENT.md) for setup and verification steps.
