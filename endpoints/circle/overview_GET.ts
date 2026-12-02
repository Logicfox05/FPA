import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import {
  OutputType,
  CircleMemberView,
  MemberLocation,
} from "./overview_GET.schema";
import superjson from "superjson";

export async function handle(request: Request) {
  try {
    const { user } = await getServerUserSession(request);
    const result = await getUserPrimaryCircle(user.id);

    if (!result) {
      return new Response(
        superjson.stringify({ hasCircle: false } satisfies OutputType),
        { headers: { "Content-Type": "application/json" } },
      );
    }

    const { circle, membership } = result;

    const memberRows = await db
      .selectFrom("circleMembers")
      .innerJoin("users", "users.id", "circleMembers.userId")
      .select([
        "users.id as userId",
        "users.displayName as displayName",
        "users.avatarUrl as avatarUrl",
        "circleMembers.relationship as relationship",
        "circleMembers.sharingEnabled as sharingEnabled",
      ])
      .where("circleMembers.circleId", "=", circle.id)
      .orderBy("circleMembers.joinedAt", "asc")
      .execute();

    const latestRows = await db
      .selectFrom("locations")
      .select([
        "userId",
        "latitude",
        "longitude",
        "accuracyMeters",
        "batteryPercent",
        "photoUrl",
        "recordedAt",
      ])
      .distinctOn("userId")
      .where("circleId", "=", circle.id)
      .orderBy("userId")
      .orderBy("recordedAt", "desc")
      .execute();

    const latestByUser = new Map<number, MemberLocation>();
    for (const row of latestRows) {
      latestByUser.set(row.userId, {
        latitude: row.latitude,
        longitude: row.longitude,
        accuracyMeters: row.accuracyMeters,
        batteryPercent: row.batteryPercent,
        photoUrl: row.photoUrl,
        recordedAt: row.recordedAt,
      });
    }

    const members: CircleMemberView[] = memberRows.map((m) => ({
      userId: m.userId,
      displayName: m.displayName,
      avatarUrl: m.avatarUrl,
      relationship: m.relationship,
      isSelf: m.userId === user.id,
      isAdmin: m.userId === circle.adminUserId,
      sharingEnabled: m.sharingEnabled,
      // Privacy: only expose a location while the member is actively sharing.
      latestLocation: m.sharingEnabled
        ? latestByUser.get(m.userId) ?? null
        : null,
    }));

    const output: OutputType = {
      hasCircle: true,
      circle: {
        id: circle.id,
        name: circle.name,
        inviteCode: circle.inviteCode,
        isAdmin: circle.adminUserId === user.id,
        retentionDays: circle.retentionDays,
      },
      me: { userId: user.id, sharingEnabled: membership.sharingEnabled },
      members,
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
    console.error("circle/overview error:", error);
    return new Response(
      superjson.stringify({ error: "Failed to load circle overview" }),
      { status: 400, headers: { "Content-Type": "application/json" } },
    );
  }
}
