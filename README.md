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

The public contact defaults to `michael.testa@zeraftech.com`. Override it with
`NEXT_PUBLIC_CONTACT_EMAIL` in `.env.local` or the Vercel project environment:

```bash
cp .env.example .env.local
```

Discuss a pilot links use `mailto:` with the subject
`Pigouvian Intelligence pilot enquiry`.

## Scripts

```bash
npm run dev    # local development
npm run build  # production build
npm run start  # serve the production build
npm run lint   # ESLint
```

## Routes

- `/` — marketing landing page
- `/uk-simulator` — public UK Automation Policy Simulator. When the export is ready: side-by-side **No new levy** vs **With a levy** with levy and income-replacement controls. While the export is pending: a short public “In development” page (no disabled shell UI).

## Simulator data

1. Keep `public/data/uk-simulator/manifest.json` on `pending` until validation completes.
2. Publish a versioned export (for example `v1.json`) and point the manifest at it with `status: "validated"`.
3. See `public/data/uk-simulator/README.md` for the export contract.
4. Run `npm run verify:simulator` to exercise grid snapping and the zero-levy identity check against the private fixture.

## Scope

This PR covers the landing page and the browser-only public simulator. Authentication, Supabase, the simulation API, AI assistant, analytics and lead-capture systems remain separate workstreams.
