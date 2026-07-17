import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThanOrEqual, Repository } from "typeorm";
import { Customer, EcommerceEvent, EventType, FeatureSnapshot } from "../../database/entities";
import { PredictionFeatures } from "../fastapi-client/fastapi-client.types";

const DAY_MS = 86_400_000;
const SESSION_FALLBACK_WINDOW_MS = 1_800_000;

function floorToHalfHour(date: Date): Date {
  return new Date(Math.floor(date.getTime() / SESSION_FALLBACK_WINDOW_MS) * SESSION_FALLBACK_WINDOW_MS);
}

function sessionKey(event: EcommerceEvent): string {
  if (event.userSession) return `${event.externalUserId}_${event.userSession}`;
  return `${event.externalUserId}_SIN_SESION_${floorToHalfHour(event.eventTime).toISOString()}`;
}

function distinctSessionCount(events: EcommerceEvent[]): number {
  return new Set(events.map(sessionKey)).size;
}

export function calculateFeatureValues(events: EcommerceEvent[], cutoff: Date, noPurchaseRecencyValue: number, noCartRecencyValue: number): PredictionFeatures {
  const eligible = events.filter((event) => event.eventTime.getTime() <= cutoff.getTime());
  if (!eligible.length) throw new BadRequestException({ code: "NO_EVENTS_BEFORE_CUTOFF", message: "El cliente no tiene eventos anteriores o iguales a la fecha de corte." });
  const sorted = [...eligible].sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
  const purchases = sorted.filter((event) => event.eventType === EventType.PURCHASE);
  const carts = sorted.filter((event) => event.eventType === EventType.CART);
  const lowerBound = cutoff.getTime() - 30 * DAY_MS;
  const recent = sorted.filter((event) => event.eventTime.getTime() > lowerBound && event.eventTime.getTime() <= cutoff.getTime());
  const days = (date: Date) => Math.max(0, Math.floor((cutoff.getTime() - date.getTime()) / DAY_MS));
  const lastCart = carts.length ? carts[carts.length - 1] : null;

  const cartSessions = new Map<string, Date>();
  for (const cart of carts) {
    const key = sessionKey(cart);
    const existing = cartSessions.get(key);
    if (!existing || cart.eventTime.getTime() < existing.getTime()) cartSessions.set(key, cart.eventTime);
  }

  const purchaseSessions = new Map<string, Date>();
  for (const purchase of purchases) {
    const key = sessionKey(purchase);
    const existing = purchaseSessions.get(key);
    if (!existing || purchase.eventTime.getTime() < existing.getTime()) purchaseSessions.set(key, purchase.eventTime);
  }

  let convertedSessions = 0;
  for (const [key, cartTime] of cartSessions.entries()) {
    const purchaseTime = purchaseSessions.get(key);
    if (purchaseTime && purchaseTime.getTime() >= cartTime.getTime()) convertedSessions += 1;
  }

  const historicalConversionRate = cartSessions.size === 0 ? 0 : convertedSessions / cartSessions.size;

  return {
    dias_ultima_actividad: days(sorted[sorted.length - 1].eventTime),
    dias_ultima_compra: purchases.length ? days(purchases[purchases.length - 1].eventTime) : noPurchaseRecencyValue,
    nunca_compro: purchases.length === 0,
    visualizaciones_30d: recent.filter((event) => event.eventType === EventType.VIEW).length,
    carritos_30d: recent.filter((event) => event.eventType === EventType.CART).length,
    compras_anteriores: distinctSessionCount(purchases),
    sesiones_30d: distinctSessionCount(recent),
    dias_ultimo_carrito: lastCart ? days(lastCart.eventTime) : noCartRecencyValue,
    tasa_conversion_historica: Math.min(1, Math.max(0, historicalConversionRate)),
  };
}

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(Customer) private readonly customers: Repository<Customer>,
    @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>,
    @InjectRepository(FeatureSnapshot) private readonly snapshots: Repository<FeatureSnapshot>,
  ) {}

  async calculate(externalUserId: string, cutoff: Date, noPurchaseRecencyValue: number, noCartRecencyValue: number): Promise<{ snapshot: FeatureSnapshot; features: PredictionFeatures }> {
    if (cutoff.getTime() > Date.now()) throw new BadRequestException({ code: "CUTOFF_IN_FUTURE", message: "La fecha de corte no puede estar en el futuro." });
    if (!Number.isInteger(noPurchaseRecencyValue) || noPurchaseRecencyValue < 0) throw new BadRequestException({ code: "INVALID_MODEL_METADATA", message: "no_purchase_recency_value no es valido." });
    if (!Number.isInteger(noCartRecencyValue) || noCartRecencyValue < 0) throw new BadRequestException({ code: "INVALID_MODEL_METADATA", message: "no_cart_recency_value no es valido." });
    const customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) throw new NotFoundException({ code: "CUSTOMER_NOT_FOUND", message: "El cliente no existe." });
    const events = await this.events.find({ where: { customerId: customer.id, eventTime: LessThanOrEqual(cutoff) }, order: { eventTime: "ASC" } });
    const features = calculateFeatureValues(events, cutoff, noPurchaseRecencyValue, noCartRecencyValue);
    const existing = await this.snapshots.findOne({ where: { customerId: customer.id, cutoffDate: cutoff } });
    const snapshot = this.snapshots.create({
      ...existing,
      customerId: customer.id,
      cutoffDate: cutoff,
      daysSinceLastActivity: features.dias_ultima_actividad,
      daysSinceLastPurchase: features.dias_ultima_compra,
      neverPurchased: features.nunca_compro,
      viewsLast30Days: features.visualizaciones_30d,
      cartsLast30Days: features.carritos_30d,
      previousPurchases: features.compras_anteriores,
      sessionsLast30Days: features.sesiones_30d,
      daysSinceLastCart: features.dias_ultimo_carrito,
      historicalConversionRate: String(features.tasa_conversion_historica),
    });
    return { snapshot: await this.snapshots.save(snapshot), features };
  }

  async history(externalUserId: string): Promise<FeatureSnapshot[]> {
    const customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) throw new NotFoundException({ code: "CUSTOMER_NOT_FOUND", message: "El cliente no existe." });
    return this.snapshots.find({ where: { customerId: customer.id }, order: { cutoffDate: "DESC" }, take: 50 });
  }
}
