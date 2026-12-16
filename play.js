import { sandbox } from "./src/sandbox.js";
const $ = (id) => document.getElementById(id);
let play = sandbox();
function turn(action, name, input) {
  const view = play({ action, name, input });
  const asleep = view.phase === "asleep";
  $("cat").textContent = asleep
    ? "   z Z\n /\\_/\\\n( -.- )\n  u u "
    : "   ✦  \n /\\_/\\\n( o.o )\n  u u ";
  $("phase").textContent = asleep ? "Asleep" : "Online";
  $("clock").textContent = view.time.slice(11, 16) + " UTC";
  $("spend").textContent = "$" + view.reserved.toFixed(3) + " compute reserved";
  $("slots").replaceChildren();
  const names = ["pixel", "mochi", "orbit"];
  const free = names.find((n) => !view.rooms[n]);
  for (const n of names) {
    const slot = document.createElement("article");
    const title = document.createElement("h2");
    title.textContent = n;
    slot.append(title);
    function button(label, fn) {
      const b = document.createElement("button");
      b.textContent = label;
      b.onclick = fn;
      b.setAttribute("aria-label", label + " " + n);
      slot.append(b);
    }
    if (!view.rooms[n]) button("+ Create", () => turn("create", n));
    else {
      const dirty = view.dirty.includes(n);
      title.textContent += dirty ? " • draft" : " • clean";
      if (dirty) button("Push", () => turn("push", n));
      else button("Edit", () => turn("run", n, "edit"));
      if (free) button("Fork", () => turn("fork", free, n));
      button("Delete", () => turn("delete", n));
    }
    $("slots").append(slot);
  }
  const events = view.events.length
    ? view.events
    : [
        action === "push"
          ? "✓  Published " + name
          : action === "tick"
            ? "Clock advanced"
            : "Create a workspace to wake the server.",
      ];
  for (const item of events) {
    const li = document.createElement("li");
    li.textContent = view.time.slice(11, 16) + "  " + item;
    $("log").prepend(li);
    if ($("log").children.length > 6) $("log").lastChild.remove();
  }
}
$("advance").onclick = () => turn("tick", null, 10);
$("reset").onclick = () => {
  play = sandbox();
  $("log").replaceChildren();
  turn("status");
};
turn("status");
