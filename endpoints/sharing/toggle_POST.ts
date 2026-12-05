import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./toggle_POST.schema";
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

    // Turning sharing off always clears any running time-box too.
    const sharingUntil =
      input.enabled && input.durationMinutes
        ? new Date(Date.now() + input.durationMinutes * 60 * 1000)
        : null;

    await db
      .updateTable("circleMembers")
      .set({ sharingEnabled: input.enabled, sharingUntil })
      .where("circleId", "=", result.circle.id)
      .where("userId", "=", user.id)
      .execute();

    return new Response(
      superjson.stringify({
        enabled: input.enabled,
        sharingUntil,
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
      error instanceof Error ? error.message : "Failed to update sharing";
    console.error("sharing/toggle error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
