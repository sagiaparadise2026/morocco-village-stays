import { z } from "zod";
import type { Database, Json } from "@/integrations/supabase/types";

type Row = Database["public"]["Tables"]["houses"]["Row"];

const contact = z.object({ phone: z.string().max(40).optional(), address: z.string().max(200).optional() });

export const securitySchema = z.object({
  gendarmerie: contact.optional(),
  police: contact.optional(),
  ambulance: contact.optional(),
  hospital: z.object({
    name: z.string().max(120).optional(),
    address: z.string().max(200).optional(),
    distance_km: z.number().min(0).max(2000).optional(),
    phone: z.string().max(40).optional(),
  }).optional(),
  pharmacy: z.object({
    name: z.string().max(120).optional(),
    hours: z.string().max(80).optional(),
    phone: z.string().max(40).optional(),
  }).optional(),
});

export type Security = z.infer<typeof securitySchema>;
export type HouseActivity = { id: string; price: number };
export type House = Omit<Row, "activities" | "security"> & { activities: HouseActivity[]; security: Security };

const activitiesSchema = z.array(z.object({ id: z.string(), price: z.coerce.number().catch(0) }));

export function toHouse(row: Row): House {
  const acts = activitiesSchema.safeParse(row.activities as Json);
  const sec = securitySchema.safeParse(row.security as Json);
  return { ...row, activities: acts.success ? acts.data : [], security: sec.success ? sec.data : {} };
}
