import superjson from "superjson";

export type MyDataSummary = {
  account: { displayName: string; email: string; joinedAt: Date | null };
  circle: { name: string; memberCount: number } | null;
  locations: {
    total: number;
    oldest: Date | null;
    newest: Date | null;
    retentionDays: number;
  };
  // Exactly who can currently see this person's location, by name.
  visibleTo: string[];
  sharingActive: boolean;
};

export type OutputType = MyDataSummary;

export const getMyData = async (init?: RequestInit): Promise<OutputType> => {
  const result = await fetch(`/_api/me/data`, {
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
