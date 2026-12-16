// Reserve whole started server hours in integer microdollars.
export const hour = 3600000;
export const day = (ms) => new Date(ms).toISOString().slice(0, 10);
export function reserve(s, now, rate, fixed) {
  if (
    !Number.isSafeInteger(rate) ||
    rate <= 0 ||
    !Number.isSafeInteger(fixed) ||
    fixed < 0
  )
    throw Error("Configure cost estimates");
  const key = day(now);
  const next = (s.hours[key] || 0) + rate;
  if (next + fixed > 2000000) return false;
  s.hours[key] = next;
  return true;
}
export function shouldSleep(s, now) {
  return !s.jobs.length && now - s.lastActive >= 10 * 60000;
}
