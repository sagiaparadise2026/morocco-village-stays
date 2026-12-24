import { Link } from "@tanstack/react-router";
import { MapPin, Star } from "lucide-react";
import type { House } from "@/lib/house-model";
import { regionById } from "@/lib/morocco";
import { formatDH } from "@/lib/pricing";

export function HouseCard({ house }: { house: House }) {
  return (
    <Link
      to="/maisons/$id"
      params={{ id: house.id }}
      className="group block overflow-hidden rounded-2xl bg-card transition-transform hover:-translate-y-0.5"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-muted">
        {house.photos[0] ? (
          <img src={house.photos[0]} alt={house.name} loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : null}
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-card">
          {regionById(house.region_id)?.name ?? house.province}
        </span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-2 px-1 pt-3">
        <h3 className="truncate font-semibold text-foreground">{house.name}</h3>
        {house.reviews_count > 0 ? (
          <span className="flex shrink-0 items-center gap-1 text-sm text-foreground">
            <Star className="h-3.5 w-3.5 fill-sun text-sun" /> {house.rating}
          </span>
        ) : <span />}
        <p className="col-span-2 flex items-center gap-1 truncate text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{[house.douar, house.province].filter(Boolean).join(", ")}</span>
        </p>
        <p className="col-span-2 mt-1 text-sm text-foreground">
          <span className="font-bold">{formatDH(house.price_per_night)}</span>
          <span className="text-muted-foreground"> / nuit</span>
        </p>
      </div>
    </Link>
  );
}
