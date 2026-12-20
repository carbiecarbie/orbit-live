// USD, standard tier. https://developers.openai.com/api/docs/pricing (2026-12-19)
const rates = { audio: 0.05, video: 0.02, standby: 0.02 };
const models = {
  "gpt-6-luna": { input: 0.1, cached: 0.01, output: 0.5 },
  "gpt-6-sol": { input: 2, cached: 0.2, output: 10 },
  "gpt-6.3-astra": { input: 8, cached: 0.4, output: 40 },
};
const initial = (15 * rates.audio) / 60;
function dayKey(time = Date.now()) {
  const d = new Date(time);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
const valid = (x) => Number.isFinite(x) && x >= 0;
class Meter {
  constructor(model, now = Date.now()) {
    this.model = model;
    this.start = this.last = now;
    this.active = 0;
    this.paused = 0;
    this.video = 0;
    this.standby = false;
    this.sharing = false;
    this.backend = 0;
    this.ids = new Set();
    this.partial = false;
    this.days = {};
    this.counted = 0;
    this.tokens = { input: 0, cached: 0, output: 0 };
  }
  advance(now) {
    const seconds = Math.max(0, now - this.last) / 1000;
    this.last = Math.max(now, this.last);
    if (this.standby) this.paused += seconds;
    else {
      this.active += seconds;
      if (this.sharing) this.video += seconds;
    }
  }
  usage(u, now = Date.now(), final = false) {
    this.advance(now);
    if (!valid(u?.seconds) || (!final && u.seconds < (this.reported ?? 0)))
      return;
    this.reported = u.seconds;
    if (valid(u.active_seconds) && valid(u.paused_seconds)) {
      this.serverSplit = {
        active: u.active_seconds,
        paused: u.paused_seconds,
        localActive: this.active,
        localPaused: this.paused,
      };
    }
    if (final) {
      this.final = true;
      if (!valid(u.active_seconds) || !valid(u.paused_seconds))
        this.serverSplit = null;
    }
  }
  response(r) {
    if (!r?.id || this.ids.has(r.id)) return;
    if (!valid(r.usage?.input_tokens) || !valid(r.usage?.output_tokens)) {
      this.partial = true;
      return;
    }
    const {
      input_tokens: i,
      output_tokens: o,
      input_tokens_details: details,
    } = r.usage;
    const cached = Math.min(i, Math.max(0, details?.cached_tokens ?? 0));
    const id = Object.keys(models).find(
      (k) => r.model === k || r.model?.startsWith(k + "-"),
    );
    if (
      (r.model && !id) ||
      (r.service_tier && !["default", "auto"].includes(r.service_tier))
    )
      this.partial = true;
    const m = models[id || this.model];
    this.ids.add(r.id);
    this.tokens.input += i;
    this.tokens.output += o;
    this.tokens.cached += cached;
    this.backend +=
      ((i - cached) * m.input + cached * m.cached + o * m.output) / 1e6;
  }
  snapshot(now = Date.now()) {
    this.advance(now);
    const sp = this.serverSplit;
    const seconds = this.active + this.paused;
    let active = this.active,
      paused = this.paused;
    if (sp) {
      active = sp.active + this.active - sp.localActive;
      paused = sp.paused + this.paused - sp.localPaused;
      // A prepaid allowance can appear before 15 seconds have elapsed.
      if (
        !this.final &&
        (this.reported > seconds + 1 || active + paused > seconds + 1)
      ) {
        active = this.active;
        paused = this.paused;
      }
    } else if (this.final) {
      paused = Math.min(paused, this.reported);
      active = this.reported - paused;
    }
    if (!this.final && !sp)
      active += Math.max(0, (this.reported ?? 0) - active - paused);
    if (!this.final) active += Math.max(0, 15 - active - paused);
    const video = Math.min(this.video, active);
    const usd = {
      audio: (active * rates.audio) / 60,
      video: (video * rates.video) / 60,
      standby: (paused * rates.standby) / 60,
      backend: this.backend,
    };
    const total = Object.values(usd).reduce((s, v) => s + v, 0);
    const date = dayKey(now);
    this.days[date] = (this.days[date] || 0) + (total - this.counted);
    this.counted = total;
    return {
      start: this.start,
      seconds,
      active,
      paused,
      video,
      usd,
      total,
      days: { ...this.days },
      model: this.model,
      reported: this.reported,
      final: !!this.final,
      partial: this.partial,
      tokens: { ...this.tokens },
      responses: this.ids.size,
    };
  }
}
function budget(cfg, spent, today) {
  const alerts = [];
  let stop = false;
  const thresholds = [
    ...new Set([...cfg.warnings.split(",").map(Number), 100]),
  ].sort((a, b) => a - b);
  for (const [name, current, limit] of [
    ["Session", spent, cfg.sessionLimit],
    ["Daily", today, cfg.dayLimit],
  ]) {
    if (!limit) continue;
    for (const level of thresholds)
      if (current >= (limit * level) / 100)
        alerts.push(name + " budget reached " + level + "%.");
    if (cfg.autoStop && current >= limit) stop = true;
  }
  return { alerts, stop };
}
module.exports = { Meter, budget, models, rates, dayKey, initial };
