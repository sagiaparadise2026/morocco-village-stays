import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { askBladiModel, translateWithModel } from "./bladi-ia.server";

const LANGS = ["fr", "ar", "en", "es"] as const;

const askInput = z.object({
  lang: z.enum(LANGS),
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1500) })).min(1).max(12),
});

export const askBladi = createServerFn({ method: "POST" })
  .inputValidator((d) => askInput.parse(d))
  .handler(async ({ data }) => askBladiModel(data.lang, data.messages));

const translateInput = z.object({
  target: z.enum(LANGS),
  items: z.array(z.object({ id: z.string().max(64), text: z.string().max(2000) })).min(1).max(30),
});

export const translateMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => translateInput.parse(d))
  .handler(async ({ data }) => translateWithModel(data.target, data.items));
