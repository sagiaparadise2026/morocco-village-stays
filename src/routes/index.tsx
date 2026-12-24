import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Quote, Search, Star } from "lucide-react";
import { HouseCard } from "@/components/HouseCard";
import { listHouses } from "@/lib/houses.functions";
import { ACTIVITIES, REGIONS } from "@/lib/morocco";
import { PLANS } from "@/lib/pricing";

const popularHouses = queryOptions({ queryKey: ["houses", "popular"], queryFn: () => listHouses({ data: { limit: 8 } }) });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Bladi Tour — بلادي تور | Découvrez le vrai Maroc, village par village" },
      { name: "description", content: "Réservez une maison d'hôtes rurale dans les 12 régions du Maroc : montagne, désert, oasis et océan. Activités locales et infos sécurité pour chaque douar." },
      { property: "og:title", content: "Bladi Tour — Découvrez le vrai Maroc, village par village" },
      { property: "og:description", content: "Maisons rurales, activités et hôtes dans les 12 régions du Maroc." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(popularHouses),
  component: Index,
  errorComponent: ({ error }: ErrorComponentProps) => <p className="container-page py-20 text-center text-muted-foreground">{error.message}</p>,
  notFoundComponent: () => <p className="container-page py-20 text-center text-muted-foreground">Page introuvable</p>,
});

const TESTIMONIALS = [
  { name: "Claire, Lyon", text: "Trois nuits à Imlil chez Brahim : le tajine du soir, la vue sur le Toubkal… on a eu l'impression d'être en famille.", house: "Dar Imlil" },
  { name: "James, Manchester", text: "The safety section for the village made us feel confident travelling with kids. The camel trek was unforgettable.", house: "Kasbah Merzouga" },
  { name: "Lucía, Sevilla", text: "Reservar fue muy fácil y el asistente nos recomendó la casa perfecta en Aït Bouguemez.", house: "Dar Aït Bouguemez" },
];

function Index() {
  const { data: houses } = useSuspenseQuery(popularHouses);
  const navigate = useNavigate();
  const [q, setQ] = useState("");

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    void navigate({ to: "/recherche", search: term ? { q: term } : {} });
  }

  return (
    <>
      <section className="relative isolate">
        <img src="/images/hero.jpg" alt="Village amazigh du Haut Atlas au coucher du soleil" fetchPriority="high"
          className="absolute inset-0 -z-10 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10" style={{ background: "var(--gradient-hero)" }} />
        <div className="container-page flex min-h-[78vh] flex-col justify-end pb-12 pt-28 sm:min-h-[620px] sm:justify-center sm:pb-20">
          <p className="mb-3 inline-flex w-fit items-center gap-2 rounded-full bg-sun px-3 py-1 text-xs font-bold uppercase tracking-wide text-sun-foreground">
            12 régions · tourisme rural
          </p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-primary-foreground sm:text-6xl">
            Découvrez le vrai Maroc, <span className="text-sun">village par village</span>
          </h1>
          <p className="mt-4 max-w-xl text-base text-primary-foreground/90 sm:text-lg">
            Dormez chez l'habitant dans un douar de montagne, une oasis ou au bord des dunes.
          </p>
          <form onSubmit={onSearch} className="mt-8 flex w-full max-w-2xl items-center gap-2 rounded-full bg-card p-2 shadow-float">
            <Search className="ml-3 h-5 w-5 shrink-0 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={80} aria-label="Où voulez-vous aller au Maroc ?"
              placeholder="Où voulez-vous aller au Maroc ?"
              className="min-w-0 flex-1 bg-transparent py-2 text-base text-foreground outline-hidden placeholder:text-muted-foreground" />
            <button type="submit" className="shrink-0 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
              Rechercher
            </button>
          </form>
        </div>
      </section>

      <section id="regions" className="container-page scroll-mt-20 pt-14">
        <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Les 12 régions du Maroc</h2>
            <p className="mt-1 text-muted-foreground">Du Rif au Sahara, choisissez votre terroir.</p>
          </div>
          <Link to="/recherche" className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">Carte <ArrowRight className="h-4 w-4" /></Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {REGIONS.map((r, i) => (
            <Link key={r.id} to="/recherche" search={{ region: r.id }}
              className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-muted sm:aspect-[4/3]">
              <img src={r.image} alt={r.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
              <span className="absolute left-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-sun text-xs font-bold text-sun-foreground">{i + 1}</span>
              <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                <h3 className="text-sm font-bold leading-tight text-primary-foreground sm:text-lg">{r.name}</h3>
                <p className="mt-0.5 hidden text-xs text-primary-foreground/85 sm:block">{r.tagline}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="container-page pt-16">
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Maisons les plus populaires</h2>
        <p className="mt-1 text-muted-foreground">Les coups de cœur des voyageurs.</p>
        <div className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {houses.map((h) => <HouseCard key={h.id} house={h} />)}
        </div>
        <div className="mt-8 text-center">
          <Link to="/recherche" className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground shadow-card hover:bg-secondary">
            Voir toutes les maisons <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mt-16 bg-secondary py-14">
        <div className="container-page">
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Activités populaires</h2>
          <p className="mt-1 text-muted-foreground">Vivez le village avec ceux qui y habitent.</p>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {ACTIVITIES.map((a) => (
              <Link key={a.id} to="/recherche" search={{ activites: a.id }}
                className="flex flex-col items-center gap-2 rounded-2xl bg-card p-4 text-center shadow-card transition-transform hover:-translate-y-0.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground"><a.icon className="h-5 w-5" /></span>
                <span className="text-sm font-semibold text-foreground">{a.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page pt-16">
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Ils ont voyagé avec Bladi Tour</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="rounded-2xl border border-border bg-card p-6 shadow-card">
              <Quote className="h-6 w-6 text-sun" />
              <blockquote className="mt-3 text-foreground">{t.text}</blockquote>
              <figcaption className="mt-4 flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-foreground">{t.name}</span>
                <span className="flex items-center gap-0.5 text-sun">{[0, 1, 2, 3, 4].map((i) => <Star key={i} className="h-3.5 w-3.5 fill-sun" />)}</span>
              </figcaption>
              <p className="mt-1 text-xs text-muted-foreground">{t.house}</p>
            </figure>
          ))}
        </div>
      </section>

      <section className="container-page pt-16">
        <div className="overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground sm:p-10">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Vous avez une maison au village ?</h2>
          <p className="mt-2 max-w-xl text-primary-foreground/90">Publiez-la sur Bladi Tour et accueillez des voyageurs du monde entier.</p>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {PLANS.map((p) => (
              <div key={p.id} className="rounded-2xl bg-card p-5 text-card-foreground">
                <p className="text-sm font-semibold text-muted-foreground">{p.name}</p>
                <p className="mt-1 text-2xl font-extrabold text-foreground">{p.price} DH<span className="text-sm font-medium text-muted-foreground"> / mois</span></p>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {p.features.map((f) => <li key={f} className="flex items-center gap-2"><Check className="h-4 w-4 shrink-0 text-primary" /> {f}</li>)}
                </ul>
              </div>
            ))}
          </div>
          <Link to="/proprietaire" className="mt-6 inline-flex items-center gap-2 rounded-full bg-sun px-6 py-3 text-sm font-bold text-sun-foreground hover:opacity-90">
            Proposer ma maison <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
