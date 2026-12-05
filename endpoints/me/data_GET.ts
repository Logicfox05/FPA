import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { isSharingActive } from "../../helpers/isSharingActive";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import { OutputType } from "./data_GET.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);

    const account = await db
      .selectFrom("users")
      .select(["displayName", "email", "createdAt"])
      .where("id", "=", user.id)
      .executeTakeFirstOrThrow();

    const circleResult = await getUserPrimaryCircle(user.id);

    const stats = await db
      .selectFrom("locations")
      .select(({ fn }) => [
        fn.count<number>("id").as("total"),
        fn.min("recordedAt").as("oldest"),
        fn.max("recordedAt").as("newest"),
      ])
      .where("userId", "=", user.id)
      .executeTakeFirst();

    let circle: OutputType["circle"] = null;
    let visibleTo: string[] = [];
    let sharingActive = false;

    if (circleResult) {
      sharingActive = isSharingActive({
        sharingEnabled: circleResult.membership.sharingEnabled,
        sharingUntil: circleResult.membership.sharingUntil,
      });

      const others = await db
        .selectFrom("circleMembers")
        .innerJoin("users", "users.id", "circleMembers.userId")
        .select(["users.displayName as displayName"])
        .where("circleMembers.circleId", "=", circleResult.circle.id)
        .where("circleMembers.userId", "!=", user.id)
        .orderBy("circleMembers.joinedAt", "asc")
        .execute();

      circle = {
        name: circleResult.circle.name,
        memberCount: others.length + 1,
      };
      // Only when sharing is actually active can anyone see this person.
      visibleTo = sharingActive ? others.map((o) => o.displayName) : [];
    }

    const output: OutputType = {
      account: {
        displayName: account.displayName,
        email: account.email,
        joinedAt: account.createdAt,
      },
      circle,
      locations: {
        total: Number(stats?.total ?? 0),
        oldest: (stats?.oldest as Date | null) ?? null,
        newest: (stats?.newest as Date | null) ?? null,
        retentionDays: circleResult?.circle.retentionDays ?? 90,
      },
      visibleTo,
      sharingActive,
    };

    return new Response(superjson.stringify(output), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (error instanceof NotAuthenticatedError) {
      return new Response(superjson.stringify({ error: "Not authenticated" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      });
    }
    console.error("me/data error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to load your data summary" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
