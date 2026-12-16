import { assertPushed } from "../host/guard.js";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { command } from "../host/rooms.js";
import test from "node:test";
import assert from "node:assert/strict";
test("real Git remote protects dirty, stashed and committed work", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "naplab-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const remote = join(root, "remote.git"),
    dir = join(root, "work");
  await command("git", "init", "--bare", remote);
  await command("git", "init", "-b", "main", dir);
  const git = (...args) => command("git", "-C", dir, ...args);
  await git("config", "user.email", "test@example.org");
  await git("config", "user.name", "Test");
  await git("remote", "add", "origin", remote);
  await git("commit", "--allow-empty", "-m", "start");
  await assert.rejects(assertPushed(git, remote), /Push/);
  await git("push", "origin", "main");
  await assertPushed(git, remote);
  await writeFile(join(dir, "notes"), "draft");
  await assert.rejects(assertPushed(git, remote), /files/);
  await git("stash", "-u");
  await assert.rejects(assertPushed(git, remote), /Stashes/);
});
test("a second linked worktree blocks deletion", async () => {
  const values = {
    remote: "url",
    status: "",
    worktree: "worktree /first\n\nworktree /second",
  };
  await assert.rejects(
    assertPushed(async (key) => values[key], "url"),
    /worktrees/,
  );
});
