import { validate } from "../src/config.js";
import test from "node:test";
import assert from "node:assert/strict";
test("live settings require distinct credentials and positive integer rates", () => {
  const env = {
    VOLUME_ID: "1",
    SNAPSHOT_ID: "2",
    FIREWALL_ID: "3",
    LAB_ID: "test",
    LOCATION: "fsn1",
    SERVER_TYPE: "example",
    HCLOUD_TOKEN: "mock",
    EXIT_IP: "192.0.2.1",
    HOST_TOKEN: "a".repeat(32),
    CONTROL_TOKEN: "b".repeat(32),
    HOUR_MICRO_USD: "12000",
    FIXED_MICRO_USD: "100000",
  };
  validate(env);
  for (const key of Object.keys(env))
    assert.throws(() => validate({ ...env, [key]: "" }));
  assert.throws(() => validate({ ...env, HOST_TOKEN: env.CONTROL_TOKEN }));
});
