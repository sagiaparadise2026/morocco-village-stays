import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, LocateFixed, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BOOKING_STATUS, BookingChat } from "@/components/BookingChat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { securitySchema, type Security } from "@/lib/house-model";
import { ACTIVITIES, REGIONS, SERVICES, regionById } from "@/lib/morocco";
import { PLANS, computeBooking, formatDH, type PlanId } from "@/lib/pricing";

export const Route = createFileRoute("/_authenticated/proprietaire")({
  head: () => ({
    meta: [
      { title: "Espace propriétaire — Bladi Tour" },
      { name: "description", content: "Ajoutez votre maison, suivez vos réservations et discutez avec vos voyageurs." },
      { property: "og:title", content: "Espace propriétaire — Bladi Tour" },
      { property: "og:description", content: "Ajoutez votre maison et gérez vos réservations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OwnerSpace,
});

const HOUSE_STATUS: Record<string, string> = { pending: "En attente de validation", approved: "Publiée", rejected: "Refusée" };
const MAX_PHOTOS = 20;

function OwnerSpace() {
  const { userId } = Route.useRouteContext();
  const [tab, setTab] = useState("houses");
  return (
    <div className="container-page py-8">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Espace propriétaire</h1>
      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList className="grid h-auto w-full grid-cols-2 sm:w-fit sm:grid-cols-4">
          <TabsTrigger value="houses">Mes maisons</TabsTrigger>
          <TabsTrigger value="add">Ajouter</TabsTrigger>
          <TabsTrigger value="bookings">Réservations</TabsTrigger>
          <TabsTrigger value="plan">Abonnement</TabsTrigger>
        </TabsList>
        <TabsContent value="houses"><MyHouses userId={userId} onAdd={() => setTab("add")} /></TabsContent>
        <TabsContent value="add"><AddHouse userId={userId} onDone={() => setTab("houses")} /></TabsContent>
        <TabsContent value="bookings"><OwnerBookings userId={userId} /></TabsContent>
        <TabsContent value="plan"><Subscription userId={userId} /></TabsContent>
      </Tabs>
    </div>
  );
}

function MyHouses({ userId, onAdd }: { userId: string; onAdd: () => void }) {
  const qc = useQueryClient();
  const { data: houses = [], isLoading } = useQuery({
    queryKey: ["owner-houses", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("houses").select("id, name, douar, province, price_per_night, status, photos")
        .eq("owner_id", userId).order("created_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("houses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["owner-houses"] }),
    onError: () => toast.error("La suppression a échoué."),
  });
  if (isLoading) return <p className="mt-6 text-muted-foreground">Chargement…</p>;
  if (!houses.length) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center">
        <p className="font-semibold text-foreground">Vous n'avez pas encore ajouté de maison.</p>
        <Button className="mt-4" onClick={onAdd}>Ajouter ma maison</Button>
      </div>
    );
  }
  return (
    <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {houses.map((h) => (
        <li key={h.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
          {h.photos[0] ? <img src={h.photos[0]} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] bg-muted" />}
          <div className="p-4">
            <p className="truncate font-bold text-foreground">{h.name}</p>
            <p className="truncate text-sm text-muted-foreground">{[h.douar, h.province].filter(Boolean).join(", ")} · {formatDH(h.price_per_night)} / nuit</p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <Badge variant={h.status === "approved" ? "default" : "secondary"}>{HOUSE_STATUS[h.status] ?? h.status}</Badge>
              <Button variant="ghost" size="icon" aria-label={`Supprimer ${h.name}`} onClick={() => { if (window.confirm(`Supprimer « ${h.name} » ?`)) remove.mutate(h.id); }}><Trash2 className="h-4 w-4" /></Button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const num = (v: string) => (v.trim() === "" ? Number.NaN : Number(v.replace(",", ".")));

function AddHouse({ userId, onDone }: { userId: string; onDone: () => void }) {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [f, setF] = useState({
    name: "", description: "", region: "", province: "", commune: "", douar: "", lat: "", lng: "", price: "", bedrooms: "1", guests: "2",
    city: "", distance: "", gendarmerie: "", police: "", ambulance: "", hName: "", hAddress: "", hDistance: "", hPhone: "", pName: "", pHours: "", pPhone: "",
  });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));
  const [services, setServices] = useState<string[]>([]);
  const [acts, setActs] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const region = regionById(f.region);

  function locate() {
    if (!navigator.geolocation) return void toast.error("La localisation n'est pas disponible sur cet appareil.");
    navigator.geolocation.getCurrentPosition(
      (pos) => setF((p) => ({ ...p, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) })),
      () => toast.error("Impossible d'obtenir votre position."),
    );
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const lat = num(f.lat), lng = num(f.lng), price = num(f.price);
    if (!region || !f.province) return void toast.error("Choisissez la région et la province.");
    if (!(lat >= 20 && lat <= 36.5) || !(lng >= -17.5 && lng <= -0.5)) return void toast.error("Les coordonnées GPS doivent se trouver au Maroc.");
    if (!(price >= 50 && price <= 100000)) return void toast.error("Indiquez un prix par nuit valide.");
    if (files.length > MAX_PHOTOS) return void toast.error(`Maximum ${MAX_PHOTOS} photos.`);
    const t = (v: string) => (v.trim() ? v.trim() : undefined);
    const hDist = num(f.hDistance);
    const security: Security = {};
    const contact = (phone: string | undefined) => (phone ? { phone } : undefined);
    const g = contact(t(f.gendarmerie)), po = contact(t(f.police)), am = contact(t(f.ambulance));
    if (g) security.gendarmerie = g;
    if (po) security.police = po;
    if (am) security.ambulance = am;
    const hospital = { name: t(f.hName), address: t(f.hAddress), phone: t(f.hPhone), distance_km: Number.isFinite(hDist) ? hDist : undefined };
    const pharmacy = { name: t(f.pName), hours: t(f.pHours), phone: t(f.pPhone) };
    const checked = securitySchema.safeParse(JSON.parse(JSON.stringify({ ...security, hospital, pharmacy })));
    if (!checked.success) return void toast.error("Vérifiez les informations de sécurité.");

    setBusy(true);
    try {
      const photos: string[] = [];
      for (const file of files) {
        const ext = (file.name.split(".").pop() ?? "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg";
        const path = `${userId}/${crypto.randomUUID()}.${ext}`;
        const up = await supabase.storage.from("house-photos").upload(path, file, { contentType: file.type });
        if (up.error) throw up.error;
        const signed = await supabase.storage.from("house-photos").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
        if (signed.error) throw signed.error;
        photos.push(signed.data.signedUrl);
      }
      const activities = Object.entries(acts).map(([id, p]) => ({ id, price: Math.max(0, Math.round(num(p) || 0)) }));
      const { error } = await supabase.from("houses").insert({
        owner_id: userId, host_name: (profile?.full_name ?? "").split(" ")[0] ?? "",
        name: f.name.trim().slice(0, 100), description: f.description.trim().slice(0, 2000),
        region_id: region.id, province: f.province, commune: f.commune.trim().slice(0, 80), douar: f.douar.trim().slice(0, 80),
        lat, lng, price_per_night: Math.round(price),
        bedrooms: Math.max(1, Math.min(30, Math.round(num(f.bedrooms) || 1))), max_guests: Math.max(1, Math.min(60, Math.round(num(f.guests) || 1))),
        photos, services, activities, nearest_city: f.city.trim().slice(0, 80), distance_km: Math.max(0, num(f.distance) || 0), security: checked.data,
      });
      if (error) throw error;
      toast.success("Maison envoyée ! Elle sera publiée après validation par Bladi Tour.");
      void qc.invalidateQueries({ queryKey: ["owner-houses"] });
      onDone();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "L'enregistrement a échoué.");
    } finally {
      setBusy(false);
    }
  }

  const field = (id: keyof typeof f, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <div><Label htmlFor={id}>{label}</Label><Input id={id} value={f[id]} onChange={set(id)} {...props} /></div>
  );

  return (
    <form onSubmit={submit} className="mt-6 max-w-3xl space-y-8">
      <fieldset className="space-y-4">
        <legend className="text-lg font-bold text-foreground">La maison</legend>
        {field("name", "Nom de la maison", { required: true, maxLength: 100 })}
        <div><Label htmlFor="description">Description</Label><Textarea id="description" rows={4} maxLength={2000} value={f.description} onChange={set("description")} /></div>
        <div className="grid gap-4 sm:grid-cols-3">
          {field("price", "Prix par nuit (DH)", { required: true, inputMode: "numeric" })}
          {field("bedrooms", "Chambres", { required: true, inputMode: "numeric" })}
          {field("guests", "Personnes max.", { required: true, inputMode: "numeric" })}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-bold text-foreground">Où se trouve-t-elle ?</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Région</Label>
            <Select value={f.region} onValueChange={(v) => setF((p) => ({ ...p, region: v, province: "" }))}>
              <SelectTrigger aria-label="Région"><SelectValue placeholder="Choisir parmi les 12 régions" /></SelectTrigger>
              <SelectContent>{REGIONS.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Province / préfecture</Label>
            <Select value={f.province} onValueChange={(v) => setF((p) => ({ ...p, province: v }))} disabled={!region}>
              <SelectTrigger aria-label="Province"><SelectValue placeholder="Choisir la province" /></SelectTrigger>
              <SelectContent>{(region?.provinces ?? []).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {field("commune", "Commune", { required: true, maxLength: 80 })}
          {field("douar", "Douar", { required: true, maxLength: 80 })}
          {field("lat", "Latitude GPS", { required: true, inputMode: "decimal", placeholder: "31.13600" })}
          {field("lng", "Longitude GPS", { required: true, inputMode: "decimal", placeholder: "-7.91900" })}
        </div>
        <Button type="button" variant="outline" onClick={locate}><LocateFixed className="h-4 w-4" /> Utiliser ma position actuelle</Button>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("city", "Grande ville la plus proche", { maxLength: 80 })}
          {field("distance", "Distance (km)", { inputMode: "decimal" })}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-lg font-bold text-foreground">Photos (jusqu'à {MAX_PHOTOS})</legend>
        <Input type="file" accept="image/*" multiple aria-label="Photos de la maison"
          onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, MAX_PHOTOS))} />
        <p className="text-sm text-muted-foreground">{files.length} photo{files.length > 1 ? "s" : ""} sélectionnée{files.length > 1 ? "s" : ""}</p>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-lg font-bold text-foreground">Services</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {SERVICES.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox checked={services.includes(s.id)} onCheckedChange={(c) => setServices((p) => (c ? [...p, s.id] : p.filter((x) => x !== s.id)))} /> {s.label}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-lg font-bold text-foreground">Activités et prix par personne</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {ACTIVITIES.map((a) => (
            <div key={a.id} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-2">
              <label className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                <Checkbox checked={a.id in acts}
                  onCheckedChange={(c) => setActs((p) => { const n = { ...p }; if (c) n[a.id] = n[a.id] ?? ""; else delete n[a.id]; return n; })} />
                <span className="truncate">{a.label}</span>
              </label>
              <Input inputMode="numeric" placeholder="Prix DH" aria-label={`Prix ${a.label}`} disabled={!(a.id in acts)}
                value={acts[a.id] ?? ""} onChange={(e) => setActs((p) => ({ ...p, [a.id]: e.target.value }))} />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-lg font-bold text-foreground">Sécurité de votre village</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          {field("gendarmerie", "Tél. Gendarmerie", { type: "tel", maxLength: 40, placeholder: "177" })}
          {field("police", "Tél. Police", { type: "tel", maxLength: 40, placeholder: "19" })}
          {field("ambulance", "Tél. Ambulance", { type: "tel", maxLength: 40, placeholder: "15" })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("hName", "Hôpital le plus proche", { maxLength: 120 })}
          {field("hAddress", "Adresse de l'hôpital", { maxLength: 200 })}
          {field("hDistance", "Distance de l'hôpital (km)", { inputMode: "decimal" })}
          {field("hPhone", "Téléphone de l'hôpital", { type: "tel", maxLength: 40 })}
          {field("pName", "Pharmacie", { maxLength: 120 })}
          {field("pHours", "Horaires de la pharmacie", { maxLength: 80, placeholder: "9h–20h" })}
          {field("pPhone", "Téléphone de la pharmacie", { type: "tel", maxLength: 40 })}
        </div>
      </fieldset>

      <Button type="submit" size="lg" disabled={busy}>{busy ? "Envoi en cours…" : "Envoyer pour validation"}</Button>
    </form>
  );
}

function OwnerBookings({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: bookings = [], isLoading } = useQuery({
    queryKey: ["owner-bookings", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("bookings").select("*, houses!inner(name, owner_id)")
        .eq("houses.owner_id", userId).order("created_at", { ascending: false }).order("id").limit(100);
      if (error) throw error;
      return data;
    },
  });
  const setStatus = useMutation({
    mutationFn: async (v: { id: string; status: string }) => {
      const { error } = await supabase.from("bookings").update({ status: v.status }).eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["owner-bookings"] }),
    onError: () => toast.error("La mise à jour a échoué."),
  });
  if (isLoading) return <p className="mt-6 text-muted-foreground">Chargement…</p>;
  if (!bookings.length) return <p className="mt-6 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">Aucune réservation pour l'instant.</p>;
  return (
    <ul className="mt-6 space-y-4">
      {bookings.map((b) => {
        const payout = computeBooking({ pricePerNight: b.total_amount, nights: 1, guests: 1, activityPrices: [] }).ownerPayout;
        return (
          <li key={b.id} className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="min-w-0">
              <p className="truncate font-bold text-foreground">{b.houses.name} — {b.contact_name || "Voyageur"}</p>
              <p className="text-sm text-muted-foreground">Du {b.check_in} au {b.check_out} · {b.guests} pers.{b.contact_phone ? ` · ${b.contact_phone}` : ""}</p>
              <p className="mt-1 text-sm text-foreground">Total {formatDH(b.total_amount)} · commission Bladi Tour {formatDH(b.commission_amount)} · <span className="font-bold">vous recevez {formatDH(payout)}</span></p>
              <Badge variant={b.status === "confirmed" ? "default" : "secondary"} className="mt-2">{BOOKING_STATUS[b.status] ?? b.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              <BookingChat bookingId={b.id} title={`${b.houses.name} — ${b.contact_name || "Voyageur"}`} />
              {b.status === "pending" ? <Button size="sm" onClick={() => setStatus.mutate({ id: b.id, status: "confirmed" })}><Check className="h-4 w-4" /> Confirmer</Button> : null}
              {b.status !== "cancelled" ? <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: b.id, status: "cancelled" })}>Refuser</Button> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Subscription({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const { data: sub } = useQuery({
    queryKey: ["subscription", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("subscriptions").select("plan, status, price_dh").eq("owner_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const choose = useMutation({
    mutationFn: async (plan: PlanId) => {
      const { error } = await supabase.from("subscriptions").upsert({ owner_id: userId, plan }, { onConflict: "owner_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Formule enregistrée.");
      void qc.invalidateQueries({ queryKey: ["subscription"] });
    },
    onError: () => toast.error("Le choix de la formule a échoué."),
  });
  return (
    <div className="mt-6">
      {sub ? (
        <p className="mb-4 rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">
          Formule actuelle : <span className="font-bold">{PLANS.find((p) => p.id === sub.plan)?.name ?? sub.plan}</span> ({sub.price_dh} DH/mois) — {sub.status === "active" ? "active" : "en attente de paiement"}.
        </p>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((p) => (
          <div key={p.id} className={`rounded-2xl border bg-card p-6 shadow-card ${sub?.plan === p.id ? "border-primary" : "border-border"}`}>
            <p className="text-sm font-semibold text-muted-foreground">{p.name}</p>
            <p className="mt-1 text-3xl font-extrabold text-foreground">{p.price} DH<span className="text-sm font-medium text-muted-foreground"> / mois</span></p>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              {p.features.map((x) => <li key={x} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" /> {x}</li>)}
            </ul>
            <Button className="mt-5 w-full" variant={sub?.plan === p.id ? "secondary" : "default"} disabled={choose.isPending || sub?.plan === p.id} onClick={() => choose.mutate(p.id)}>
              {sub?.plan === p.id ? "Formule choisie" : `Choisir ${p.name}`}
            </Button>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">Le paiement en ligne de l'abonnement n'est pas encore activé : votre formule reste « en attente de paiement ».</p>
    </div>
  );
}
