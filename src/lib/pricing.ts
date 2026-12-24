/** Commission Bladi Tour sur chaque réservation. */
export const COMMISSION_RATE = 0.1;

export const PLANS = [
  { id: "basic", name: "Basic", price: 99, features: ["1 maison publiée", "Réservations en ligne", "Discussion traduite"] },
  { id: "pro", name: "Pro", price: 199, features: ["Jusqu'à 5 maisons", "Mise en avant régionale", "Statistiques"] },
  { id: "vip", name: "VIP", price: 399, features: ["Maisons illimitées", "Mise en avant à l'accueil", "Assistance prioritaire"] },
] as const;

export type PlanId = (typeof PLANS)[number]["id"];

export function nightsBetween(checkIn: string, checkOut: string): number {
  const a = Date.parse(checkIn);
  const b = Date.parse(checkOut);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

/** Même calcul que la base : nuits × prix + activités × voyageurs ; commission de 10 %. */
export function computeBooking(input: { pricePerNight: number; nights: number; guests: number; activityPrices: number[] }) {
  const activities = input.activityPrices.reduce((s, p) => s + p, 0) * input.guests;
  const total = input.nights * input.pricePerNight + activities;
  const commission = Math.round(total * COMMISSION_RATE);
  return { total, commission, ownerPayout: total - commission };
}

export function formatDH(n: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(n)} DH`;
}
