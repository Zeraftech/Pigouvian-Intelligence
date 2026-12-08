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
- `/uk-simulator` — public UK Automation Policy Simulator. Side-by-side **No new levy** vs **With a levy** for an illustrative UK sector, with levy and income-replacement controls. Live values load from a versioned static JSON export under `public/data/uk-simulator/` after the Python engine passes validation. Until then the page shows an honest in-development shell.

## Simulator data

1. Keep `public/data/uk-simulator/manifest.json` on `pending` until validation completes.
2. Publish a versioned export (for example `v1.json`) and point the manifest at it with `status: "validated"`.
3. See `public/data/uk-simulator/README.md` for the export contract.
4. Run `npm run verify:simulator` to exercise grid snapping and the zero-levy identity check against the private fixture.

## Scope

This PR covers the landing page and the browser-only public simulator. Authentication, Supabase, the simulation API, AI assistant, analytics and lead-capture systems remain separate workstreams.
