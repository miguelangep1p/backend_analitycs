import { BadRequestException } from "@nestjs/common";
import { EcommerceEvent, EventType } from "../src/database/entities";
import { calculateFeatureValues } from "../src/modules/features/features.service";

function event(daysBefore: number, type: EventType, session: string | null, cutoff: Date): EcommerceEvent {
  return Object.assign(new EcommerceEvent(), { externalUserId: "123", eventTime: new Date(cutoff.getTime() - daysBefore * 86_400_000), eventType: type, userSession: session });
}

describe("calculateFeatureValues", () => {
  const cutoff = new Date("2026-07-16T00:00:00.000Z");

  it("calcula las nueve variables respetando ventanas y sesiones", () => {
    const result = calculateFeatureValues([
      event(2, EventType.VIEW, "s1", cutoff),
      event(3, EventType.CART, "s1", cutoff),
      event(15, EventType.PURCHASE, "purchase-1", cutoff),
      event(40, EventType.PURCHASE, null, cutoff),
      event(31, EventType.VIEW, "old", cutoff),
    ], cutoff, 67, 68);
    expect(result).toEqual({
      dias_ultima_actividad: 2,
      dias_ultima_compra: 15,
      nunca_compro: false,
      visualizaciones_30d: 1,
      carritos_30d: 1,
      compras_anteriores: 2,
      sesiones_30d: 2,
      dias_ultimo_carrito: 3,
      tasa_conversion_historica: 0,
    });
  });

  it("usa la recencia del metadata cuando nunca hubo compras", () => {
    const result = calculateFeatureValues([event(1, EventType.VIEW, null, cutoff)], cutoff, 67, 68);
    expect(result.dias_ultima_compra).toBe(67);
    expect(result.dias_ultimo_carrito).toBe(68);
    expect(result.nunca_compro).toBe(true);
    expect(result.tasa_conversion_historica).toBe(0);
  });

  it("rechaza una fecha sin eventos elegibles", () => {
    expect(() => calculateFeatureValues([event(-1, EventType.VIEW, "future", cutoff)], cutoff, 67, 68)).toThrow(BadRequestException);
  });

  it("marca como convertidas las sesiones con carrito seguido de compra", () => {
    const result = calculateFeatureValues([
      event(4, EventType.CART, "s1", cutoff),
      event(3, EventType.PURCHASE, "s1", cutoff),
      event(2, EventType.CART, "s2", cutoff),
    ], cutoff, 67, 68);
    expect(result.tasa_conversion_historica).toBe(0.5);
  });
});
