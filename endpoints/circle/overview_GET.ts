import { db } from "../../helpers/db";
import { getServerUserSession } from "../../helpers/getServerUserSession";
import { getUserPrimaryCircle } from "../../helpers/getUserPrimaryCircle";
import { isSharingActive } from "../../helpers/isSharingActive";
import { NotAuthenticatedError } from "../../helpers/getSetServerSession";
import {
  OutputType,
  CircleMemberView,
  MemberLocation,
} from "./overview_GET.schema";
import superjson from "superjson";

const SOS_WINDOW_MS = 60 * 60 * 1000;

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
    const now = new Date();

    const memberRows = await db
      .selectFrom("circleMembers")
      .innerJoin("users", "users.id", "circleMembers.userId")
      .select([
        "users.id as userId",
        "users.displayName as displayName",
        "users.avatarUrl as avatarUrl",
        "circleMembers.relationship as relationship",
        "circleMembers.sharingEnabled as sharingEnabled",
        "circleMembers.sharingUntil as sharingUntil",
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
        "kind",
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
        kind: row.kind,
      });
    }

    const members: CircleMemberView[] = memberRows.map((m) => {
      const active = isSharingActive(
        { sharingEnabled: m.sharingEnabled, sharingUntil: m.sharingUntil },
        now,
      );
      return {
        userId: m.userId,
        displayName: m.displayName,
        avatarUrl: m.avatarUrl,
        relationship: m.relationship,
        isSelf: m.userId === user.id,
        isAdmin: m.userId === circle.adminUserId,
        sharingEnabled: active,
        sharingUntil: m.sharingUntil,
        // Privacy: only expose a location while the member is actively sharing.
        latestLocation: active ? latestByUser.get(m.userId) ?? null : null,
      };
    });

    const pendingRows = await db
      .selectFrom("checkinRequests")
      .innerJoin("users", "users.id", "checkinRequests.requesterUserId")
      .select([
        "checkinRequests.id as id",
        "checkinRequests.message as message",
        "checkinRequests.createdAt as createdAt",
        "users.id as requesterUserId",
        "users.displayName as requesterName",
      ])
      .where("checkinRequests.circleId", "=", circle.id)
      .where("checkinRequests.targetUserId", "=", user.id)
      .where("checkinRequests.status", "=", "pending")
      .orderBy("checkinRequests.createdAt", "desc")
      .limit(20)
      .execute();

    const sosRows = await db
      .selectFrom("locations")
      .innerJoin("users", "users.id", "locations.userId")
      .select([
        "locations.userId as userId",
        "users.displayName as displayName",
        "locations.latitude as latitude",
        "locations.longitude as longitude",
        "locations.recordedAt as recordedAt",
      ])
      .where("locations.circleId", "=", circle.id)
      .where("locations.kind", "=", "sos")
      .where("locations.recordedAt", ">", new Date(now.getTime() - SOS_WINDOW_MS))
      .orderBy("locations.recordedAt", "desc")
      .limit(10)
      .execute();

    const output: OutputType = {
      hasCircle: true,
      circle: {
        id: circle.id,
        name: circle.name,
        inviteCode: circle.inviteCode,
        isAdmin: circle.adminUserId === user.id,
        retentionDays: circle.retentionDays,
      },
      me: {
        userId: user.id,
        sharingEnabled: isSharingActive(
          {
            sharingEnabled: membership.sharingEnabled,
            sharingUntil: membership.sharingUntil,
          },
          now,
        ),
        sharingUntil: membership.sharingUntil,
      },
      members,
      pendingCheckins: pendingRows.map((p) => ({
        id: p.id,
        requesterUserId: p.requesterUserId,
        requesterName: p.requesterName,
        message: p.message,
        createdAt: p.createdAt,
      })),
      recentSos: sosRows.map((s) => ({
        userId: s.userId,
        displayName: s.displayName,
        latitude: s.latitude,
        longitude: s.longitude,
        recordedAt: s.recordedAt,
      })),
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
