/// <reference types="google.maps" />
import { useEffect, useRef, useState } from "react";
import { MapPinned } from "lucide-react";

declare global {
  interface Window {
    __bladiMapsReady?: () => void;
  }
}

export type MapPoint = { id: string; kind: "house" | "region"; name: string; lat: number; lng: number; label?: string };

let loader: Promise<void> | null = null;

function loadMaps(key: string, channel: string | undefined): Promise<void> {
  if (loader) return loader;
  loader = new Promise<void>((resolve, reject) => {
    window.__bladiMapsReady = () => resolve();
    const s = document.createElement("script");
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=__bladiMapsReady&language=fr&region=MA${channel ? `&channel=${encodeURIComponent(channel)}` : ""}`;
    s.async = true;
    s.onerror = () => {
      loader = null;
      reject(new Error("Google Maps n'a pas pu se charger"));
    };
    document.head.appendChild(s);
  });
  return loader;
}

type Props = {
  points: MapPoint[];
  center?: { lat: number; lng: number };
  zoom?: number;
  onSelect?: (p: MapPoint) => void;
  className?: string;
};

const MOROCCO = { lat: 29.6, lng: -8.8 };

export function MoroccoMap({ points, center, zoom, onSelect, className = "h-[420px]" }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<google.maps.Map | null>(null);
  const markers = useRef<google.maps.Marker[]>([]);
  const select = useRef(onSelect);
  select.current = onSelect;
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");

  const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"] as string | undefined;
  const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"] as string | undefined;

  useEffect(() => {
    if (!key) {
      setState("missing");
      return;
    }
    let cancelled = false;
    loadMaps(key, channel).then(
      () => {
        if (cancelled || !el.current) return;
        map.current = new google.maps.Map(el.current, {
          center: MOROCCO, zoom: 5, clickableIcons: false, mapTypeControl: false, streetViewControl: false, fullscreenControl: false,
        });
        setState("ready");
      },
      () => setState("error"),
    );
    return () => {
      cancelled = true;
    };
  }, [key, channel]);

  useEffect(() => {
    const m = map.current;
    if (state !== "ready" || !m) return;
    for (const mk of markers.current) mk.setMap(null);
    markers.current = points.map((p) => {
      const mk = new google.maps.Marker({
        map: m,
        position: { lat: p.lat, lng: p.lng },
        title: p.name,
        ...(p.kind === "region"
          ? { icon: { path: google.maps.SymbolPath.CIRCLE, scale: 9, fillColor: "#1F7A4D", fillOpacity: 0.9, strokeColor: "#ffffff", strokeWeight: 2 } }
          : p.label ? { label: { text: p.label, color: "#ffffff", fontSize: "11px", fontWeight: "700" } } : {}),
      });
      mk.addListener("click", () => select.current?.(p));
      return mk;
    });
  }, [points, state]);

  useEffect(() => {
    const m = map.current;
    if (state !== "ready" || !m) return;
    m.setCenter(center ?? MOROCCO);
    m.setZoom(zoom ?? 5);
  }, [center?.lat, center?.lng, zoom, state]);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-border bg-secondary ${className}`}>
      <div ref={el} className="h-full w-full" />
      {state !== "ready" ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <MapPinned className="h-8 w-8 text-primary" />
          <p className="text-sm font-medium text-foreground">
            {state === "loading" ? "Chargement de la carte du Maroc…" : state === "missing" ? "La carte interactive n'est pas encore activée." : "La carte n'a pas pu se charger."}
          </p>
          {state !== "loading" ? <p className="text-xs text-muted-foreground">Utilisez les filtres par région et province en attendant.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
