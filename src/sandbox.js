import { initial, enqueue, claim, finish } from "./state.js";
import { plan } from "./controller.js";

export function sandbox() {
  const s = initial(),
    dirty = new Set(),
    events = [];
  let now = Date.UTC(2026, 0, 1);
  const config = { HOUR_MICRO_USD: 15000, FIXED_MICRO_USD: 120000 };
  function step() {
    const action = plan(s, now, config);
    if (action === "create") {
      s.machine.id = 1;
      s.machine.phase = "online";
      events.push("☀  Wake · volume attached");
    }
    if (action === "drain") {
      s.backup = now;
      s.machine = null;
      events.push("☾  Backup saved · compute released");
    }
    if (!s.machine) return;
    for (const job of claim(s, now)) {
      const { name, action, input } = job;
      const ok = !(action === "delete" && dirty.has(name));
      if (action === "run" || (action === "fork" && dirty.has(input)))
        dirty.add(name);
      finish(s, job.id, job.token, ok, now);
      events.push(
        ok
          ? "✓  " + action + " · " + name
          : "✕  Push " + name + " before deletion",
      );
    }
  }
  return ({ action, name, input }) => {
    events.length = 0;
    if (action === "tick") {
      const n = Number(input);
      if (!Number.isInteger(n) || n < 1 || n > 1440)
        throw Error("Advance 1–1440 minutes");
      for (let i = 0; i < n; i++) {
        now += 60000;
        step();
      }
    } else if (action === "push") {
      if (!s.rooms[name]) throw Error("Unknown room");
      dirty.delete(name);
    } else if (action !== "status") {
      enqueue(s, action, name, input, now);
      step();
    }
    return {
      simulation: true,
      time: new Date(now).toISOString(),
      phase: s.machine?.phase || "asleep",
      rooms: structuredClone(s.rooms),
      dirty: [...dirty],
      events: [...events],
      reserved: Object.values(s.hours).reduce((a, b) => a + b, 0) / 1e6,
    };
  };
}
