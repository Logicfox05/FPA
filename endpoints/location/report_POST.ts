import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { sendLocationToSheet } from "../../helpers/sendLocationToSheet";
import { schema, OutputType } from "./report_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const result = await getUserPrimaryCircle(user.id);
    if (!result) {
      return new Response(
        superjson.stringify({ error: "You are not in a circle yet" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // Hard privacy gate: a location is only ever stored while the member has
    // sharing switched on. No sharing, no data — enforced on the server, not
    // just hidden in the UI.
    if (!result.membership.sharingEnabled) {
      return new Response(
        superjson.stringify({
          error: "Location sharing is off. Turn it on before reporting.",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    const inserted = await db
      .insertInto("locations")
      .values({
        userId: user.id,
        circleId: result.circle.id,
        latitude: input.latitude,
        longitude: input.longitude,
        accuracyMeters: input.accuracyMeters ?? null,
        batteryPercent: input.batteryPercent ?? null,
        photoUrl: input.photoUrl ?? null,
      })
      .returning("recordedAt")
      .executeTakeFirstOrThrow();

    // Mirror this location into the user's Google Sheet (P/M/B/J tab by email).
    // Never throws; a sheet issue must not fail the location save.
    await sendLocationToSheet({
      email: user.email,
      displayName: user.displayName,
      circleName: result.circle.name,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracyMeters: input.accuracyMeters ?? null,
      batteryPercent: input.batteryPercent ?? null,
      recordedAt: inserted.recordedAt,
    });

    return new Response(
      superjson.stringify({
        ok: true,
        recordedAt: inserted.recordedAt,
      } satisfies OutputType),
      { headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    const message =
      error instanceof Error ? error.message : "Failed to report location";
    console.error("location/report error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
