import { createHash } from "node:crypto";
import { EventType } from "../../database/entities";

export const EXPECTED_COLUMNS = [
  "event_time", "event_type", "product_id", "category_id", "category_code", "brand", "price", "user_id", "user_session",
] as const;

export interface NormalizedEventRow {
  eventTime: Date;
  eventType: EventType;
  productId: string | null;
  categoryId: string | null;
  categoryCode: string | null;
  brand: string | null;
  price: string | null;
  externalUserId: string;
  userSession: string | null;
  rowHash: string;
}

export class CsvRowValidationError extends Error {
  constructor(public readonly code: string, message: string) { super(message); }
}

const MAX_BIGINT = BigInt("9223372036854775807");

function normalizedText(value: unknown): string | null {
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  return text.length ? text : null;
}

function positiveBigint(value: unknown, field: string, required: boolean): string | null {
  const text = normalizedText(value);
  if (!text) {
    if (required) throw new CsvRowValidationError(`${field.toUpperCase()}_REQUIRED`, `${field} es obligatorio.`);
    return null;
  }
  if (!/^\d+$/.test(text)) throw new CsvRowValidationError(`${field.toUpperCase()}_INVALID`, `${field} debe ser un entero positivo.`);
  const parsed = BigInt(text);
  if (parsed <= 0n || parsed > MAX_BIGINT) throw new CsvRowValidationError(`${field.toUpperCase()}_OUT_OF_RANGE`, `${field} esta fuera del rango bigint permitido.`);
  return parsed.toString();
}

export function validateCsvRow(raw: Record<string, unknown>, now = new Date()): NormalizedEventRow {
  const externalUserId = positiveBigint(raw.user_id, "user_id", true)!;
  const eventTimeText = normalizedText(raw.event_time);
  if (!eventTimeText) throw new CsvRowValidationError("EVENT_TIME_REQUIRED", "event_time es obligatorio.");
  const eventTime = new Date(eventTimeText);
  if (Number.isNaN(eventTime.getTime())) throw new CsvRowValidationError("EVENT_TIME_INVALID", "event_time no representa una fecha valida.");
  if (eventTime.getTime() > now.getTime()) throw new CsvRowValidationError("EVENT_TIME_FUTURE", "event_time no puede estar en el futuro.");

  const eventTypeText = normalizedText(raw.event_type)?.toLowerCase();
  if (!eventTypeText) throw new CsvRowValidationError("EVENT_TYPE_REQUIRED", "event_type es obligatorio.");
  if (!Object.values(EventType).includes(eventTypeText as EventType)) throw new CsvRowValidationError("EVENT_TYPE_INVALID", "event_type solo puede ser view, cart o purchase.");

  const priceText = normalizedText(raw.price);
  if (priceText && (!/^\d+(\.\d+)?$/.test(priceText) || Number(priceText) < 0)) {
    throw new CsvRowValidationError("PRICE_INVALID", "price debe ser numerico y mayor o igual que cero.");
  }

  const normalized = {
    eventTime,
    eventType: eventTypeText as EventType,
    productId: positiveBigint(raw.product_id, "product_id", false),
    categoryId: positiveBigint(raw.category_id, "category_id", false),
    categoryCode: normalizedText(raw.category_code),
    brand: normalizedText(raw.brand),
    price: priceText,
    externalUserId,
    userSession: normalizedText(raw.user_session),
  };
  const canonical = [normalized.eventTime.toISOString(), normalized.eventType, normalized.productId, normalized.categoryId,
    normalized.categoryCode, normalized.brand, normalized.price, normalized.externalUserId, normalized.userSession];
  return { ...normalized, rowHash: createHash("sha256").update(JSON.stringify(canonical)).digest("hex") };
}
