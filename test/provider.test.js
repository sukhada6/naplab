import test from "node:test";
import assert from "node:assert/strict";
import { provider } from "../src/hetzner.js";
const config = { LAB_ID: "demo", VOLUME_ID: "44" };
const host = {
  id: 1,
  labels: { naplab: "demo" },
  volumes: [44],
  status: "running",
};
function fake(server) {
  const calls = [];
  const api = provider(config, async (url, opts) => {
    calls.push([opts.method, url]);
    return Response.json({ servers: [server] });
  });
  return { calls, api };
}
test("reconcile after a lost create response", async () => {
  const { calls, api } = fake(host);
  assert.equal(await api.wake(), 1);
  assert.equal(calls.length, 1);
});
test("never delete a replacement server or unrelated disk", async () => {
  for (const server of [
    { ...host, id: 2 },
    { ...host, volumes: [99] },
  ]) {
    const { calls, api } = fake(server);
    await assert.rejects(api.sleep(1));
    assert.equal(calls.length, 1);
  }
});
test("shutdown and deletion happen on separate observations", async () => {
  for (const status of ["running", "off"]) {
    const { calls, api } = fake({ ...host, status });
    await api.sleep(1);
    assert.equal(calls[1][0], status === "off" ? "DELETE" : "POST");
  }
});
