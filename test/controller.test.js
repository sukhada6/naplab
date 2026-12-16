import { initial, enqueue } from "../src/state.js";
import { plan } from "../src/controller.js";
import { hour } from "../src/budget.js";
import test from "node:test";
import assert from "node:assert/strict";
const env = { HOUR_MICRO_USD: "1000000", FIXED_MICRO_USD: "100000" };
test("a queued wake costs one reservation even after a retry", () => {
  const s = initial();
  enqueue(s, "create", "fox", null, 0);
  assert.equal(plan(s, 0, env), "create");
  assert.equal(plan(s, 100, env), "create");
  assert.equal(Object.values(s.hours)[0], 1000000);
  s.machine.id = 10;
  assert.equal(plan(s, hour - 120000, env), "drain");
  assert.equal(plan(s, hour, env), "drain");
});
test("an unaffordable first hour leaves the order queued", () => {
  const s = initial();
  enqueue(s, "create", "fox", null, 0);
  assert.equal(plan(s, 0, { ...env, HOUR_MICRO_USD: 2000000 }), "budget");
  assert.equal(s.machine, null);
  assert.equal(s.jobs.length, 1);
});
