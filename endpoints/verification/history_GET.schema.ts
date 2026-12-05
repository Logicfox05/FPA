import superjson from "superjson";

export type VerificationHistoryItem = {
  id: number;
  createdAt: Date;
  flagged: boolean;
  flagReason: string | null;
  address: string;
  ipCity: string | null;
  ipCountry: string | null;
  ipDistanceKm: number | null;
  declaredDistanceKm: number | null;
};

export type OutputType = {
  items: VerificationHistoryItem[];
};

export const getVerificationHistory = async (
  init?: RequestInit,
): Promise<OutputType> => {
  const result = await fetch(`/_api/verification/history`, {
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
