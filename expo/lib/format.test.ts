import { expect, test } from "bun:test";

import { money, parseAmount, rangeDates, warranty } from "./format";

test("money is shown in Ghana cedis with two decimals", () => {
  expect(money(2000)).toBe("GH₵2,000.00");
  expect(money(1234567.5)).toBe("GH₵1,234,567.50");
  expect(money(-45)).toBe("-GH₵45.00");
  expect(money(null)).toBe("GH₵0.00");
});

test("typed amounts are read the way people type them", () => {
  expect(parseAmount("1,250.50")).toBe(1250.5);
  expect(parseAmount(" GH₵ 2000 ")).toBe(2000);
  expect(parseAmount("")).toBe(0);
});

test("warranty periods read in months or years", () => {
  expect(warranty(0)).toBe("No warranty");
  expect(warranty(365)).toBe("1 year warranty");
  expect(warranty(90)).toBe("3 months warranty");
});

test("a report range starts on the first day of the month or year", () => {
  expect(rangeDates("month").from.endsWith("-01")).toBe(true);
  expect(rangeDates("year").from.endsWith("-01-01")).toBe(true);
});
