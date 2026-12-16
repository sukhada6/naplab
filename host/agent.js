import { backup } from "./backup.js";
import { execute, command } from "./rooms.js";
import { setTimeout as pause } from "node:timers/promises";
const env = process.env;
const serverId = Number(
  await command(
    "curl",
    "-fsS",
    "--max-time",
    "5",
    "http://169.254.169.254/hetzner/v1/metadata/instance-id",
  ),
);
const running = new Map(),
  receipts = [];
async function poll(payload) {
  const res = await fetch(new URL("/host", env.WORKER_URL), {
    method: "POST",
    headers: { Authorization: "Bearer " + env.HOST_TOKEN },
    body: JSON.stringify({ action: "host", serverId, ...payload }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Error("Poll failed");
  return res.json();
}
while (true) {
  try {
    const done = receipts[0];
    const reply = await poll({ done });
    if (done) receipts.shift();
    if (
      (reply.phase === "draining" || reply.backupDue) &&
      !running.size &&
      !receipts.length &&
      !reply.jobs.length
    ) {
      await backup();
      if (reply.phase === "draining")
        await poll({ backedUp: true, drained: true });
      else {
        const after = await poll({ backedUp: true });
        reply.jobs = after.jobs;
      }
    }
    for (const job of reply.jobs) {
      if (running.has(job.name)) continue;
      const task = execute(job)
        .then(
          () => true,
          () => false,
        )
        .then((ok) => {
          receipts.push({ id: job.id, token: job.token, ok });
          running.delete(job.name);
        });
      running.set(job.name, task);
    }
  } catch {
    console.error("Control plane unavailable or order rejected");
  }
  await pause(5000);
}
