import test from "node:test";
import assert from "node:assert/strict";
import { initial, enqueue, claim, finish } from "../src/state.js";
import { reserve, shouldSleep } from "../src/budget.js";
test("pending rooms count toward capacity", () => {
  const s = initial();
  for (const n of ["a", "b", "c"]) enqueue(s, "create", n, null, 1);
  assert.throws(() => enqueue(s, "create", "d", null, 2), /limit/);
  assert.equal(claim(s, 2).length, 3);
  assert.equal(shouldSleep(s, 900000), false);
});
test("names never become options or inherited keys", () => {
  for (const n of ["-d", "constructor", "../../tmp", "x;ls", "A"])
    assert.throws(() => enqueue(initial(), "create", n, null, 1));
});
test("a previous delivery cannot complete a retried job", () => {
  const s = initial();
  enqueue(s, "create", "alpha", null, 0);
  const { id, token } = claim(s, 0)[0];
  assert.deepEqual(claim(s, 1), []);
  const retry = claim(s, 900001)[0];
  assert.throws(() => finish(s, id, token, true, 1));
  finish(s, id, retry.token, true, 900002);
  assert.equal(s.rooms.alpha.status, "ready");
});
test("cost reservations reset at midnight UTC", () => {
  const s = initial();
  assert.ok(reserve(s, 0, 1500000, 500000));
  assert.equal(reserve(s, 1, 1, 500000), false);
  assert.ok(reserve(s, 86400000, 1, 500000));
  assert.throws(() => reserve(s, 0, NaN, 0));
});
test("two forks cannot stop the same source at once", () => {
  const s = initial();
  enqueue(s, "create", "a", null, 0);
  const first = claim(s, 0)[0];
  finish(s, first.id, first.token, true, 1);
  enqueue(s, "fork", "b", "a", 2);
  enqueue(s, "fork", "c", "a", 3);
  const batch = claim(s, 4);
  assert.equal(batch.length, 1);
  assert.equal(claim(s, 5).length, 0);
  finish(s, batch[0].id, batch[0].token, true, 6);
  assert.equal(claim(s, 7)[0].name, "c");
});
