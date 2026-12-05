# Family Safety Circle

A **consensual, transparent** family location-sharing app — a family-safety app
where the people being located hold the controls and own the data. Every member
explicitly signs up and agrees; nothing is covert, and a person's location is
only ever stored or shown while *they* have sharing on (enforced server-side).

> Application source for a **Floot**-hosted full-stack TypeScript/React app. The
> managed project (including Floot's seeded UI-kit components and auth
> scaffolding) lives on Floot; this repository mirrors the files that define the
> app's own behaviour — backend endpoints, database schema, data hooks, pages
> and feature components.

## Features

- **Email sign-up / login.**
- **Family circles** — create one (you become admin + get an invite code) or
  join with a code; joining requires an explicit consent checkbox.
- **Location sharing** — turn sharing on and the app reports location every few
  minutes while open; easy off switch; a persistent banner shows active sharing.
- **Time-boxed "watch me home"** — share for 20 min / 1 h / 3 h, then auto-stop.
- **Live dashboard** — per-member cards (sharing / paused / stale, battery,
  accuracy, maps link).
- **Emergency SOS** — one tap sends your location to the whole circle, even if
  continuous sharing is off (the tap is the consent).
- **Check-in requests** — ask a member to share once; they accept or decline.
- **Battery last-ping** — at ≤5% battery a report is tagged `low_battery`.
- **Your-data transparency panel** (`/my-data`) — shows exactly who can see you,
  record counts, retention; export + delete your own history.
- **Location verification** (`/verify`) — consent-gated GPS-vs-IP + reverse-geocode
  + declared-vs-GPS mismatch as a *risk signal* ("mismatch detected", never
  "lied"); owner-only history, export/delete, 30-day retention.
- **Google Sheets delivery** — signups, location updates and verification results
  are posted to a Google Apps Script webhook (per-member tabs + Members +
  Verifications). See `static/__dev/docs/google-sheets-webhook.md`.

## Honest limitations

Because this is a web app wrapped for native, continuous location reporting works
while the app is **open/active**, not when fully closed — and native anti-spoof
checks (mock-GPS, Play Integrity, cell/Wi-Fi) are **not possible** on this stack.
Those are specced in `static/__dev/docs/native-verification-spec.md`, not faked.

## Architecture

- **Frontend:** React 19 + React Router, TanStack Query, CSS modules.
- **Backend:** Floot serverless endpoints (GET/POST), PostgreSQL via Kysely.
- **Auth:** email/password sessions (Floot-seeded).
- **Data model:** `db/schema.sql` (circles, circle_members, locations,
  checkin_requests, verification_consents, verification_events).

### Key endpoints

| Route | Purpose |
|-------|---------|
| `GET  /_api/circle/overview` | circle, members, latest locations, pending check-ins, recent SOS |
| `POST /_api/circle/create` · `/join` | create/join a circle (records consent) |
| `POST /_api/sharing/toggle` | turn sharing on/off (optional time-box) |
| `POST /_api/location/report` | store a location (sos/checkin bypass the gate); mirrors to the sheet |
| `POST /_api/checkin/request` · `/respond` | consensual check-in flow |
| `GET  /_api/me/data` · `POST /_api/me/purge` | transparency panel + delete history |
| `POST /_api/verification/verify` | GPS-vs-IP + declared verification (consent required) |
| `GET  /_api/verification/consent` · `POST` | grant/withdraw/status |
| `GET  /_api/verification/history` · `POST /purge` | owner-only history + delete |

## Environment

- `FLOOT_DATABASE_URL`, `JWT_SECRET` — provisioned by Floot.
- `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET` — Google Apps Script webhook.
- `OPENCAGE_API_KEY`, `IPINFO_TOKEN` — reverse-geocode + IP location for verification
  (optional; the verify flow degrades to "unverifiable" without them).

## Tests

`helpers/evaluateVerification.spec.tsx` covers the mismatch logic (match, IP
mismatch, declared mismatch, missing-IP → unverifiable, both-flags).
