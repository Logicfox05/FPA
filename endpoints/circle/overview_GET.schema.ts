import superjson from "superjson";

export type MemberLocation = {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  batteryPercent: number | null;
  photoUrl: string | null;
  recordedAt: Date;
};

export type CircleMemberView = {
  userId: number;
  displayName: string;
  avatarUrl: string | null;
  relationship: string | null;
  isSelf: boolean;
  isAdmin: boolean;
  sharingEnabled: boolean;
  latestLocation: MemberLocation | null;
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
      me: { userId: number; sharingEnabled: boolean };
      members: CircleMemberView[];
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
