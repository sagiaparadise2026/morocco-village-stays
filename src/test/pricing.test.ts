import { describe, expect, it } from "vitest";
import { PLANS, computeBooking, nightsBetween } from "@/lib/pricing";

describe("tarifs Bladi Tour", () => {
  it("prend 10 % de commission sur chaque réservation", () => {
    const r = computeBooking({ pricePerNight: 400, nights: 3, guests: 2, activityPrices: [150] });
    expect(r.total).toBe(1500);
    expect(r.commission).toBe(150);
    expect(r.ownerPayout).toBe(1350);
  });

  it("propose Basic 99, Pro 199 et VIP 399 DH par mois", () => {
    expect(PLANS.map((p) => [p.name, p.price])).toEqual([["Basic", 99], ["Pro", 199], ["VIP", 399]]);
  });

  it("compte les nuits entre deux dates", () => {
    expect(nightsBetween("2027-03-01", "2027-03-04")).toBe(3);
  });
});
