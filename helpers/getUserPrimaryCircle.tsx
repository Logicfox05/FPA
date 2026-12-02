import { db } from "./db";
import type { Selectable } from "kysely";
import type { Circles, CircleMembers } from "./schema";

export type UserCircle = {
  circle: Selectable<Circles>;
  membership: Selectable<CircleMembers>;
};

/**
 * Returns the user's primary circle (their earliest-joined membership) and the
 * membership row, or null if they belong to no circle. Shared by every
 * circle-scoped endpoint so access is always checked against a real membership.
 */
export async function getUserPrimaryCircle(
  userId: number,
): Promise<UserCircle | null> {
  const membership = await db
    .selectFrom("circleMembers")
    .selectAll()
    .where("userId", "=", userId)
    .orderBy("joinedAt", "asc")
    .limit(1)
    .executeTakeFirst();

  if (!membership) return null;

  const circle = await db
    .selectFrom("circles")
    .selectAll()
    .where("id", "=", membership.circleId)
    .executeTakeFirst();

  if (!circle) return null;

  return { circle, membership };
}
