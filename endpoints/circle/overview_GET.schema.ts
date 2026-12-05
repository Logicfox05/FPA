import superjson from "superjson";
import type { LocationKind } from "../../helpers/schema";

export type MemberLocation = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  batteryPercent: number | null;
  photoUrl: string | null;
  recordedAt: Date;
  kind: LocationKind;
};

export type CircleMemberView = {
  userId: number;
  displayName: string;
  avatarUrl: string | null;
  relationship: string | null;
  isSelf: boolean;
  isAdmin: boolean;
  sharingEnabled: boolean;
  sharingUntil: Date | null;
  latestLocation: MemberLocation | null;
};

export type PendingCheckin = {
  id: number;
  requesterUserId: number;
  requesterName: string;
  message: string | null;
  createdAt: Date;
};

export type SosAlert = {
  userId: number;
  displayName: string;
  latitude: number;
  longitude: number;
  recordedAt: Date;
};

export type OutputType =
  | { hasCircle: false }
  | {
      hasCircle: true;
      circle: {
        id: number;
        name: string;
        inviteCode: string;
        isAdmin: boolean;
        retentionDays: number;
      };
      me: {
        userId: number;
        sharingEnabled: boolean;
        sharingUntil: Date | null;
      };
      members: CircleMemberView[];
      pendingCheckins: PendingCheckin[];
      recentSos: SosAlert[];
    };

export const getCircleOverview = async (
  init?: RequestInit,
): Promise<OutputType> => {
  const result = await fetch(`/_api/circle/overview`, {
    method: "GET",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!result.ok) {
    const errorObject = superjson.parse<{ error: string }>(await result.text());
    throw new Error(errorObject.error);
  }
  return superjson.parse<OutputType>(await result.text());
};
