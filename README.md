# Family Safety Circle

A **consensual, transparent** family location-sharing app. Every family member
explicitly signs up and agrees to share their location — no covert tracking, no
bypassing of device permissions. While someone is sharing, the app shows a clear
"you are sharing your location" indicator and an always-available off switch.

> This is the application source for a **Floot**-hosted full-stack TypeScript/React
> app. The managed project (including Floot's seeded UI-kit components and auth
> scaffolding) lives on Floot; this repository mirrors the files that define the
> app's own behaviour — the backend endpoints, database schema, data hooks, pages
> and feature components.

## What it does

- **Email sign-up / login.**
- **Family circles:** create a circle (you become admin, you get an invite code)
  or join one with a code. Joining requires an explicit consent checkbox.
- **Location sharing:** a member turns sharing **on**; while the app is open it
  reports latitude, longitude, accuracy and battery every few minutes. An easy
  toggle turns it off, and a persistent banner shows active sharing.
- **Live dashboard:** per-member cards showing who is sharing, their last
  location (with a maps link), time-ago, accuracy and battery. Low battery and
  stale locations are flagged in amber.
- **Privacy by design:** a member's location is only ever stored and shown while
  their sharing is on — enforced on the server, not just hidden in the UI. Each
  circle's data is isolated.
- **Google Sheets delivery:** each location update is posted to a Google Apps
  Script webhook that routes the row into the correct per-member tab
  (see `static/__dev/docs/google-sheets-webhook.md`).

## Honest limitation

Because this is a web app wrapped for native, continuous location reporting works
while the app is **open/active**, not when fully closed. The UI is explicit about
foreground sharing rather than promising silent background tracking.

## Architecture

- **Frontend:** React 19 + React Router, TanStack Query for data, CSS modules.
- **Backend:** Floot serverless endpoints (GET/POST), PostgreSQL via Kysely.
- **Auth:** email/password sessions (Floot-seeded).

### Data model (`db/schema.sql`)

- `circles` — a family group, its invite code and admin.
- `circle_members` — membership, consent timestamp, per-member sharing flag.
- `locations` — reported points (lat/lng/accuracy/battery/time), per member & circle.

### Key endpoints

| Route | Purpose |
|-------|---------|
| `GET  /_api/circle/overview` | the viewer's circle, members and each member's latest location |
| `POST /_api/circle/create`   | create a circle + admin membership (records consent) |
| `POST /_api/circle/join`     | join by invite code (records consent) |
| `POST /_api/sharing/toggle`  | turn the viewer's sharing on/off |
| `POST /_api/location/report` | store a location (refused unless sharing is on) → mirrors to Google Sheet |

## Environment

- `FLOOT_DATABASE_URL`, `JWT_SECRET` — provisioned by Floot.
- `SHEETS_WEBHOOK_URL`, `SHEETS_WEBHOOK_SECRET` — the Google Apps Script webhook
  and shared secret (optional; location saving works without them).
