// Desktop adaptation of examples/live/server.ts (OpenAI, MIT).
// Keep one authoritative sideband. Only public UI state crosses IPC.
const { OpenAI } = require("openai");
const WebSocket = require("ws");
const { sessionConfig } = require("./config.cjs");
const { Meter } = require("./prices.cjs");
const { randomUUID } = require("node:crypto");
const hints = {
  400: "Check the Live model, voice, backend and SDP.",
  401: "Replace the API key in Privacy.",
  403: "Check project access to GPT-Live.",
  404: "Check model availability.",
  429: "Check quota and rate limits.",
};
function failure(error) {
  const status = Number(error?.status);
  return status
    ? "OpenAI HTTP " + status + ". " + (hints[status] || "Try again later.")
    : "Could not reach OpenAI. Check your network. Session creation may be unconfirmed.";
}
class Live {
  constructor({ prefs, key, emit, finish, client, socket }) {
    this.prefs = prefs;
    this.emit = emit;
    this.finish = finish;
    this.client =
      client ||
      new OpenAI({
        apiKey: key,
        baseURL: "https://api.openai.com/v1",
        maxRetries: 0,
        timeout: 30000,
        logLevel: "off",
        fetchOptions: { redirect: "error" },
      });
    this.socket =
      socket ||
      ((id) =>
        new WebSocket(
          "wss://api.openai.com/v1/live/sessions/" +
            encodeURIComponent(id) +
            "/attach",
          {
            headers: { Authorization: "Bearer " + key },
            handshakeTimeout: 10000,
            maxPayload: 4 * 1024 * 1024,
          },
        ));
    this.done = new Promise((resolve) => {
      this.resolve = resolve;
    });
    this.tasks = new Set();
    this.fragments = new Set();
  }
  async create(sdp, history) {
    try {
      const result = await this.client.live.create(
        {
          session: sessionConfig(this.prefs, history),
          transport: { type: "webrtc", sdp },
        },
        { maxRetries: 0 },
      );
      this.id = result.session.id;
      this.answer = result.transport.sdp;
      this.meter = new Meter(this.prefs.profiles[this.prefs.selected].model);
      // Some calls deliver the first transcript without a session.resumed event.
      // Only an observed session.paused event should suspend the video sender.
      this.meter.standby = false;
      this.attach(false);
      this.emit("meterReady");
    } catch (err) {
      this.complete(false, failure(err));
    }
  }
  attach(cleanup) {
    let ws;
    const lost = () => {
      if (this.finished || this.ws !== ws) return;
      clearTimeout(this.timer);
      clearInterval(this.ping);
      this.ws = null;
      ws?.terminate();
      if (cleanup)
        return this.complete(
          false,
          "Could not confirm final usage. Check your OpenAI dashboard.",
        );
      if (!this.stopping) this.emit("lost");
      this.stopping = true;
      this.attach(true);
    };
    try {
      ws = this.ws = this.socket(this.id);
    } catch {
      return this.complete(
        false,
        "Sideband connection failed. Final usage unknown.",
      );
    }
    ws.once("open", () => {
      if (this.stopping || cleanup) return this.requestClose();
      let alive = true;
      ws.on("pong", () => (alive = true));
      this.ping = setInterval(() => {
        if (!alive) return lost();
        alive = false;
        ws.ping();
      }, 10000);
      this.emit("answer", this.answer);
    });
    ws.on("message", (raw) => {
      if (this.ws !== ws || this.finished) return;
      try {
        this.handle(JSON.parse(raw.toString()));
      } catch {
        lost();
      }
    });
    ws.once("error", lost);
    ws.once("close", lost);
  }
  handle(e) {
    if (e.type === "session.closed") {
      this.meter.usage(e.usage, Date.now(), true);
      return this.complete(
        true,
        this.problem ||
          (e.reason === "close_requested"
            ? ""
            : "Session ended (" + e.reason + ")."),
        e.reason,
      );
    }
    if (e.type === "error") {
      this.problem =
        "Live command failed (" +
        String(e.error?.code || "unknown")
          .replace(/[^a-z0-9_]/gi, "")
          .slice(0, 60) +
        ").";
      this.emit("problem", this.problem);
      this.stop();
      return;
    }
    if (e.type === "session.usage.updated") this.meter.usage(e.usage);
    const transcript = [
      "session.input_transcript.delta",
      "session.output_transcript.delta",
    ].includes(e.type);
    if (
      ["session.paused", "session.resumed"].includes(e.type) ||
      (transcript && this.meter.standby)
    ) {
      this.meter.advance(Date.now());
      this.meter.standby = e.type === "session.paused";
      this.emit("standby", this.meter.standby);
    }
    if (e.type === "response.event") {
      const n = e.event,
        r = n?.response;
      if (
        ![
          "response.created",
          "response.completed",
          "response.failed",
          "response.incomplete",
          "response.cancelled",
        ].includes(n?.type)
      )
        return;
      if (n?.type === "response.created" && r?.id) this.tasks.add(r.id);
      if (
        [
          "response.completed",
          "response.failed",
          "response.incomplete",
          "response.cancelled",
        ].includes(n?.type)
      ) {
        this.tasks.delete(r?.id);
        this.meter.response(r);
        if (n.type !== "response.completed")
          this.emit("warning", "Delegated task " + n.type.split(".")[1] + ".");
      }
      this.emit("tasks", this.tasks.size);
    }
    if (!this.stopping && transcript && typeof e.delta === "string") {
      if (e.event_id && this.fragments.has(e.event_id)) return;
      if (e.event_id) this.fragments.add(e.event_id);
      this.emit("fragment", {
        role: e.type.includes("input") ? "user" : "assistant",
        text: e.delta,
        start: e.start_ms,
        end: e.end_ms,
      });
    }
  }
  requestClose() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.ws?.terminate(), 8000);
    try {
      this.ws.send(
        JSON.stringify({ type: "session.close", event_id: randomUUID() }),
      );
    } catch {
      this.ws.terminate();
    }
  }
  stop() {
    if (!this.stopping && !this.finished) {
      this.stopping = true;
      if (this.ws?.readyState === 1) this.requestClose();
    }
    return this.done;
  }
  complete(confirmed, message, reason) {
    if (this.finished) return;
    this.finished = true;
    clearInterval(this.ping);
    clearTimeout(this.timer);
    this.ws?.terminate();
    if (this.tasks.size && this.meter) this.meter.partial = true;
    try {
      this.finish({ confirmed, message, reason });
    } finally {
      this.resolve({ confirmed });
    }
  }
}
module.exports = { Live, failure };
