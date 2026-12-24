import { createFileRoute, redirect } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BOOKING_STATUS } from "@/components/BookingChat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { REGIONS } from "@/lib/morocco";
import { PLANS, formatDH } from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!data) throw redirect({ to: "/" });
  },
  head: () => ({
    meta: [
      { title: "Administration — Bladi Tour" },
      { name: "description", content: "Tableau de bord administrateur de Bladi Tour." },
      { property: "og:title", content: "Administration — Bladi Tour" },
      { property: "og:description", content: "Tableau de bord administrateur de Bladi Tour." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const statsSchema = z.object({
  houses: z.number(), pending: z.number(), bookings: z.number(), revenue: z.number(), commission: z.number(), subscriptions: z.number(),
});
const STATUS: Record<string, string> = { pending: "À valider", approved: "Publiée", rejected: "Refusée" };

function Admin() {
  const qc = useQueryClient();
  const { data: stats } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_stats");
      if (error) throw error;
      return statsSchema.parse(data);
    },
  });
  const { data: houses = [] } = useQuery({
    queryKey: ["admin", "houses"],
    queryFn: async () => {
      const { data, error } = await supabase.from("houses").select("id, name, host_name, region_id, province, douar, price_per_night, status")
        .order("region_id").order("created_at", { ascending: false }).order("id").limit(1000);
      if (error) throw error;
      return data;
    },
  });
  const { data: subs = [] } = useQuery({
    queryKey: ["admin", "subs"],
    queryFn: async () => {
      const [s, p] = await Promise.all([
        supabase.from("subscriptions").select("id, owner_id, plan, price_dh, status, created_at").order("created_at", { ascending: false }).limit(500),
        supabase.from("profiles").select("id, full_name").limit(1000),
      ]);
      if (s.error) throw s.error;
      const names = new Map((p.data ?? []).map((x) => [x.id, x.full_name]));
      return s.data.map((x) => ({ ...x, owner: names.get(x.owner_id) || "Propriétaire" }));
    },
  });
  const { data: payments = [] } = useQuery({
    queryKey: ["admin", "payments"],
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("id, contact_name, check_in, check_out, total_amount, commission_amount, status, payment_status, houses(name)")
        .order("created_at", { ascending: false }).order("id").limit(300);
      if (error) throw error;
      return data;
    },
  });
  const review = useMutation({
    mutationFn: async (v: { id: string; status: "approved" | "rejected" }) => {
      const { error } = await supabase.from("houses").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin"] }),
    onError: () => toast.error("La validation a échoué."),
  });

  const cards = [
    { label: "Maisons", value: stats?.houses ?? "—" },
    { label: "À valider", value: stats?.pending ?? "—" },
    { label: "Réservations", value: stats?.bookings ?? "—" },
    { label: "Volume réservé", value: stats ? formatDH(stats.revenue) : "—" },
    { label: "Commission 10 %", value: stats ? formatDH(stats.commission) : "—" },
    { label: "Abonnements actifs", value: stats?.subscriptions ?? "—" },
  ];

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Administration</h1>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-border bg-card p-4 shadow-card">
            <p className="text-xs font-medium text-muted-foreground">{c.label}</p>
            <p className="mt-1 text-xl font-extrabold text-foreground">{c.value}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="houses" className="mt-8">
        <TabsList>
          <TabsTrigger value="houses">Maisons par région</TabsTrigger>
          <TabsTrigger value="subs">Abonnements</TabsTrigger>
          <TabsTrigger value="payments">Paiements</TabsTrigger>
        </TabsList>

        <TabsContent value="houses" className="space-y-8 pt-4">
          {REGIONS.map((r) => {
            const list = houses.filter((h) => h.region_id === r.id);
            return (
              <section key={r.id}>
                <h2 className="text-lg font-bold text-foreground">{r.name} <span className="text-sm font-normal text-muted-foreground">({list.length})</span></h2>
                {list.length ? (
                  <ul className="mt-3 space-y-2">
                    {list.map((h) => (
                      <li key={h.id} className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">{h.name} <span className="font-normal text-muted-foreground">· {h.host_name}</span></p>
                          <p className="truncate text-sm text-muted-foreground">{[h.douar, h.province].filter(Boolean).join(", ")} · {formatDH(h.price_per_night)} / nuit</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={h.status === "approved" ? "default" : h.status === "rejected" ? "destructive" : "secondary"}>{STATUS[h.status] ?? h.status}</Badge>
                          {h.status !== "approved" ? <Button size="sm" onClick={() => review.mutate({ id: h.id, status: "approved" })}><Check className="h-4 w-4" /> Valider</Button> : null}
                          {h.status !== "rejected" ? <Button size="sm" variant="outline" onClick={() => review.mutate({ id: h.id, status: "rejected" })}><X className="h-4 w-4" /> Refuser</Button> : null}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-sm text-muted-foreground">Aucune maison dans cette région.</p>}
              </section>
            );
          })}
        </TabsContent>

        <TabsContent value="subs" className="pt-4">
          {subs.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Propriétaire</TableHead><TableHead>Formule</TableHead><TableHead>Prix</TableHead><TableHead>Statut</TableHead></TableRow></TableHeader>
              <TableBody>
                {subs.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>{s.owner}</TableCell>
                    <TableCell>{PLANS.find((p) => p.id === s.plan)?.name ?? s.plan}</TableCell>
                    <TableCell>{s.price_dh} DH/mois</TableCell>
                    <TableCell>{s.status === "active" ? "Actif" : "En attente de paiement"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground">Aucun abonnement pour l'instant.</p>}
        </TabsContent>

        <TabsContent value="payments" className="pt-4">
          {payments.length ? (
            <Table>
              <TableHeader><TableRow><TableHead>Maison</TableHead><TableHead>Voyageur</TableHead><TableHead>Séjour</TableHead><TableHead>Total</TableHead><TableHead>Commission</TableHead><TableHead>Statut</TableHead><TableHead>Paiement</TableHead></TableRow></TableHeader>
              <TableBody>
                {payments.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>{b.houses?.name ?? "—"}</TableCell>
                    <TableCell>{b.contact_name || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{b.check_in} → {b.check_out}</TableCell>
                    <TableCell>{formatDH(b.total_amount)}</TableCell>
                    <TableCell className="font-semibold">{formatDH(b.commission_amount)}</TableCell>
                    <TableCell>{BOOKING_STATUS[b.status] ?? b.status}</TableCell>
                    <TableCell>{b.payment_status === "paid" ? "Payé" : "Non payé"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground">Aucune réservation pour l'instant.</p>}
        </TabsContent>
      </Tabs>
    </div>
  );
}
