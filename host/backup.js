import { command, incus } from "./rooms.js";
export async function backup() {
  await command("mountpoint", "-q", "/srv/naplab");
  const active = JSON.parse(await incus("list", "--format=json")).filter(
    (c) => c.status === "Running" && c.name.startsWith("nap-"),
  );
  const stopped = [];
  try {
    for (const c of active) {
      await incus("stop", c.name);
      stopped.push(c.name);
    }
    await command("systemctl", "stop", "incus.socket", "incus.service");
    await command("restic", "backup", "--host", "naplab", "/srv/naplab/incus");
  } finally {
    await command("systemctl", "start", "incus.socket", "incus.service");
    for (const name of stopped) await incus("start", name);
  }
}
