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

## Equilibrium engine (Phase 1)

Offline Python package under `engine/` reproducing the Falk & Tsoukalas
symmetric baseline (arXiv:2603.20617v4). Stdlib only:

```bash
npm run test:engine
PYTHONPATH=engine python3 engine/examples/synthetic_benchmark.py
```

See `engine/README.md` and `engine/METHODOLOGY.md`.

## UK Simulator static export

```bash
npm run export:simulator   # writes public/data/uk-simulator/v1.json + manifest
npm run verify:simulator   # fixture + public export checks
```

## Scope

The landing page and browser-only public simulator shell ship separately from the
Phase 1 engine. Authentication, Supabase, the simulation API, AI assistant,
analytics, lead-capture, and website JSON export remain later workstreams.
