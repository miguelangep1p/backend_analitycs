import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { LessThanOrEqual, Repository } from "typeorm";
import { Customer, EcommerceEvent, EventType, FeatureSnapshot } from "../../database/entities";
import { PredictionFeatures } from "../fastapi-client/fastapi-client.types";

const DAY_MS = 86_400_000;

export function calculateFeatureValues(events: EcommerceEvent[], cutoff: Date, noPurchaseRecencyValue: number): PredictionFeatures {
  const eligible = events.filter((event) => event.eventTime.getTime() <= cutoff.getTime());
  if (!eligible.length) throw new BadRequestException({ code: "NO_EVENTS_BEFORE_CUTOFF", message: "El cliente no tiene eventos anteriores o iguales a la fecha de corte." });
  const sorted = [...eligible].sort((a, b) => a.eventTime.getTime() - b.eventTime.getTime());
  const purchases = sorted.filter((event) => event.eventType === EventType.PURCHASE);
  const lowerBound = cutoff.getTime() - 30 * DAY_MS;
  const recent = sorted.filter((event) => event.eventTime.getTime() > lowerBound && event.eventTime.getTime() <= cutoff.getTime());
  const days = (date: Date) => Math.max(0, Math.floor((cutoff.getTime() - date.getTime()) / DAY_MS));

  return {
    days_since_last_activity: days(sorted[sorted.length - 1].eventTime),
    days_since_last_purchase: purchases.length ? days(purchases[purchases.length - 1].eventTime) : noPurchaseRecencyValue,
    never_purchased: purchases.length === 0,
    views_last_30_days: recent.filter((event) => event.eventType === EventType.VIEW).length,
    carts_last_30_days: recent.filter((event) => event.eventType === EventType.CART).length,
    previous_purchases: new Set(purchases.map((event) => event.userSession).filter((session): session is string => Boolean(session))).size,
    sessions_last_30_days: new Set(recent.map((event) => event.userSession).filter((session): session is string => Boolean(session))).size,
  };
}

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(Customer) private readonly customers: Repository<Customer>,
    @InjectRepository(EcommerceEvent) private readonly events: Repository<EcommerceEvent>,
    @InjectRepository(FeatureSnapshot) private readonly snapshots: Repository<FeatureSnapshot>,
  ) {}

  async calculate(externalUserId: string, cutoff: Date, noPurchaseRecencyValue: number): Promise<{ snapshot: FeatureSnapshot; features: PredictionFeatures }> {
    if (cutoff.getTime() > Date.now()) throw new BadRequestException({ code: "CUTOFF_IN_FUTURE", message: "La fecha de corte no puede estar en el futuro." });
    if (!Number.isInteger(noPurchaseRecencyValue) || noPurchaseRecencyValue < 0) throw new BadRequestException({ code: "INVALID_MODEL_METADATA", message: "no_purchase_recency_value no es valido." });
    const customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) throw new NotFoundException({ code: "CUSTOMER_NOT_FOUND", message: "El cliente no existe." });
    const events = await this.events.find({ where: { customerId: customer.id, eventTime: LessThanOrEqual(cutoff) }, order: { eventTime: "ASC" } });
    const features = calculateFeatureValues(events, cutoff, noPurchaseRecencyValue);
    const existing = await this.snapshots.findOne({ where: { customerId: customer.id, cutoffDate: cutoff } });
    const snapshot = this.snapshots.create({
      ...existing,
      customerId: customer.id,
      cutoffDate: cutoff,
      daysSinceLastActivity: features.days_since_last_activity,
      daysSinceLastPurchase: features.days_since_last_purchase,
      neverPurchased: features.never_purchased,
      viewsLast30Days: features.views_last_30_days,
      cartsLast30Days: features.carts_last_30_days,
      previousPurchases: features.previous_purchases,
      sessionsLast30Days: features.sessions_last_30_days,
    });
    return { snapshot: await this.snapshots.save(snapshot), features };
  }

  async history(externalUserId: string): Promise<FeatureSnapshot[]> {
    const customer = await this.customers.findOne({ where: { externalUserId } });
    if (!customer) throw new NotFoundException({ code: "CUSTOMER_NOT_FOUND", message: "El cliente no existe." });
    return this.snapshots.find({ where: { customerId: customer.id }, order: { cutoffDate: "DESC" }, take: 50 });
  }
}
