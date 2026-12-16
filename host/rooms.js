import { assertPushed } from "./guard.js";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { checkName } from "../src/state.js";
const exec = promisify(execFile);
export async function command(bin, ...args) {
  const { stdout } = await exec(bin, args, {
    timeout: 600000,
    maxBuffer: 8 * 1024 * 1024,
  });
  return stdout.trim();
}
const id = (name) => "nap-" + name;
export const incus = (...args) => command("incus", ...args);
const inside = (name, ...args) =>
  incus("exec", id(name), "--", "runuser", "-u", "coder", "--", ...args);
const git = (name, ...args) =>
  inside(name, "git", "-C", "/home/coder/work", ...args);
export async function execute({ name, action, input }) {
  checkName(name);
  if (action === "create") {
    await incus("launch", "local:nap-base", id(name));
    await inside(
      name,
      "git",
      "clone",
      "--no-local",
      process.env.REPO_URL,
      "/home/coder/work",
    );
    await git(name, "switch", "-c", "nap/" + name);
    return;
  }
  if (action === "fork") {
    checkName(input);
    await incus("stop", id(input));
    try {
      await incus("copy", id(input), id(name), "--instance-only");
    } finally {
      await incus("start", id(input));
    }
    await incus("start", id(name));
    await git(name, "switch", "-c", "nap/" + name);
    return;
  }
  if (action === "delete") {
    await assertPushed((...args) => git(name, ...args), process.env.REPO_URL);
    await incus("stop", id(name));
    await incus("delete", id(name));
    return;
  }
  if (action === "run") {
    await inside(
      name,
      "sh",
      "-c",
      'cd /home/coder/work && exec timeout 480 claude -p --allowedTools "Read,Edit,Write,Glob,Grep" -- "$1" > /home/coder/last-result.txt',
      "claude",
      input,
    );
    return;
  }
  throw Error("Unsupported action");
}
