import { validate } from "./config.js";
import { DurableObject } from "cloudflare:workers";
import { initial, enqueue, claim, finish } from "./state.js";
import { plan } from "./controller.js";
import { provider } from "./hetzner.js";

export class Lab extends DurableObject {
  async read() {
    return (await this.ctx.storage.get("lab")) ?? initial();
  }
  async save(s) {
    await this.ctx.storage.put("lab", s);
  }
  async alarm() {
    await this.ctx.blockConcurrencyWhile(async () => {
      const s = await this.read();
      if (!s.machine && !s.jobs.length) return;
      await this.ctx.storage.setAlarm(Date.now() + 30000);
      if (this.env.LIVE !== "yes") return;
      validate(this.env);
      const cloud = provider(this.env);
      const action = plan(s, Date.now(), this.env);
      await this.save(s);
      if (action === "create") {
        s.machine.id = await cloud.wake();
      } else if (action === "stop") {
        if (await cloud.find()) await cloud.sleep(s.machine.id);
        else s.machine = null;
      }
      await this.save(s);
    });
  }
  async fetch(request) {
    const body = await request.json();
    return this.ctx.blockConcurrencyWhile(async () => {
      const s = await this.read(),
        now = Date.now();
      try {
        if (body.action === "status")
          return Response.json({
            machine: s.machine,
            rooms: s.rooms,
            queued: s.jobs.length,
            backup: s.backup,
            hours: s.hours,
          });
        if (body.action === "host") {
          const m = s.machine;
          if (!m?.id || m.id !== body.serverId) throw Error("Wrong host");
          let jobs = [];
          if (
            body.done &&
            s.jobs.some(
              (j) => j.id === body.done.id && j.token === body.done.token,
            )
          )
            finish(
              s,
              body.done.id,
              body.done.token,
              body.done.ok === true,
              now,
            );
          if (body.backedUp === true) s.backup = now;
          if (
            m.phase === "draining" &&
            body.drained === true &&
            body.backedUp === true
          )
            m.phase = "stopping";
          if (["starting", "online"].includes(m.phase)) {
            m.phase = "online";
            jobs = claim(s, now);
          }
          await this.save(s);
          return Response.json({
            jobs,
            phase: m.phase,
            backupDue: now - s.backup >= 3600000,
          });
        }
        enqueue(s, body.action, body.name, body.input, now);
        await this.ctx.storage.setAlarm(now + 100);
        await this.save(s);
        return Response.json({ queued: true });
      } catch (e) {
        return Response.json({ error: e.message }, { status: 400 });
      }
    });
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST" || env.LIVE !== "yes")
      return new Response("Disabled", { status: 403 });
    try {
      validate(env);
    } catch {
      return new Response("Configuration incomplete", { status: 503 });
    }
    const host = new URL(request.url).pathname === "/host";
    const secret = host ? env.HOST_TOKEN : env.CONTROL_TOKEN;
    if (
      !secret ||
      secret.length < 32 ||
      env.HOST_TOKEN === env.CONTROL_TOKEN ||
      request.headers.get("Authorization") !== "Bearer " + secret ||
      (!host &&
        (!env.EXIT_IP ||
          request.headers.get("CF-Connecting-IP") !== env.EXIT_IP))
    )
      return new Response("Forbidden", { status: 403 });
    const text = await request.text();
    if (text.length > 16000) return new Response("Too large", { status: 413 });
    let body;
    try {
      body = JSON.parse(text);
    } catch {
      return new Response("Invalid JSON", { status: 400 });
    }
    if (!body || host !== (body.action === "host"))
      return new Response("Wrong role", { status: 403 });
    return env.LAB.getByName("home").fetch("https://lab/orders", {
      method: "POST",
      body: text,
    });
  },
};
