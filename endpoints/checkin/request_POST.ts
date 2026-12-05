import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./request_POST.schema";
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

    if (input.targetUserId === user.id) {
      return new Response(
        superjson.stringify({ error: "You can't ask yourself to check in." }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    // The target must be in the same circle — never allow asking a stranger.
    const target = await db
      .selectFrom("circleMembers")
      .innerJoin("users", "users.id", "circleMembers.userId")
      .select(["users.id as userId", "users.displayName as displayName"])
      .where("circleMembers.circleId", "=", result.circle.id)
      .where("circleMembers.userId", "=", input.targetUserId)
      .executeTakeFirst();

    if (!target) {
      return new Response(
        superjson.stringify({ error: "That person isn't in your circle." }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    // One open request per requester/target pair — don't let anyone nag.
    const existing = await db
      .selectFrom("checkinRequests")
      .select("id")
      .where("circleId", "=", result.circle.id)
      .where("requesterUserId", "=", user.id)
      .where("targetUserId", "=", input.targetUserId)
      .where("status", "=", "pending")
      .executeTakeFirst();

    if (existing) {
      return new Response(
        superjson.stringify({
          requestId: existing.id,
          targetName: target.displayName,
        } satisfies OutputType),
        { headers: { "Content-Type": "application/json" } },
      );
    }

    const inserted = await db
      .insertInto("checkinRequests")
      .values({
        circleId: result.circle.id,
        requesterUserId: user.id,
        targetUserId: input.targetUserId,
        message: input.message ?? null,
        status: "pending",
      })
      .returning("id")
      .executeTakeFirstOrThrow();

    return new Response(
      superjson.stringify({
        requestId: inserted.id,
        targetName: target.displayName,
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
      error instanceof Error ? error.message : "Failed to send request";
    console.error("checkin/request error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
