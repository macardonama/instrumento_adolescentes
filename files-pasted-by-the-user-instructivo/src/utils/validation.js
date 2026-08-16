import { z } from "zod";

export const uuidParamSchema = z.object({ id: z.string().uuid() });
export const booleanQuery = z.enum(["true", "false"]).transform((value) => value === "true").optional();
