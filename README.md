# Pigouvian Intelligence

Landing site for [Pigouvian Intelligence](https://pigouvianintelligence.com) — economic models that help UK policymakers, consultancies and research institutions compare policy responses to labour-displacing automation.

## Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS
- Deploy target: Vercel

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Contact address

Set a public contact email before publication:

```bash
cp .env.example .env.local
```

Then set `NEXT_PUBLIC_CONTACT_EMAIL` in `.env.local` (or in the Vercel project environment). If the variable is unset, contact buttons are omitted from the page.

## Scripts

```bash
npm run dev    # local development
npm run build  # production build
npm run start  # serve the production build
npm run lint   # ESLint
```

## Routes

- `/` — marketing landing page
- `/uk-simulator` — public simulator shell (in development). The first release will compare two fixed scenarios: **No new policy** and **Illustrative automation levy**. Live values appear only after a validated static export from the Python engine is attached.

## Scope

This PR covers the landing page and the UK Simulator shell only. Authentication, Supabase, the simulation API, AI assistant and lead-capture systems remain separate workstreams.
