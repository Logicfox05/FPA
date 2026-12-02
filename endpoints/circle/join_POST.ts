import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { schema, OutputType } from "./join_POST.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const json = superjson.parse(await request.text());
    const input = schema.parse(json);

    const normalizedCode = input.inviteCode.toUpperCase();

    const circle = await db
      .selectFrom("circles")
      .select(["id", "name"])
      .where("inviteCode", "=", normalizedCode)
      .executeTakeFirst();

    if (!circle) {
      return new Response(
        superjson.stringify({
          error: "That invite code doesn't match any circle. Check and retry.",
        }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    const existing = await db
      .selectFrom("circleMembers")
      .select("id")
      .where("circleId", "=", circle.id)
      .where("userId", "=", user.id)
      .executeTakeFirst();

    if (existing) {
      return new Response(
        superjson.stringify({
          circleId: circle.id,
          circleName: circle.name,
          alreadyMember: true,
        } satisfies OutputType),
        { headers: { "Content-Type": "application/json" } },
      );
    }

    await db
      .insertInto("circleMembers")
      .values({
        circleId: circle.id,
        userId: user.id,
        relationship: input.relationship ?? null,
        sharingEnabled: false,
        // Joining through the consent screen records that consent here.
        consentedAt: new Date(),
      })
      .execute();

    return new Response(
      superjson.stringify({
        circleId: circle.id,
        circleName: circle.name,
        alreadyMember: false,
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
      error instanceof Error ? error.message : "Failed to join circle";
    console.error("circle/join error:", error);
    return new Response(superjson.stringify({ error: message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }
}
