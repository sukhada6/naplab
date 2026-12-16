import { sandbox } from "../src/sandbox.js";
import test from "node:test";
import assert from "node:assert/strict";
test("unpublished work survives a fork and a nap", () => {
  const play = sandbox();
  play({ action: "create", name: "a" });
  play({ action: "run", name: "a", input: "make it sparkle" });
  play({ action: "fork", name: "b", input: "a" });
  assert.equal(play({ action: "delete", name: "b" }).rooms.b.ok, false);
  const view = play({ action: "tick", input: 10 });
  assert.equal(view.phase, "asleep");
  assert.deepEqual(view.dirty, ["a", "b"]);
  assert.equal(play({ action: "create", name: "c" }).reserved, 0.03);
});
