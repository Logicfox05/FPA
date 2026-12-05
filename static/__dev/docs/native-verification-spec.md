# Native location-verification hardening (spec — NOT built on this stack)

This Floot app is a web app wrapped for native (Capacitor). It ships the
**feasible** verification layer: consent, GPS reverse-geocoding, GPS-vs-IP
cross-check, user-declared-vs-GPS check, storage, retention, export/delete, and
Google-Sheet mirroring. The checks below need **true native code** (a native app
or a custom Capacitor plugin) and are documented here rather than faked.

All of these produce additional `flag_reason` codes that slot into the existing
`verification_events` table and the `evaluateVerification` contract — no schema
redesign needed; add reason codes like `mock_location`, `integrity_fail`,
`cell_mismatch`, `wifi_mismatch`.

## Android

- **`Location.isMock()`** (API 31+) / `location.isFromMockProvider()` (older):
  set `mock_location` when true.
- **Mock-app detection:** enumerate installed apps holding
  `android.permission.ACCESS_MOCK_LOCATION` / known fake-GPS packages. Weak
  signal on its own; combine with the above.
- **Play Integrity API:** request an integrity verdict server-side (nonce →
  token → Google's `decodeIntegrityToken`). Treat `MEETS_DEVICE_INTEGRITY`
  failures as `integrity_fail`. Requires a Google Cloud project + Play Console
  linkage. This is the strongest anti-tamper signal.
- **Cell-tower cross-check:** read serving cell (`TelephonyManager` /
  `CellInfo`) and look it up via a provider (below); flag `cell_mismatch` when
  far from GPS.

## iOS

- **`CLLocationSourceInformation`** (iOS 15+): `isSimulatedBySoftware` →
  `mock_location`; `isProducedByAccessory` is informational.
- No readable cell-tower IDs on iOS — rely on Wi-Fi/IP cross-check there.
- Optional: **DeviceCheck / App Attest** as the iOS equivalent of Play
  Integrity (`integrity_fail`).

## Cell-tower / geolocation provider — recommendation

- **OpenCellID / Unwired Labs** — recommended default: open data, generous free
  tier, cheap. Good enough for a mismatch *signal*. Lower rural coverage.
- **Google Geolocation API** — best coverage/accuracy, but needs billing and has
  stricter ToS. Use if coverage gaps cause false positives.
- Do **not** hardcode keys — take them via the connect flow as env vars
  (e.g. `CELL_PROVIDER_KEY`), exactly like `OPENCAGE_API_KEY` / `IPINFO_TOKEN`.

## Wi-Fi cross-check (native only)

Scan nearby BSSIDs (needs location permission + `ACCESS_WIFI_STATE`; browsers
can't do this) and resolve via a WPS provider; flag `wifi_mismatch` on a large
delta. iOS restricts raw scans — usually only the connected network's BSSID.

## Store compliance for the native build

- Add the platform **background-location disclosure** (Google Play Location
  Permissions declaration; App Store `NSLocationAlwaysAndWhenInUseUsageDescription`
  + review notes) — only if background collection is added. The current app is
  foreground-only, so this is N/A until that changes.
- Keep every collection visible to the user (no silent checks), matching the
  web app's behaviour.

## Integration contract

A native check should: (1) run client-side, (2) send its verdict to a new
`verification/native_POST` endpoint alongside the GPS, (3) have the server fold
its reason codes into the same event row and the same user-facing result. The
UI wording stays "location mismatch detected," never "lied."
