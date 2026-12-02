import { z } from "zod";
import superjson from "superjson";

export const schema = z.object({
  name: z.string().trim().min(1, "Circle name is required").max(60),
  relationship: z.string().trim().max(40).optional(),
});

export type InputType = z.infer<typeof schema>;

export type OutputType = {
  circleId: number;
  inviteCode: string;
};

export const postCreateCircle = async (
  body: InputType,
  init?: RequestInit,
): Promise<OutputType> => {
  const validatedInput = schema.parse(body);
  const result = await fetch(`/_api/circle/create`, {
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
