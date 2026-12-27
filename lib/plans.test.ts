import assert from "node:assert/strict";
import { test } from "node:test";
import { planOf, today } from "./plans";

test("unknown plans fall back to free, and days turn over at midnight UTC", () => {
  assert.equal(planOf("pro"), "pro");
  for (const bad of ["gold", "toString", "", null, undefined]) assert.equal(planOf(bad), "free");
  assert.equal(today(new Date("2026-12-31T23:59:59Z")), "2026-12-31");
  assert.equal(today(new Date("2027-01-01T00:00:00Z")), "2027-01-01");
});
