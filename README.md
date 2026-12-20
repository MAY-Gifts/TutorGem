# TUTORGEM

**Prepare smarter. Achieve more.**

TutorGem is a Nigerian examination preparation and Computer-Based Testing (CBT) platform designed to help students prepare effectively for major examinations.

## Examination support
- JAMB
- WAEC
- NECO

## Product areas
- Student registration and authentication
- Personalised student dashboard
- Examination and subject library
- Interactive CBT practice
- Timed examinations
- Performance tracking and learning analytics
- Saved questions and revision
- Administrative content management

## Technology
- React + TypeScript
- Vite
- Supabase Auth and PostgreSQL
- Lucide icons

## Local development
1. Install Node.js 20 or later.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
5. Run `npm run dev`.

Never put a Supabase service-role key in browser code. Only the public anon/publishable key belongs in the frontend; privileged grading and administration must remain server-side.

## Existing Supabase project
The application is intended to use the existing TutorGem Supabase project. Database migrations and Edge Functions will be maintained in the `supabase/` directory as the integration is completed.

## Design direction
A bright, student-focused interface using light blue, white and cobalt blue, with Montserrat typography and responsive layouts. Official JAMB, WAEC and NECO marks must be sourced from authentic/authorized assets rather than recreated.

## Project vision
To make quality examination preparation more accessible, engaging and effective for Nigerian students.

*A product of KOASTA Technologies.*
