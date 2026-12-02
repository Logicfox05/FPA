export type SheetLocationPayload = {
  email: string;
  displayName: string;
  circleName: string;
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  batteryPercent: number | null;
  recordedAt: Date;
};

/**
 * Posts one location row to the user's Google Sheet via their Apps Script
 * webhook. The Apps Script routes the row to the P/M/B/J tab by email. If the
 * webhook isn't configured yet (no env vars), this is a silent no-op so the app
 * keeps working. Never throws — a sheet problem must not break location saving.
 */
export async function sendLocationToSheet(
  payload: SheetLocationPayload,
): Promise<void> {
  // Read dynamically: these env vars only become typed once the user completes
  // the connect flow, but they exist at runtime as soon as they're set.
  const env = process.env as Record<string, string | undefined>;
  const url = env.SHEETS_WEBHOOK_URL;
  const secret = env.SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) return;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        secret,
        email: payload.email,
        name: payload.displayName,
        circle: payload.circleName,
        latitude: payload.latitude,
        longitude: payload.longitude,
        accuracy: payload.accuracyMeters,
        battery: payload.batteryPercent,
        timestamp: payload.recordedAt.toISOString(),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("Sheets webhook non-OK:", res.status, body.slice(0, 300));
    }
  } catch (error) {
    console.error("Sheets webhook error:", error);
  }
}
