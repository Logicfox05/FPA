import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { isSharingActive } from "../../helpers/isSharingActive";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { sendLocationToSheet } from "../../helpers/sendLocationToSheet";
import { schema, OutputType } from "./report_POST.schema";
import superjson from "superjson";

// A deliberate, one-off act by the person themselves (an SOS, or answering a
// check-in request) is its own consent, so it works even when continuous
// sharing is switched off. Background reporting does not.
const DELIBERATE_KINDS = new Set(["sos", "checkin"]);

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

    if (!DELIBERATE_KINDS.has(input.kind)) {
      // Hard privacy gate: continuous location is only ever stored while the
      // member has sharing on and any time-boxed session is still running.
      const active = isSharingActive({
        sharingEnabled: result.membership.sharingEnabled,
        sharingUntil: result.membership.sharingUntil,
      });
      if (!active) {
        return new Response(
          superjson.stringify({
            error: "Location sharing is off. Turn it on before reporting.",
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }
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
        kind: input.kind,
      })
      .returning("recordedAt")
      .executeTakeFirstOrThrow();

    // Answering a check-in clears any pending requests for this member.
    if (input.kind === "checkin") {
      await db
        .updateTable("checkinRequests")
        .set({ status: "answered", respondedAt: new Date() })
        .where("circleId", "=", result.circle.id)
        .where("targetUserId", "=", user.id)
        .where("status", "=", "pending")
        .execute();
    }

    await sendLocationToSheet({
      email: user.email,
      displayName: user.displayName,
      circleName: result.circle.name,
      latitude: input.latitude,
      longitude: input.longitude,
      accuracyMeters: input.accuracyMeters ?? null,
      batteryPercent: input.batteryPercent ?? null,
      recordedAt: inserted.recordedAt,
      kind: input.kind,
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
