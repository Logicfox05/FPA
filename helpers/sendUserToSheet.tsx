export type SheetUserPayload = {
  email: string;
  displayName: string;
  createdAt: Date;
};

/**
 * Notifies the user's Google Sheet that a new account was created, so the sheet
 * registers every signup automatically (Apps Script appends to a "Members" tab
 * and ensures a per-user location tab exists). Silent no-op until the webhook is
 * configured; never throws — a sheet problem must not break registration.
 */
export async function sendUserToSheet(
  payload: SheetUserPayload,
): Promise<void> {
  const env = process.env as Record<string, string | undefined>;
  const url = env.SHEETS_WEBHOOK_URL;
  const secret = env.SHEETS_WEBHOOK_SECRET;
  if (!url || !secret) return;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "register",
        secret,
        email: payload.email,
        name: payload.displayName,
        timestamp: payload.createdAt.toISOString(),
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      console.error("Sheets register webhook non-OK:", res.status, body.slice(0, 300));
    }
  } catch (error) {
    console.error("Sheets register webhook error:", error);
  }
}
