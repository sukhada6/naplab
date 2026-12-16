import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import test from "node:test";
import assert from "node:assert/strict";
test("MCP client discovers tools and creates a simulated room", async (t) => {
  const client = new Client({ name: "naplab-test", version: "1" });
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["mcp.js"],
      env: { NAPLAB_LIVE: "no" },
    }),
  );
  t.after(() => client.close());
  assert.equal((await client.listTools()).tools.length, 5);
  const r = await client.callTool({
    name: "create",
    arguments: { name: "pixel" },
  });
  const view = JSON.parse(r.content[0].text);
  assert.equal(view.simulation, true);
  assert.ok(view.rooms.pixel);
});
