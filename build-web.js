import { cp, mkdir } from "node:fs/promises";
await mkdir("dist/src", { recursive: true });
await cp("web", "dist", { recursive: true });
for (const file of ["sandbox", "controller", "state", "budget"])
  await cp("src/" + file + ".js", "dist/src/" + file + ".js");
