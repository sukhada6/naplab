export async function assertPushed(git, expected) {
  if ((await git("remote", "get-url", "origin")) !== expected)
    throw Error("Unexpected origin");
  if (await git("status", "--porcelain", "--ignored", "--untracked-files=all"))
    throw Error("Local files remain");
  if (
    (await git("worktree", "list", "--porcelain"))
      .split("\n")
      .filter((line) => line.startsWith("worktree ")).length !== 1
  )
    throw Error("Additional worktrees exist");
  if (await git("stash", "list")) throw Error("Stashes remain");
  const head = await git("symbolic-ref", "--short", "HEAD");
  const branches = await git(
    "for-each-ref",
    "--format=%(refname) %(objectname)",
    "refs/heads",
    "refs/tags",
  );
  const remote = new Set(
    (await git("ls-remote", "--refs", "origin"))
      .split("\n")
      .map((row) => row.split("\t").reverse().join(" ")),
  );
  if (
    !branches.includes("refs/heads/" + head + " ") ||
    branches.split("\n").some((ref) => !remote.has(ref))
  )
    throw Error("Push all branches and tags first");
}
