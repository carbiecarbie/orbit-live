const { test } = require("node:test");
const a = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { Meter, budget, initial, dayKey } = require("../app/lib/prices.cjs");
const { Live, failure } = require("../app/lib/live.cjs");
const {
  sessionConfig,
  defaults,
  schema,
  voices,
} = require("../app/lib/config.cjs");
const near = (actual, expected) =>
  a.ok(Math.abs(actual - expected) < 1e-8, actual + " vs " + expected);
const meter = (start = 0) => new Meter("gpt-6-luna", start);
test("defaults and bounded settings", () => {
  a.equal(schema.safeParse(defaults).success, true);
  for (const change of [
    { idle: 4 },
    { idle: 61 },
    { profiles: [] },
    { selected: 40 },
    { warnings: "0,200" },
    { dayLimit: -1 },
    { width: 3 },
    { profiles: [defaults.profiles[0], defaults.profiles[0]] },
  ])
    a.equal(schema.safeParse({ ...defaults, ...change }).success, false);
  a.ok(voices.tempo && voices.bossa && voices.marin);
});
test("official Live shape, no storage and no remote actions", () => {
  const s = sessionConfig(defaults);
  a.equal(s.model, "gpt-live-1.2");
  a.equal(s.store, false);
  a.equal(s.delegation.type, "responses");
  a.equal(s.delegation.responses.tools, undefined);
  a.equal(s.speech_eagerness, "medium");
  a.equal(s.wake_policy.type, "speech");
  const rich = sessionConfig({ ...defaults, eco: false }, [
    { role: "user", text: "Hi" },
    { role: "assistant", text: "Hello" },
  ]);
  a.equal(rich.wake_policy, undefined);
  a.equal(rich.idle_timeout_s, undefined);
  a.equal(rich.input[1].content[0].type, "output_text");
});
test("15 s initialization is credited, not added", () => {
  const m = meter();
  near(m.snapshot(0).total, initial);
  near(m.snapshot(60000).total, 0.05);
  m.usage({ seconds: 60, active_seconds: 60, paused_seconds: 0 }, 60500, true);
  near(m.snapshot(60500).total, 0.05);
});
test("video premium while active and standby rate", () => {
  const m = meter();
  m.sharing = true;
  m.advance(60000);
  m.standby = true;
  m.advance(90000);
  m.usage({ seconds: 90, active_seconds: 60, paused_seconds: 30 }, 90000, true);
  const s = m.snapshot(90000);
  near(s.total, 0.08);
  near(s.usd.video, 0.02);
  near(s.usd.standby, 0.01);
  a.equal(s.video, 60);
});
test("usage snapshots replace rather than sum, older partial reports ignored", () => {
  const m = meter();
  m.usage({ seconds: 30 }, 30000);
  m.usage({ seconds: 30 }, 30000);
  m.usage({ seconds: 25 }, 30000);
  a.equal(m.snapshot(30000).reported, 30);
  near(m.snapshot(30000).total, 0.025);
});
test("server final total supersedes prior split and startup estimate", () => {
  const m = meter();
  m.usage({ seconds: 15, active_seconds: 15, paused_seconds: 0 }, 2000);
  near(m.snapshot(8000).total, 0.0125);
  m.usage({ seconds: 21 }, 30000, true);
  near(m.snapshot(30000).total, (21 * 0.05) / 60);
});
test("deduplicate backend responses, cache subset, output includes reasoning", () => {
  const m = meter();
  const r = {
    id: "resp",
    model: "gpt-6-luna",
    usage: {
      input_tokens: 1000,
      input_tokens_details: { cached_tokens: 500 },
      output_tokens: 200,
    },
  };
  m.response(r);
  m.response(r);
  const s = m.snapshot(0);
  near(s.usd.backend, 0.000155);
  a.equal(s.responses, 1);
  a.equal(s.partial, false);
  m.response({ id: "no-usage" });
  a.equal(m.snapshot(0).partial, true);
});
test("local midnight separates estimates", () => {
  const t = new Date(2026, 1, 2, 23, 59, 29).getTime();
  const m = meter(t);
  m.snapshot(t + 30000);
  const s = m.snapshot(t + 60000);
  near(s.days[dayKey(t)], 0.025);
  near(s.days[dayKey(t + 60000)], 0.025);
});
test("budget limits, threshold and warnings-only", () => {
  const p = { ...defaults, sessionLimit: 0.1, dayLimit: 1 };
  a.equal(budget(p, 0.07, 0).alerts.length, 1);
  a.equal(budget(p, 0.099, 0).stop, false);
  a.equal(budget(p, 0.1, 0).stop, true);
  a.equal(budget(p, 0, 1).stop, true);
  a.equal(budget({ ...p, autoStop: false }, 1, 1).stop, false);
  a.equal(budget(defaults, 200, 200).stop, false);
});
class Socket extends EventEmitter {
  constructor() {
    super();
    this.readyState = 0;
    this.sent = [];
  }
  open() {
    this.readyState = 1;
    this.emit("open");
  }
  message(e) {
    this.emit("message", Buffer.from(JSON.stringify(e)));
  }
  send(s) {
    this.sent.push(JSON.parse(s));
  }
  terminate() {
    this.readyState = 3;
  }
}
async function harness() {
  const sockets = [],
    events = [],
    results = [],
    requests = [];
  const live = new Live({
    prefs: defaults,
    key: "fixture",
    client: {
      live: {
        create: async (...params) => {
          requests.push(params);
          return { session: { id: "sim" }, transport: { sdp: "answer" } };
        },
      },
    },
    socket: () => {
      const s = new Socket();
      sockets.push(s);
      return s;
    },
    emit: (k, d) => events.push([k, d]),
    finish: (v) => results.push(v),
  });
  await live.create("local", []);
  return { sockets, events, results, requests, live };
}
const closed = {
  type: "session.closed",
  usage: { seconds: 45, active_seconds: 30, paused_seconds: 15 },
  reason: "close_requested",
};
test("answer follows attach, transcript fragments preserved, close once", async () => {
  const {
    sockets: [s],
    events,
    results,
    live,
    requests,
  } = await harness();
  a.equal(requests.length, 1);
  a.equal(requests[0][1].maxRetries, 0);
  a.equal(
    events.some(([k]) => k === "answer"),
    false,
  );
  s.open();
  a.ok(events.some(([k]) => k === "answer"));
  s.message({ type: "session.resumed" });
  a.equal(live.meter.standby, false);
  for (let i = 0; i < 2; i++)
    s.message({
      type: "session.input_transcript.delta",
      event_id: "1",
      delta: " Hi",
      start_ms: 10,
      end_ms: 15,
    });
  a.equal(events.filter(([k]) => k === "fragment").length, 1);
  a.equal(events.at(-1)[1].text, " Hi");
  live.stop();
  live.stop();
  a.equal(s.sent.length, 1);
  a.equal(s.sent[0].type, "session.close");
  s.message({
    type: "response.event",
    event: {
      type: "response.completed",
      response: { id: "r", usage: { input_tokens: 100, output_tokens: 40 } },
    },
  });
  s.message(closed);
  a.equal((await live.done).confirmed, true);
  a.equal(results.length, 1);
  a.equal(live.meter.ids.size, 1);
});
test("lost sideband uses a single cleanup attachment and never creates a second session", async () => {
  const { sockets, live, requests, events } = await harness();
  sockets[0].open();
  sockets[0].emit("close");
  a.equal(sockets.length, 2);
  sockets[1].open();
  a.equal(sockets[1].sent[0].type, "session.close");
  sockets[1].message(closed);
  a.equal((await live.done).confirmed, true);
  a.equal(requests.length, 1);
  a.equal(events.filter(([k]) => k === "answer").length, 1);
});
test("cleanup failure cannot claim finalization", async () => {
  const { sockets, live } = await harness();
  sockets[0].emit("error", Error("network"));
  sockets[1].emit("error", Error("network"));
  a.equal((await live.done).confirmed, false);
  a.equal(sockets.length, 2);
});
test("close during connect never sends late answer", async () => {
  const {
    sockets: [s],
    events,
    live,
  } = await harness();
  live.stop();
  s.open();
  a.equal(s.sent.length, 1);
  s.message(closed);
  a.equal(
    events.some(([k]) => k === "answer"),
    false,
  );
});
test("economy never waits on an absent first wake event", async () => {
  const {
    live,
    sockets: [s],
    events,
  } = await harness();
  s.open();
  a.equal(live.meter.standby, false);
  s.message({ type: "session.paused" });
  a.equal(live.meter.standby, true);
  s.message({ type: "session.input_transcript.delta", delta: "Hello" });
  a.equal(live.meter.standby, false);
  a.deepEqual(
    events.filter(([k]) => k === "standby").map(([, d]) => d),
    [true, false],
  );
  s.message(closed);
});
test("sanitized startup failure", () => {
  a.equal(
    failure({ status: 401, message: "sk-private" }).includes("private"),
    false,
  );
});
