import { createServerFn } from "@tanstack/react-start";
import { notFound } from "@tanstack/react-router";
import { z } from "zod";
import { toHouse } from "./house-model";
import { publicSupabase } from "./supabase-public.server";

const filters = z.object({
  region: z.string().max(40).optional(),
  province: z.string().max(80).optional(),
  q: z.string().max(80).optional(),
  maxPrice: z.number().int().min(1).max(100000).optional(),
  services: z.array(z.string().max(30)).max(12).optional(),
  activities: z.array(z.string().max(30)).max(12).optional(),
  limit: z.number().int().min(1).max(100).optional(),
});

export type HouseFilters = z.infer<typeof filters>;

export const listHouses = createServerFn({ method: "GET" })
  .inputValidator((d) => filters.parse(d ?? {}))
  .handler(async ({ data }) => {
    let q = publicSupabase().from("houses").select("*").eq("status", "approved");
    if (data.region) q = q.eq("region_id", data.region);
    if (data.province) q = q.eq("province", data.province);
    if (data.maxPrice) q = q.lte("price_per_night", data.maxPrice);
    if (data.services?.length) q = q.contains("services", data.services);
    for (const a of data.activities ?? []) q = q.contains("activities", JSON.stringify([{ id: a }]));
    const term = data.q?.replace(/[%,()*\\]/g, " ").trim();
    if (term) {
      const like = `%${term}%`;
      q = q.or(`name.ilike.${like},douar.ilike.${like},commune.ilike.${like},province.ilike.${like},nearest_city.ilike.${like}`);
    }
    const { data: rows, error } = await q
      .order("reviews_count", { ascending: false })
      .order("id")
      .limit(data.limit ?? 60);
    if (error) {
      console.error("listHouses", error.message);
      throw new Error("Impossible de charger les maisons");
    }
    return rows.map(toHouse);
  });

export const getHouse = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { data: row, error } = await publicSupabase()
      .from("houses").select("*").eq("id", data.id).eq("status", "approved").maybeSingle();
    if (error) {
      console.error("getHouse", error.message);
      throw new Error("Impossible de charger la maison");
    }
    if (!row) throw notFound();
    return toHouse(row);
  });
