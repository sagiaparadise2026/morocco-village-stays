import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import type { BladiSuggestion } from "./bladi-types";
import { REGIONS } from "./morocco-names";
import { publicSupabase } from "./supabase-public.server";

const LANG_NAMES = { fr: "français", ar: "arabe", en: "English", es: "español" } as const;
type Lang = keyof typeof LANG_NAMES;

async function runJson(instructions: string, input: { role: "user" | "assistant"; content: string }[], name: string, schema: Record<string, unknown>): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions,
    input,
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  let completed = false;
  for await (const ev of stream) {
    if (ev.type === "response.output_text.delta") text += ev.delta;
    else if (ev.type === "response.completed") completed = true;
  }
  if (!completed) throw new Error("incomplete");
  return JSON.parse(text) as unknown;
}


export async function askBladiModel(lang: Lang, messages: { role: "user" | "assistant"; content: string }[]): Promise<{ reply: string; houses: BladiSuggestion[]; error?: string }> {
  const { data: rows, error } = await publicSupabase()
    .from("houses")
    .select("id, name, region_id, province, douar, price_per_night, max_guests, services, activities, photos")
    .eq("status", "approved").order("reviews_count", { ascending: false }).limit(120);
  if (error) {
    console.error("askBladi houses", error.message);
    return { reply: "", houses: [], error: "unavailable" };
  }
  const catalog = rows.map((h) => ({
    id: h.id, name: h.name, region: REGIONS[h.region_id] ?? h.region_id, province: h.province, douar: h.douar,
    price_dh_per_night: h.price_per_night, max_guests: h.max_guests, services: h.services, activities: h.activities,
  }));
  const instructions = [
    `Tu es « Bladi IA », l'assistant de Bladi Tour (tourisme rural au Maroc). Réponds toujours en ${LANG_NAMES[lang]}, de façon chaleureuse et brève.`,
    "Quand le voyageur donne un budget et/ou une région, propose exactement 3 maisons du catalogue qui correspondent le mieux (budget par nuit en DH, région, activités), avec une phrase par maison.",
    "S'il manque le budget ou la région, pose la question et propose quand même 3 maisons variées. N'invente jamais de maison : utilise uniquement les id du catalogue.",
    "Tu peux aussi traduire un message entre français, arabe, anglais et espagnol si on te le demande (house_ids vide dans ce cas).",
    `Catalogue JSON : ${JSON.stringify(catalog)}`,
  ].join("\n");
  try {
    const out = await runJson(instructions, messages, "bladi_reply", {
      type: "object", additionalProperties: false, required: ["reply", "house_ids"],
      properties: { reply: { type: "string" }, house_ids: { type: "array", items: { type: "string" } } },
    });
    const o = out as { reply?: unknown; house_ids?: unknown };
    const ids = Array.isArray(o.house_ids) ? o.house_ids.filter((x): x is string => typeof x === "string").slice(0, 3) : [];
    const houses = ids.flatMap((id) => {
      const h = rows.find((r) => r.id === id);
      return h ? [{ id: h.id, name: h.name, place: [h.douar, h.province].filter(Boolean).join(", "), price: h.price_per_night, photo: h.photos[0] ?? null }] : [];
    });
    return { reply: typeof o.reply === "string" ? o.reply : "", houses };
  } catch (e) {
    console.error("askBladi", e instanceof GatewayError ? `${e.code} ${e.httpStatus ?? ""}` : e);
    return { reply: "", houses: [], error: e instanceof GatewayError && e.httpStatus === 402 ? "credits" : "unavailable" };
  }
}

export async function translateWithModel(target: Lang, items: { id: string; text: string }[]): Promise<{ translations: { id: string; text: string }[]; error?: string }> {
  try {
    const out = await runJson(
      `Traduis chaque message en ${LANG_NAMES[target]}. Garde le sens et le ton, ne réponds pas aux messages. Si un message est déjà dans cette langue, renvoie-le tel quel. Conserve les id.`,
      [{ role: "user", content: JSON.stringify(items) }],
      "translations",
      {
        type: "object", additionalProperties: false, required: ["translations"],
        properties: { translations: { type: "array", items: { type: "object", additionalProperties: false, required: ["id", "text"], properties: { id: { type: "string" }, text: { type: "string" } } } } },
      },
    );
    const list = (out as { translations?: unknown }).translations;
    const translations = Array.isArray(list)
      ? list.flatMap((t: unknown) => {
          const r = t as { id?: unknown; text?: unknown };
          return typeof r.id === "string" && typeof r.text === "string" ? [{ id: r.id, text: r.text }] : [];
        })
      : [];
    return { translations };
  } catch (e) {
    console.error("translate", e instanceof GatewayError ? `${e.code} ${e.httpStatus ?? ""}` : e);
    return { translations: [], error: "unavailable" };
  }
}
