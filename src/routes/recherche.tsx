import { useMemo, useState } from "react";
import { createFileRoute, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { List, Map as MapIcon, SlidersHorizontal, X } from "lucide-react";
import { HouseCard } from "@/components/HouseCard";
import { MoroccoMap, type MapPoint } from "@/components/MoroccoMap";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import { listHouses, type HouseFilters } from "@/lib/houses.functions";
import { ACTIVITIES, REGIONS, SERVICES, regionById } from "@/lib/morocco";
import { formatDH } from "@/lib/pricing";

type Search = { region?: string; province?: string; q?: string; prix?: number; services?: string; activites?: string };

function parseSearch(s: Record<string, unknown>): Search {
  const out: Search = {};
  const str = (k: string) => {
    const v = s[k];
    return typeof v === "string" && v.trim() ? v.trim().slice(0, 200) : undefined;
  };
  const region = str("region");
  if (region && regionById(region)) out.region = region;
  const province = str("province");
  if (province) out.province = province;
  const q = str("q");
  if (q) out.q = q.slice(0, 80);
  const prix = Number(s["prix"]);
  if (Number.isFinite(prix) && prix > 0) out.prix = Math.min(Math.round(prix), 5000);
  const services = str("services");
  if (services) out.services = services;
  const activites = str("activites");
  if (activites) out.activites = activites;
  return out;
}

const split = (v: string | undefined) => (v ? v.split(",").filter(Boolean).slice(0, 12) : []);

function housesQuery(s: Search) {
  const f: HouseFilters = { limit: 60 };
  if (s.region) f.region = s.region;
  if (s.province) f.province = s.province;
  if (s.q) f.q = s.q;
  if (s.prix) f.maxPrice = s.prix;
  if (s.services) f.services = split(s.services);
  if (s.activites) f.activities = split(s.activites);
  return queryOptions({ queryKey: ["houses", "search", f], queryFn: () => listHouses({ data: f }) });
}

export const Route = createFileRoute("/recherche")({
  validateSearch: parseSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(housesQuery(deps)),
  head: () => ({
    meta: [
      { title: "Explorer les maisons rurales du Maroc — Bladi Tour" },
      { name: "description", content: "Carte interactive des 12 régions du Maroc. Filtrez par région, province, douar, prix, services et activités." },
      { property: "og:title", content: "Explorer les maisons rurales du Maroc — Bladi Tour" },
      { property: "og:description", content: "Carte des 12 régions, filtres par prix, services et activités." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SearchPage,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="container-page py-20 text-center text-muted-foreground">{error.message}</p>,
  notFoundComponent: () => <p className="container-page py-20 text-center text-muted-foreground">Page introuvable</p>,
});

const MAX_PRICE = 1000;

function SearchPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const { data: houses } = useSuspenseQuery(housesQuery(search));
  const [view, setView] = useState<"list" | "map">("list");
  const [q, setQ] = useState(search.q ?? "");

  const update = (patch: Record<string, string | number | undefined>) =>
    void navigate({ to: "/recherche", search: parseSearch({ ...search, ...patch }), replace: true });

  const region = regionById(search.region);
  const services = split(search.services);
  const activities = split(search.activites);
  const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]).join(",") || undefined;
  const activeCount = services.length + activities.length + (search.prix ? 1 : 0);

  const points = useMemo<MapPoint[]>(() => {
    const hs: MapPoint[] = houses.map((h) => ({ id: h.id, kind: "house", name: h.name, lat: h.lat, lng: h.lng, label: String(h.price_per_night) }));
    const rs: MapPoint[] = search.region ? [] : REGIONS.map((r) => ({ id: r.id, kind: "region", name: r.name, lat: r.center.lat, lng: r.center.lng }));
    return [...rs, ...hs];
  }, [houses, search.region]);

  const onSelect = (p: MapPoint) => {
    if (p.kind === "region") update({ region: p.id, province: undefined });
    else void navigate({ to: "/maisons/$id", params: { id: p.id } });
  };

  const filters = (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Prix maximum par nuit : {search.prix ? formatDH(search.prix) : "tous"}</p>
        <Slider min={100} max={MAX_PRICE} step={50} value={[search.prix ?? MAX_PRICE]}
          onValueCommit={(v) => update({ prix: (v[0] ?? MAX_PRICE) >= MAX_PRICE ? undefined : v[0] })} aria-label="Prix maximum" />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Services</p>
        <div className="grid grid-cols-2 gap-2">
          {SERVICES.map((s) => (
            <label key={s.id} className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox checked={services.includes(s.id)} onCheckedChange={() => update({ services: toggle(services, s.id) })} /> {s.label}
            </label>
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-foreground">Activités</p>
        <div className="grid grid-cols-2 gap-2">
          {ACTIVITIES.map((a) => (
            <label key={a.id} className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox checked={activities.includes(a.id)} onCheckedChange={() => update({ activites: toggle(activities, a.id) })} /> {a.label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="container-page py-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
        {region ? region.name : "Explorer tout le Maroc"}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{houses.length} maison{houses.length > 1 ? "s" : ""} · {region ? region.tagline : "12 régions"}</p>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_auto]">
        <form onSubmit={(e) => { e.preventDefault(); update({ q: q.trim() || undefined }); }}>
          <Input value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} placeholder="Douar, commune, ville…" aria-label="Rechercher un douar" />
        </form>
        <Select value={search.region ?? "all"} onValueChange={(v) => update({ region: v === "all" ? undefined : v, province: undefined })}>
          <SelectTrigger aria-label="Région"><SelectValue placeholder="Région" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les régions</SelectItem>
            {REGIONS.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={search.province ?? "all"} onValueChange={(v) => update({ province: v === "all" ? undefined : v })} disabled={!region}>
          <SelectTrigger aria-label="Province"><SelectValue placeholder="Province" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes les provinces</SelectItem>
            {(region?.provinces ?? []).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <div className="flex gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="flex-1"><SlidersHorizontal className="h-4 w-4" /> Filtres{activeCount ? ` (${activeCount})` : ""}</Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader><SheetTitle>Prix, services et activités</SheetTitle></SheetHeader>
              <div className="px-4 pb-6">{filters}</div>
            </SheetContent>
          </Sheet>
          {Object.keys(search).length ? (
            <Button variant="ghost" onClick={() => { setQ(""); void navigate({ to: "/recherche", search: {}, replace: true }); }}><X className="h-4 w-4" /> Effacer</Button>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex gap-2 lg:hidden">
        <Button size="sm" variant={view === "list" ? "default" : "outline"} onClick={() => setView("list")}><List className="h-4 w-4" /> Liste</Button>
        <Button size="sm" variant={view === "map" ? "default" : "outline"} onClick={() => setView("map")}><MapIcon className="h-4 w-4" /> Carte</Button>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className={view === "map" ? "hidden lg:block" : ""}>
          {houses.length ? (
            <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2">
              {houses.map((h) => <HouseCard key={h.id} house={h} />)}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border p-10 text-center">
              <p className="font-semibold text-foreground">Aucune maison ne correspond pour l'instant.</p>
              <p className="mt-1 text-sm text-muted-foreground">Élargissez vos filtres ou choisissez une autre région.</p>
            </div>
          )}
        </div>
        <div className={`${view === "list" ? "hidden lg:block" : ""} lg:sticky lg:top-20 lg:self-start`}>
          <MoroccoMap points={points} onSelect={onSelect} className="h-[70vh] lg:h-[calc(100vh-7rem)]"
            {...(region ? { center: region.center, zoom: 7 } : {})} />
        </div>
      </div>
    </div>
  );
}
