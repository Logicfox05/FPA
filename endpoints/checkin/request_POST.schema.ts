import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  targetUserId: z.number().int().positive(),
  message: z.string().trim().max(200).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  requestId: number;
  targetName: string;
};

export const postCheckinRequest = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/checkin/request`, {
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
