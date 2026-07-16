import { BadRequestException } from "@nestjs/common";
import { EcommerceEvent, EventType } from "../src/database/entities";
import { calculateFeatureValues } from "../src/modules/features/features.service";

function event(daysBefore: number, type: EventType, session: string | null, cutoff: Date): EcommerceEvent {
  return Object.assign(new EcommerceEvent(), { eventTime: new Date(cutoff.getTime() - daysBefore * 86_400_000), eventType: type, userSession: session });
}

describe("calculateFeatureValues", () => {
  const cutoff = new Date("2026-07-16T00:00:00.000Z");

  it("calcula las siete variables respetando ventanas y sesiones", () => {
    const result = calculateFeatureValues([
      event(2, EventType.VIEW, "s1", cutoff),
      event(3, EventType.CART, "s1", cutoff),
      event(15, EventType.PURCHASE, "purchase-1", cutoff),
      event(40, EventType.PURCHASE, null, cutoff),
      event(31, EventType.VIEW, "old", cutoff),
    ], cutoff, 67);
    expect(result).toEqual({
      days_since_last_activity: 2,
      days_since_last_purchase: 15,
      never_purchased: false,
      views_last_30_days: 1,
      carts_last_30_days: 1,
      previous_purchases: 1,
      sessions_last_30_days: 2,
    });
  });

  it("usa la recencia del metadata cuando nunca hubo compras", () => {
    const result = calculateFeatureValues([event(1, EventType.VIEW, null, cutoff)], cutoff, 67);
    expect(result.days_since_last_purchase).toBe(67);
    expect(result.never_purchased).toBe(true);
  });

  it("rechaza una fecha sin eventos elegibles", () => {
    expect(() => calculateFeatureValues([event(-1, EventType.VIEW, "future", cutoff)], cutoff, 67)).toThrow(BadRequestException);
  });
});
