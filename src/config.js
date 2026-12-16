export function validate(env) {
  for (const key of ["VOLUME_ID", "SNAPSHOT_ID", "FIREWALL_ID"]) {
    if (
      !/^[1-9]\d*$/.test(env[key] || "") ||
      !Number.isSafeInteger(Number(env[key]))
    )
      throw Error("Invalid " + key);
  }
  for (const key of ["LAB_ID", "LOCATION", "SERVER_TYPE"]) {
    if (!/^[a-z0-9][a-z0-9-]{0,30}$/.test(env[key] || ""))
      throw Error("Invalid " + key);
  }
  if (
    !env.HCLOUD_TOKEN ||
    !env.EXIT_IP ||
    !env.HOST_TOKEN ||
    !env.CONTROL_TOKEN ||
    env.HOST_TOKEN === env.CONTROL_TOKEN ||
    Math.min(env.CONTROL_TOKEN.length, env.HOST_TOKEN.length) < 32
  )
    throw Error("Missing access configuration");
  for (const key of ["HOUR_MICRO_USD", "FIXED_MICRO_USD"]) {
    if (
      !/^[1-9]\d*$/.test(env[key] || "") ||
      !Number.isSafeInteger(Number(env[key]))
    )
      throw Error("Invalid " + key);
  }
}
