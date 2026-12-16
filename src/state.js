export const initial = () => ({
  machine: null,
  jobs: [],
  rooms: {},
  hours: {},
  lastActive: 0,
  backup: 0,
});
export function checkName(name) {
  if (
    typeof name !== "string" ||
    !/^[a-z][a-z0-9-]{0,29}$/.test(name) ||
    name.endsWith("-") ||
    name in Object.prototype
  )
    throw Error("Use a lowercase workspace slug");
}
export function enqueue(s, action, name, input, now) {
  checkName(name);
  const room = s.rooms[name];
  if (action === "create" || action === "fork") {
    if (action === "fork") {
      checkName(input);
      if (s.rooms[input]?.status !== "ready")
        throw Error("Source must be ready");
    }
    if (room) throw Error("Name in use");
    if (Object.keys(s.rooms).length >= 3) throw Error("Three workspace limit");
    s.rooms[name] = { status: "pending" };
  } else if (["run", "delete"].includes(action)) {
    if (
      room?.status !== "ready" &&
      !(action === "delete" && room?.status === "failed")
    )
      throw Error("Workspace unavailable");
    if (
      action === "run" &&
      (typeof input !== "string" || !input.trim() || input.length > 8000)
    )
      throw Error("Invalid task");
    if (
      action === "delete" &&
      s.jobs.some((j) => j.action === "fork" && j.input === name)
    )
      throw Error("Fork pending");
    room.status = action === "run" ? "busy" : "deleting";
  } else throw Error("Unknown action");
  s.jobs.push({ id: crypto.randomUUID(), action, name, input });
  s.lastActive = now;
}

export function claim(s, now) {
  const batch = [];
  for (const job of s.jobs) {
    if (
      job.action === "fork" &&
      s.jobs.some(
        (other) =>
          other !== job &&
          other.action === "fork" &&
          other.input === job.input &&
          other.lease > now,
      )
    )
      continue;
    if (
      job.action === "run" &&
      s.jobs.some((j) => j.action === "fork" && j.input === job.name)
    )
      continue;
    if (job.lease && job.lease > now) continue;
    job.lease = now + 900000;
    job.token = crypto.randomUUID();
    batch.push(job);
  }
  return batch;
}
export function finish(s, id, token, ok, now) {
  const index = s.jobs.findIndex(
    (j) => j.id === id && j.token === token && token,
  );
  if (index < 0) throw Error("Stale delivery");
  const [job] = s.jobs.splice(index, 1);
  if (ok && job.action === "delete") delete s.rooms[job.name];
  else
    s.rooms[job.name] = {
      status:
        !ok && ["create", "fork"].includes(job.action) ? "failed" : "ready",
      last: job.action,
      ok,
    };
  s.lastActive = now;
}
