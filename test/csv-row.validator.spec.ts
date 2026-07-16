import { CsvRowValidationError, validateCsvRow } from "../src/modules/imports/csv-row.validator";

const valid = {
  event_time: "2026-07-15T10:00:00-05:00", event_type: " view ", product_id: "10", category_id: "20",
  category_code: " electronics.phone ", brand: " ACME ", price: "19.90", user_id: "123", user_session: " session-1 ",
};

describe("validateCsvRow", () => {
  it("normaliza la fila y genera un hash determinista", () => {
    const first = validateCsvRow(valid, new Date("2026-07-16T00:00:00Z"));
    const second = validateCsvRow({ ...valid }, new Date("2026-07-16T00:00:00Z"));
    expect(first.rowHash).toBe(second.rowHash);
    expect(first.categoryCode).toBe("electronics.phone");
    expect(first.eventTime.toISOString()).toBe("2026-07-15T15:00:00.000Z");
  });

  it.each([
    [{ ...valid, user_id: "0" }, "USER_ID_OUT_OF_RANGE"],
    [{ ...valid, event_type: "refund" }, "EVENT_TYPE_INVALID"],
    [{ ...valid, price: "-1" }, "PRICE_INVALID"],
    [{ ...valid, event_time: "2027-01-01" }, "EVENT_TIME_FUTURE"],
  ])("rechaza una fila invalida", (row, code) => {
    try { validateCsvRow(row, new Date("2026-07-16T00:00:00Z")); throw new Error("No rechazo la fila"); }
    catch (error) { expect(error).toBeInstanceOf(CsvRowValidationError); expect((error as CsvRowValidationError).code).toBe(code); }
  });
});
