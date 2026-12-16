import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { sandbox } from "./src/sandbox.js";
const demo = sandbox();
const live = process.env.NAPLAB_LIVE === "yes";
const server = new McpServer({
  name: live ? "naplab" : "naplab-simulator",
  version: "1.0.0",
});
const name = z.string().regex(/^[a-z][a-z0-9-]{0,29}$/);
async function invoke(body) {
  if (!live) return demo(body);
  const url = new URL(process.env.WORKER_URL);
  if (url.protocol !== "https:" || !process.env.CONTROL_TOKEN)
    throw Error("Missing secure control endpoint");
  const response = await fetch(url, {
    method: "POST",
    redirect: "error",
    headers: { Authorization: "Bearer " + process.env.CONTROL_TOKEN },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw Error("Control request rejected: " + response.status);
  return response.json();
}
function tool(action, description, inputSchema) {
  server.registerTool(
    action,
    {
      description: (live ? "" : "Simulation only. ") + description,
      inputSchema,
      annotations: {
        destructiveHint: action === "delete",
        readOnlyHint: action === "status",
      },
    },
    async (args) => {
      try {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(await invoke({ action, ...args })),
            },
          ],
        };
      } catch (e) {
        return { isError: true, content: [{ type: "text", text: e.message }] };
      }
    },
  );
}
tool("status", "Inspect queued work and workspace state", {});
tool("create", "Reserve a workspace and wake compute", { name });
tool("fork", "Copy a workspace including local changes", {
  name,
  input: name.describe("Source workspace"),
});
tool("run", "Queue a Claude Code task", {
  name,
  input: z.string().min(1).max(8000),
});
tool("delete", "Remove a published workspace after Git checks", { name });
await server.connect(new StdioServerTransport());
