import { hour, reserve, shouldSleep } from "./budget.js";
export function plan(s, now, env) {
  const m = s.machine;
  const charge = () =>
    reserve(s, now, Number(env.HOUR_MICRO_USD), Number(env.FIXED_MICRO_USD));
  if (!m) {
    if (!s.jobs.length) return "idle";
    if (!charge()) return "budget";
    s.machine = { until: now + hour, phase: "starting" };
    return "create";
  }
  if (m.phase === "stopping") return "stop";
  if (m.phase === "draining") return "drain";
  if (now >= m.until - 120000) {
    if (!charge()) {
      m.phase = "draining";
      return "drain";
    }
    m.until += hour;
  }
  if (!m.id) return "create";
  if (shouldSleep(s, now)) {
    m.phase = "draining";
    return "drain";
  }
  return "poll";
}
