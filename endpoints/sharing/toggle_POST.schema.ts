import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  enabled: z.boolean(),
  /** Optional time-box ("watch me home"): auto-stops after this many minutes. */
  durationMinutes: z.number().int().min(1).max(1440).nullable().optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  enabled: boolean;
  sharingUntil: Date | null;
};

export const postToggleSharing = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/sharing/toggle`, {
    method: "POST",
    body: superjson.stringify(validatedInput),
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
