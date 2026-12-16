import { sandbox } from "./src/sandbox.js";
import { createInterface } from "node:readline/promises";
const play = sandbox();
const paint = (code, s) =>
  process.stdout.isTTY ? "\x1b[" + code + "m" + s + "\x1b[0m" : s;
function turn(line) {
  const [action, name, ...words] = line.trim().split(/\s+/);
  const input = action === "tick" ? name : words.join(" ");
  const view = play({ action, name, input });
  console.log(
    paint(
      36,
      "\n  " +
        view.time.slice(11, 16) +
        "  " +
        (view.phase === "asleep" ? "☾  zZz" : "☀  ONLINE") +
        "   $" +
        view.reserved.toFixed(3) +
        " reserved",
    ),
  );
  for (const e of view.events) console.log("  " + e);
  console.log(
    "  " +
      [0, 1, 2]
        .map((i) => {
          const name = Object.keys(view.rooms)[i];
          return name
            ? paint(33, "▣ " + name + (view.dirty.includes(name) ? " *" : " ✓"))
            : "□ open";
        })
        .join("    "),
  );
}
console.log(paint(35, "\n  /ᐠ - ˕ -マ   NAPLAB   •   SIMULATOR"));
console.log("  * unpushed work    ✓ clean    prices are illustrative");
const tour = [
  "create ember",
  "run ember add dark mode",
  "fork nova ember",
  "delete nova",
  "push nova",
  "delete nova",
  "tick 11",
];
if (!process.argv.includes("--play")) {
  for (const line of tour) {
    console.log("\n  › " + line);
    turn(line);
  }
  console.log("\n  Play your own round with npm run demo -- --play");
} else {
  console.log(
    "  create NAME | run NAME TASK | fork NEW SOURCE | push NAME | delete NAME | tick MINUTES | status | quit",
  );
  const io = createInterface({ input: process.stdin, output: process.stdout });
  turn("status");
  for await (const line of io) {
    if (line === "quit") break;
    try {
      turn(line);
    } catch (e) {
      console.log(e.message);
    }
  }
  io.close();
}
