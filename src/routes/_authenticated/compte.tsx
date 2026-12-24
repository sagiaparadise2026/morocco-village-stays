import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BOOKING_STATUS, BookingChat } from "@/components/BookingChat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatDH } from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/compte")({
  head: () => ({
    meta: [
      { title: "Mes réservations — Bladi Tour" },
      { name: "description", content: "Suivez vos réservations et discutez avec vos hôtes." },
      { property: "og:title", content: "Mes réservations — Bladi Tour" },
      { property: "og:description", content: "Suivez vos réservations et discutez avec vos hôtes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Account,
});

function Account() {
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["my-bookings", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("*, houses(id, name, douar, province, photos)")
        .eq("tourist_id", userId).order("created_at", { ascending: false }).order("id").limit(100);
      if (error) throw error;
      return data;
    },
  });
  const cancel = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["my-bookings"] }),
    onError: () => toast.error("L'annulation a échoué."),
  });

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Mes réservations</h1>
      {isLoading ? <p className="mt-6 text-muted-foreground">Chargement…</p> : null}
      {!isLoading && bookings.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="font-semibold text-foreground">Vous n'avez pas encore de réservation.</p>
          <Button asChild className="mt-4"><Link to="/recherche">Explorer les maisons</Link></Button>
        </div>
      ) : null}
      <ul className="mt-6 space-y-4">
        {bookings.map((b) => (
          <li key={b.id} className="grid gap-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:grid-cols-[120px_minmax(0,1fr)_auto] sm:items-center">
            {b.houses?.photos[0] ? <img src={b.houses.photos[0]} alt="" loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" /> : <span />}
            <div className="min-w-0">
              <p className="truncate font-bold text-foreground">{b.houses?.name ?? "Maison"}</p>
              <p className="truncate text-sm text-muted-foreground">{[b.houses?.douar, b.houses?.province].filter(Boolean).join(", ")}</p>
              <p className="mt-1 text-sm text-foreground">Du {b.check_in} au {b.check_out} · {b.guests} pers. · <span className="font-bold">{formatDH(b.total_amount)}</span></p>
              <Badge variant={b.status === "confirmed" ? "default" : "secondary"} className="mt-2">{BOOKING_STATUS[b.status] ?? b.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <BookingChat bookingId={b.id} title={b.houses?.name ?? "Discussion"} />
              {b.status !== "cancelled" ? <Button variant="ghost" size="sm" onClick={() => cancel.mutate(b.id)}>Annuler</Button> : null}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
