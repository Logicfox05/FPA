import superjson from "superjson";

export type OutputType = {
  hasActiveConsent: boolean;
  grantedAt: Date | null;
  consentedVersion: string | null;
  currentVersion: string;
  needsReconsent: boolean;
  disclosure: { title: string; bullets: string[] };
};

export const getVerificationConsent = async (
  init?: RequestInit,
): Promise<OutputType> => {
  const result = await fetch(`/_api/verification/consent`, {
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
