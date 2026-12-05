import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./respond_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const existing = await db
      .selectFrom("checkinRequests")
      .select(["id", "requesterUserId", "targetUserId", "status"])
      .where("id", "=", input.requestId)
      .executeTakeFirst();

    if (!existing) {
      return new Response(
        superjson.stringify({ error: "That request no longer exists." }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    // Only the person asked may decline it; only the asker may cancel it.
    const allowed =
      input.action === "decline"
        ? existing.targetUserId === user.id
        : existing.requesterUserId === user.id;

    if (!allowed) {
      return new Response(
        superjson.stringify({ error: "This request isn't yours to change." }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      );
    }

    await db
      .updateTable("checkinRequests")
      .set({
        status: input.action === "decline" ? "declined" : "cancelled",
        respondedAt: new Date(),
      })
      .where("id", "=", input.requestId)
      .where("status", "=", "pending")
      .execute();

    return new Response(
      superjson.stringify({ ok: true } satisfies OutputType),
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
      error instanceof Error ? error.message : "Failed to update request";
    console.error("checkin/respond error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
