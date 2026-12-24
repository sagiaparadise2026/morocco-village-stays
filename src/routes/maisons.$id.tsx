import { useState, type FormEvent } from "react";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { BedDouble, Cross, Hospital, MapPin, MessageCircle, Navigation, Pill, Shield, Siren, Star, Users } from "lucide-react";
import { toast } from "sonner";
import { MoroccoMap } from "@/components/MoroccoMap";
import { SosNumbers } from "@/components/SosButton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import type { House } from "@/lib/house-model";
import { getHouse } from "@/lib/houses.functions";
import { ACTIVITIES, SERVICES, optionLabel, regionById } from "@/lib/morocco";
import { computeBooking, formatDH, nightsBetween } from "@/lib/pricing";

const houseQuery = (id: string) => queryOptions({ queryKey: ["house", id], queryFn: () => getHouse({ data: { id } }) });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const Route = createFileRoute("/maisons/$id")({
  loader: ({ context, params }) => {
    if (!UUID.test(params.id)) throw notFound();
    return context.queryClient.ensureQueryData(houseQuery(params.id));
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "Maison — Bladi Tour" }, { name: "robots", content: "noindex" }] };
    const title = `${loaderData.name} à ${loaderData.douar || loaderData.province} — Bladi Tour`;
    const description = (loaderData.description || `Maison rurale à ${loaderData.province}`).slice(0, 155);
    return {
      meta: [
        { title }, { name: "description", content: description },
        { property: "og:title", content: title }, { property: "og:description", content: description },
        { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: HousePage,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="container-page py-20 text-center text-muted-foreground">{error.message}</p>,
  notFoundComponent: () => (
    <div className="container-page py-20 text-center">
      <p className="text-lg font-semibold text-foreground">Cette maison est introuvable.</p>
      <Link to="/recherche" className="mt-3 inline-block text-primary underline">Voir toutes les maisons</Link>
    </div>
  ),
});

function HousePage() {
  const { id } = Route.useParams();
  const { data: h } = useSuspenseQuery(houseQuery(id));
  const region = regionById(h.region_id);
  const [main, ...rest] = h.photos;

  return (
    <div className="container-page py-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">{h.name}</h1>
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        {h.reviews_count > 0 ? <span className="flex items-center gap-1 text-foreground"><Star className="h-4 w-4 fill-sun text-sun" /> {h.rating} · {h.reviews_count} avis</span> : null}
        <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {[h.douar, h.commune, h.province, region?.name].filter(Boolean).join(" · ")}</span>
      </p>

      <div className="mt-4 grid gap-2 md:grid-cols-[2fr_1fr]">
        <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted md:aspect-auto md:h-[440px]">
          {main ? <img src={main} alt={h.name} fetchPriority="high" className="h-full w-full object-cover" /> : null}
        </div>
        {rest.length ? (
          <div className="grid grid-cols-3 gap-2 md:h-[440px] md:grid-cols-1 md:overflow-y-auto">
            {rest.map((p, i) => (
              <img key={p} src={p} alt={`${h.name} — photo ${i + 2}`} loading="lazy" className="aspect-[4/3] w-full rounded-2xl object-cover md:aspect-auto md:h-[216px]" />
            ))}
          </div>
        ) : null}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-10">
          <section>
            <h2 className="text-xl font-bold text-foreground">Maison d'hôtes chez {h.host_name || "l'habitant"}</h2>
            <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><BedDouble className="h-4 w-4" /> {h.bedrooms} chambre{h.bedrooms > 1 ? "s" : ""}</span>
              <span className="flex items-center gap-1"><Users className="h-4 w-4" /> jusqu'à {h.max_guests} personnes</span>
            </p>
            <p className="mt-4 text-foreground">{h.description}</p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground">Services</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SERVICES.filter((s) => h.services.includes(s.id)).map((s) => (
                <li key={s.id} className="flex items-center gap-2 text-sm text-foreground"><s.icon className="h-5 w-5 shrink-0 text-primary" /> {s.label}</li>
              ))}
            </ul>
          </section>

          {h.activities.length ? (
            <section>
              <h2 className="text-xl font-bold text-foreground">Activités proposées</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {h.activities.map((a) => {
                  const Icon = ACTIVITIES.find((x) => x.id === a.id)?.icon;
                  return (
                    <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-border p-3 text-sm">
                      <span className="flex min-w-0 items-center gap-2 text-foreground">{Icon ? <Icon className="h-5 w-5 shrink-0 text-sun" /> : null}<span className="truncate">{optionLabel(ACTIVITIES, a.id)}</span></span>
                      <span className="shrink-0 font-semibold text-foreground">{formatDH(a.price)}<span className="font-normal text-muted-foreground"> / pers.</span></span>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          <section>
            <h2 className="text-xl font-bold text-foreground">Localisation</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              GPS {h.lat.toFixed(5)}, {h.lng.toFixed(5)}
              {h.nearest_city ? ` · à ${h.distance_km} km de ${h.nearest_city}` : ""}
            </p>
            <MoroccoMap className="mt-4 h-72" points={[{ id: h.id, kind: "house", name: h.name, lat: h.lat, lng: h.lng }]} center={{ lat: h.lat, lng: h.lng }} zoom={10} />
            <Button asChild className="mt-4">
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`} target="_blank" rel="noopener noreferrer">
                <Navigation className="h-4 w-4" /> Itinéraire Google Maps
              </a>
            </Button>
          </section>

          <SecuritySection house={h} />
        </div>

        <BookingCard house={h} />
      </div>
    </div>
  );
}

function Tel({ phone }: { phone: string | undefined }) {
  return phone ? <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className="font-semibold text-primary underline">{phone}</a> : <span className="text-muted-foreground">Téléphone non renseigné</span>;
}

function SecuritySection({ house }: { house: House }) {
  const s = house.security;
  const rows = [
    { icon: Shield, title: "Gendarmerie", lines: [s.gendarmerie?.address], phone: s.gendarmerie?.phone ?? "177" },
    { icon: Siren, title: "Police", lines: [s.police?.address], phone: s.police?.phone ?? "19" },
    { icon: Cross, title: "Ambulance", lines: [s.ambulance?.address], phone: s.ambulance?.phone ?? "15" },
    { icon: Hospital, title: "Hôpital le plus proche", lines: [s.hospital?.name, s.hospital?.address, s.hospital?.distance_km != null ? `à ${s.hospital.distance_km} km` : undefined], phone: s.hospital?.phone },
    { icon: Pill, title: "Pharmacie", lines: [s.pharmacy?.name, s.pharmacy?.hours ? `Horaires : ${s.pharmacy.hours}` : undefined], phone: s.pharmacy?.phone },
  ];
  return (
    <section className="rounded-2xl border border-border bg-secondary p-5">
      <h2 className="flex items-center gap-2 text-xl font-bold text-foreground"><Shield className="h-5 w-5 text-primary" /> Sécurité à {house.douar || house.commune || house.province}</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {rows.map((r) => (
          <li key={r.title} className="rounded-xl bg-card p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-foreground"><r.icon className="h-4 w-4 text-primary" /> {r.title}</p>
            {r.lines.filter(Boolean).map((l) => <p key={l} className="mt-0.5 text-muted-foreground">{l}</p>)}
            <p className="mt-1"><Tel phone={r.phone || undefined} /></p>
          </li>
        ))}
      </ul>
      <p className="mb-2 mt-5 text-sm font-semibold text-foreground">SOS — appel direct</p>
      <SosNumbers />
    </section>
  );
}

function BookingCard({ house }: { house: House }) {
  const { user, profile } = useAuth();
  const today = new Date().toISOString().slice(0, 10);
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [acts, setActs] = useState<string[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ total: number; nights: number } | null>(null);

  const nights = nightsBetween(checkIn, checkOut);
  const price = computeBooking({
    pricePerNight: house.price_per_night, nights, guests,
    activityPrices: house.activities.filter((a) => acts.includes(a.id)).map((a) => a.price),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (nights < 1) return void toast.error("Choisissez une date de départ après l'arrivée.");
    setBusy(true);
    const { data, error } = await supabase.from("bookings").insert({
      house_id: house.id, tourist_id: user.id, check_in: checkIn, check_out: checkOut, guests, activity_ids: acts,
      contact_name: (name || profile?.full_name || "").trim().slice(0, 100),
      contact_phone: (phone || profile?.phone || "").trim().slice(0, 40) || null,
      contact_email: user.email ?? null,
    }).select("total_amount, nights").single();
    setBusy(false);
    if (error) return void toast.error(error.message || "La réservation n'a pas pu être enregistrée.");
    setDone({ total: data.total_amount, nights: data.nights });
  }

  if (done) {
    const text = `Bladi Tour — demande de réservation : ${house.name} (${house.douar}, ${house.province}), du ${checkIn} au ${checkOut}, ${guests} pers., total ${formatDH(done.total)}.`;
    return (
      <aside className="h-fit rounded-2xl border border-border bg-card p-6 shadow-float lg:sticky lg:top-20">
        <p className="text-lg font-bold text-foreground">Demande envoyée</p>
        <p className="mt-1 text-sm text-muted-foreground">{done.nights} nuit{done.nights > 1 ? "s" : ""} · total {formatDH(done.total)}. L'hôte doit encore confirmer.</p>
        <Button asChild variant="outline" className="mt-4 w-full">
          <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" /> Garder la confirmation sur WhatsApp</a>
        </Button>
        <Button asChild className="mt-2 w-full"><Link to="/compte">Voir mes réservations</Link></Button>
      </aside>
    );
  }

  return (
    <aside className="h-fit rounded-2xl border border-border bg-card p-6 shadow-float lg:sticky lg:top-20">
      <p className="text-foreground"><span className="text-2xl font-extrabold">{formatDH(house.price_per_night)}</span> <span className="text-muted-foreground">/ nuit</span></p>
      <form onSubmit={submit} className="mt-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div><Label htmlFor="in">Arrivée</Label><Input id="in" type="date" required min={today} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} /></div>
          <div><Label htmlFor="out">Départ</Label><Input id="out" type="date" required min={checkIn || today} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} /></div>
        </div>
        <div>
          <Label htmlFor="guests">Voyageurs (max {house.max_guests})</Label>
          <Input id="guests" type="number" min={1} max={house.max_guests} required value={guests}
            onChange={(e) => setGuests(Math.max(1, Math.min(house.max_guests, Number(e.target.value) || 1)))} />
        </div>
        {house.activities.length ? (
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Ajouter des activités</p>
            <div className="space-y-2">
              {house.activities.map((a) => (
                <label key={a.id} className="flex items-center justify-between gap-2 text-sm text-foreground">
                  <span className="flex items-center gap-2">
                    <Checkbox checked={acts.includes(a.id)} onCheckedChange={(c) => setActs((p) => (c ? [...p, a.id] : p.filter((x) => x !== a.id)))} />
                    {optionLabel(ACTIVITIES, a.id)}
                  </span>
                  <span className="text-muted-foreground">{formatDH(a.price)} / pers.</span>
                </label>
              ))}
            </div>
          </div>
        ) : null}
        {user ? (
          <div className="grid gap-3">
            <div><Label htmlFor="cname">Nom</Label><Input id="cname" required maxLength={100} value={name || profile?.full_name || ""} onChange={(e) => setName(e.target.value)} /></div>
            <div><Label htmlFor="cphone">WhatsApp</Label><Input id="cphone" type="tel" maxLength={40} placeholder="+212 6…" value={phone || profile?.phone || ""} onChange={(e) => setPhone(e.target.value)} /></div>
          </div>
        ) : null}
        {nights > 0 ? (
          <dl className="space-y-1 border-t border-border pt-3 text-sm">
            <div className="flex justify-between text-muted-foreground"><dt>{nights} nuit{nights > 1 ? "s" : ""} × {formatDH(house.price_per_night)}</dt><dd>{formatDH(nights * house.price_per_night)}</dd></div>
            {acts.length ? <div className="flex justify-between text-muted-foreground"><dt>Activités × {guests} pers.</dt><dd>{formatDH(price.total - nights * house.price_per_night)}</dd></div> : null}
            <div className="flex justify-between pt-1 text-base font-bold text-foreground"><dt>Total</dt><dd>{formatDH(price.total)}</dd></div>
          </dl>
        ) : null}
        {user ? (
          <Button type="submit" className="w-full" size="lg" disabled={busy}>{busy ? "Envoi…" : "Réserver"}</Button>
        ) : (
          <Button asChild className="w-full" size="lg"><Link to="/auth">Se connecter pour réserver</Link></Button>
        )}
        <p className="text-center text-xs text-muted-foreground">Aucun paiement maintenant : l'hôte confirme d'abord votre demande.</p>
      </form>
    </aside>
  );
}
