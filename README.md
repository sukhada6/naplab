# NapLab  /ᐠ - ˕ -マ

**[Play the cloud simulator](https://sukhada6.github.io/naplab/)** · [Cloud lab setup](OPERATIONS.md)

Build a tiny workshop, give three agents their own branches and let compute go to sleep. NapLab is an infrastructure prototype with a working simulator. Live provisioning is disabled by default. No boot-time, cloning-speed or real cost measurements have been made.

## Try a two-minute experiment

Create **pixel**, edit it and fork it. Try deleting the fork before publishing it. Skip ten minutes and watch the machine switch off. The draft stays on the simulated volume. Creating another workspace wakes compute again.

The browser and terminal use the same JavaScript state machine. The simulator completes tasks instantly, uses illustrative prices and resets when closed. No credentials needed.

```sh
npm ci
npm run demo
npm run demo -- --play
npm test
npm run build
npx wrangler deploy --dry-run
```

Use Node 24 and Git. The static build lands in dist. The tests use temporary local repositories, an MCP subprocess and fake provider responses.

## How it fits together

```mermaid
flowchart LR
  A[Claude or MCP client] --> B[Local stdio bridge]
  B -->|HTTPS via fixed exit| C[Cloudflare Worker]
  C --> D[Durable Object]
  D -->|wake or release| E[Hetzner server]
  E -->|poll and acknowledge| C
  E --> F[Incus workspaces]
  F --> G[Persistent volume]
  G -->|restic| H[Encrypted R2 repository]
```

## Connect an MCP client

Add this entry to a stdio-capable client's configuration. Replace the script path with your checkout. No cloud connection is made by default.

```json
{"mcpServers":{"naplab":{"command":"node","args":["/absolute/path/to/naplab/mcp.js"]}}}
```

| Tool | Arguments | Effect |
| --- | --- | --- |
| create | name | Reserve a slot and queue a new branch |
| run | name, input | Queue a Claude Code prompt |
| fork | name, input | Copy the source named by input into name |
| status | none | Inspect machine and workspace state |
| delete | name | Request removal subject to Git checks |

The live tool queues work asynchronously. Check status for completion. Agent output remains on the workspace at /home/coder/last-result.txt. Publishing code remains a manual Git operation. The playground's Push button only changes simulated state.
