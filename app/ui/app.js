import {
  negotiate,
  gatherIce,
  Vision,
  source,
  stats,
  microphone,
  stopStream,
  reportCamera,
  instruction,
  monitorOutput,
} from "./media.js";
import {
  $,
  icon,
  label,
  money,
  time,
  drawMeters,
  updateTranscript,
  toast,
} from "./view.js";
import { settings } from "./settings.js";
import { phoneMode } from "./phone.js";
import { t, notice, initLanguage, setLanguage, isPt } from "./locale.js";
const api = window.orbit;
const state = await api.load();
let cfg = state.prefs,
  call,
  rows = [],
  compact = false,
  retry = false,
  waiting = false,
  listing = false,
  trouble = null,
  lastFlags = "",
  pickResolve;
const audio = $("audio");
for (const el of document.querySelectorAll("[data-i]"))
  el.innerHTML = icon(el.dataset.i) + el.textContent;
initLanguage(state);
const reason = (e) =>
  e?.name === "NotAllowedError"
    ? "Access denied. Check Windows permissions."
    : ["OverconstrainedError", "NotFoundError"].includes(e?.name)
      ? "Device or format unavailable. Check settings."
      : e?.name === "NotReadableError"
        ? "Device is in use or unavailable."
        : e?.message?.slice(0, 180) || "Action failed.";
const message = (e) => toast(reason(e));
// Why the last session failed or ended. Stays on screen until the next start.
const fail = (title, text) => (trouble = { title, text });
const noDevice = [
  "No microphone found",
  "Connect one, or choose another in settings.",
];
const micTrouble = {
  NotAllowedError: [
    "Orbit can’t use the microphone",
    "Allow it in Windows: Settings, Privacy & security, Microphone.",
  ],
  NotFoundError: noDevice,
  OverconstrainedError: noDevice,
  NotReadableError: [
    "The microphone is busy",
    "Close the program that is using it and try again.",
  ],
};
async function permission(kind, device, again = false) {
  const result = await api.permission(kind, device, again);
  if (result?.error) toast(result.error);
  return result === true;
}
state.redraw = render;
const panels = settings(state, save);
let mobile = cfg.mode === "auto" ? !state.hasKey : cfg.mode === "phone";
const phone = phoneMode({
  pick,
  render,
  restore: () => {
    if (compact) action("compact").catch(message);
  },
});
async function mode(next) {
  if (!$("settings").hidden) panels.close();
  if (next === mobile || phone.active || call || waiting || compact) return;
  mobile = next;
  render();
  await save({ ...cfg, mode: mobile ? "phone" : "api" }, true);
}
$("phoneMode").onclick = () => mode(true);
$("apiMode").onclick = () => mode(false);
async function deviceName(kind, id) {
  if (!id) return "System default";
  return (
    (await navigator.mediaDevices.enumerateDevices()).find(
      (d) => d.deviceId === id && d.kind === kind,
    )?.label || "Saved device"
  );
}
function populate() {
  $("profile").replaceChildren(
    ...cfg.profiles.map(
      (p, i) =>
        new Option(
          state.presets.some((x) => x.name === p.name) ? t(p.name) : p.name,
          i,
        ),
    ),
  );
  $("profile").value = cfg.selected;
  const p = cfg.profiles[cfg.selected],
    preset = state.presets.find((x) => x.name === p.name);
  $("aboutText").textContent =
    preset?.prompt === p.prompt
      ? t(summaries[p.name])
      : t("Initiative") + ": " + t(p.initiative);
  $("model").textContent =
    t("Voice") + " " + state.voices[p.voice].split(" · ")[0];
  // Four keys fit. With more profiles, the last key opens the full list.
  const names = [...$("profile").options].map((o) => o.textContent);
  const many = names.length > 4;
  const keys = names.map((_, i) => i).slice(0, many ? 3 : 4);
  if (many && cfg.selected > 2) keys[2] = cfg.selected;
  $("more").hidden = !many;
  $("profiles").replaceChildren(
    ...keys.map((i) => {
      const b = document.createElement("button"),
        name = document.createElement("span");
      name.textContent = b.title = names[i];
      b.className = "k" + (i === cfg.selected ? " on" : "");
      b.setAttribute("aria-pressed", String(i === cfg.selected));
      b.append(name);
      b.onclick = () => save({ ...cfg, selected: i }, true);
      return b;
    }),
    $("more"),
  );
}
const summaries = {
  Gaming: "Short comments, no spoilers.",
  Programming: "Reads errors carefully and explains one step at a time.",
  Learning: "Uses examples from your screen and gives you time to think.",
  Casual: "Easy conversation that follows your interests.",
};
// Time, cost and the cap closest to its limit.
function readout() {
  const u = state.usage,
    today = u?.totalToday ?? state.today,
    spent = u?.spent || 0;
  const clock = time(u?.seconds);
  // After the call these numbers stay, marked as the last session.
  const past = !call && !!u;
  $("duration").parentElement.classList.toggle("past", past);
  $("duration").textContent = clock;
  $("miniTime").textContent = (past ? t("Last session") + "  " : "") + clock;
  $("cost").textContent = $("miniCost").textContent = money(spent, 2);
  for (const id of ["duration", "cost"])
    $(id).classList.toggle("long", clock.length > 5 || spent >= 100);
  $("today").textContent = money(today, 2);
  const cap = [
    [spent, cfg.sessionLimit, "limit"],
    [today, cfg.dayLimit, "daily limit"],
  ]
    .filter((x) => x[1] > 0)
    .sort((a, b) => b[0] / b[1] - a[0] / a[1])[0];
  $("gauge").hidden = !cap;
  $("costs").textContent = cap
    ? t(cap[2]) + " " + money(cap[1], 2)
    : t("No spending limit");
  if (cap) {
    const warn = cfg.warnings.split(",").map(Number);
    $("gauge").style.setProperty(
      "--p",
      Math.min(100, (cap[0] / cap[1]) * 100) + "%",
    );
    $("gauge").style.setProperty("--w", Math.max(...warn) + "%");
  }
  const { audio, video, standby } = state.rates;
  $("rate").textContent =
    money(
      call?.standby ? standby : audio + (call?.vision?.output ? video : 0),
      2,
    ) + t(" per minute");
}
async function save(next, quiet = false) {
  const was = cfg;
  const saved = await api.save(next);
  if (saved.error) {
    toast(saved.error);
    return false;
  }
  cfg = state.prefs = saved.prefs;
  if (state.language !== saved.language) {
    state.language = saved.language;
    setLanguage(saved.language);
    lastFlags = "";
  }
  populate();
  if (saved.registerFailures?.length)
    toast(
      "Shortcut in use or unavailable: " + saved.registerFailures.join(", "),
    );
  else if (!quiet)
    toast(
      call
        ? "Saved. Voice, profile and economy apply next session."
        : "Preferences saved.",
    );
  const c = call;
  try {
    if (
      c?.ready &&
      !c.closing &&
      (was.mic !== cfg.mic ||
        was.speaker !== cfg.speaker ||
        was.camera !== cfg.camera ||
        ["width", "fps", "position", "size", "mirror", "preview"].some(
          (k) => was[k] !== cfg[k],
        ))
    ) {
      if (was.speaker !== cfg.speaker) await audio.setSinkId(cfg.speaker);
      if (was.mic !== cfg.mic) await switchMic(c);
      if (c !== call || c.closing) return true;
      if (c.vision.camera && was.camera !== cfg.camera)
        await share("camera", true);
      if (c !== call || c.closing) return true;
      if (was.width !== cfg.width || was.fps !== cfg.fps) {
        for (const v of [c.vision.camera, c.vision.screen])
          await v?.srcObject?.getVideoTracks()[0]?.applyConstraints({
            width: { ideal: cfg.width, max: cfg.width },
            frameRate: { ideal: cfg.fps, max: cfg.fps },
          });
      }
      await refresh(c);
    }
  } catch (e) {
    message(e);
  }
  render();
  return true;
}
function render() {
  const sharing = phone.sharing;
  $("phonePanel").hidden = !mobile;
  $("apiPanel").hidden = mobile;
  $("phoneMode").disabled = !!call || waiting;
  $("apiMode").disabled = phone.active;
  $("compact").hidden = mobile && !sharing && !compact;
  for (const [id, on] of [
    ["phoneMode", mobile],
    ["apiMode", !mobile],
  ]) {
    $(id).classList.toggle("selected", on);
    $(id).setAttribute("aria-pressed", String(on));
  }
  // The window shows this mode in compact too, where there is no time or cost.
  if (mobile) {
    $("miniTime").textContent = "Orbit";
    $("miniCost").textContent = "";
    phone.paint();
  } else readout();
  const c = call,
    ready = !!c?.ready && !c.closing;
  const hasVideo = ready && c.video?.currentDirection === "sendonly";
  const v = c?.vision;
  const flags = {
    mic: !!c?.stream?.active && !c.paused && !c.muted && !c.closing,
    micOpen: !!c?.stream?.active,
    screen: sharing || !!v?.screen,
    camera: !!v?.camera,
    sending: sharing || (!!v?.output && !c?.closing),
  };
  if (JSON.stringify(flags) !== lastFlags) {
    lastFlags = JSON.stringify(flags);
    api.flags(flags);
  }
  const status = c?.closing
    ? "Ending"
    : !c
      ? retry
        ? "Disconnected"
        : "Offline"
      : !ready
        ? "Connecting"
        : c.recover
          ? "Reconnecting"
          : c.paused
            ? "Local pause"
            : c.standby
              ? "Standby"
              : c.tasks
                ? "Thinking"
                : state.stats?.output > 0.016
                  ? "Speaking"
                  : c.muted
                    ? "Muted"
                    : "Listening";
  state.status = t(status);
  $("topStatus").hidden = !c;
  $("quickEnd").hidden = !c || c.closing;
  $("topStatus").textContent = [
    status,
    flags.mic ? "Mic on" : flags.micOpen ? "Mic off" : "",
    flags.screen ? "Screen" : "",
    flags.camera ? "Camera" : "",
  ]
    .filter(Boolean)
    .map(t)
    .join(" · ");
  $("state").textContent = t(status);
  $("state").classList.toggle("live", ready);
  if (mobile) {
    $("topStatus").hidden = !phone.active;
    $("quickEnd").hidden = !phone.active;
    $("topStatus").textContent = t(
      sharing ? "Sharing with phone" : "Connecting phone",
    );
    state.status = $("topStatus").textContent;
  }
  $("safe").hidden = mobile || state.hasKey;
  $("profile").disabled = !!c;
  label(
    "economy",
    "leaf",
    (c ? c.eco : cfg.eco) ? "Economy on" : "Economy off",
  );
  // With video on the glass, the text comes back only when there is news.
  const picture = !!$("preview").srcObject,
    news = ready && !!(c.recover || c.silenced || c.muted);
  $("preview").hidden = !picture;
  $("art").hidden = picture && !news;
  $("art").classList.toggle("over", picture);
  const [headline, hint] = !c
    ? retry
      ? [
          "Connection ended",
          rows.length
            ? "Reconnect to continue from the recent text. To start fresh, clear the conversation."
            : "Press Reconnect to try again.",
        ]
      : trouble
        ? [trouble.title, trouble.text]
        : state.hasKey
          ? [
              "Choose a profile and start talking",
              "Your screen is sent only if you choose a window.",
            ]
          : [
              "To talk on the PC, add your OpenAI key",
              "The API is billed separately from ChatGPT. Phone needs no key.",
            ]
    : c.closing
      ? c.interrupted
        ? [
            "The connection dropped",
            "Closing this session so you can reconnect.",
          ]
        : ["Finishing session", "Waiting for final usage."]
      : !ready
        ? ["Connecting…", "Setting up encrypted media."]
        : c.recover
          ? ["The connection dropped", "Trying to get it back. Hold on."]
          : c.paused
            ? [
                "Paused. Billing\u00a0continues",
                "Orbit can’t hear or see. To stop paying, press End.",
              ]
            : c.standby
              ? [
                  "Waiting for speech",
                  "Speak to wake. Video sending is suspended.",
                ]
              : c.silenced
                ? [
                    "Playback interrupted",
                    "Speak to continue, or press Listen.",
                  ]
                : c.tasks
                  ? ["Orbit is thinking", "You can keep talking."]
                  : c.muted
                    ? [
                        "Your microphone is off",
                        "Orbit can’t hear you. Press Microphone to talk.",
                      ]
                    : flags.sending
                      ? [
                          "Video sharing is on",
                          "Preview hidden in Video settings.",
                        ]
                      : [
                          "Orbit isn’t seeing anything",
                          "Press Screen to choose a window.",
                        ];
  $("headline").textContent = notice(headline);
  $("hint").textContent = notice(hint);
  caption(news || !ready || c.paused || c.standby);
  $("start").disabled = waiting || !!c?.closing;
  label(
    "start",
    c ? "phone-off" : retry ? "refresh-cw" : state.hasKey ? "mic" : "key-round",
    c
      ? c.closing
        ? "Ending…"
        : "End"
      : retry
        ? "Reconnect"
        : state.hasKey
          ? "Start session"
          : "Add API key",
  );
  $("start").classList.toggle("stop", !!c);
  $("start").classList.toggle("go", !c);
  $("pad").className = "pad " + (c ? "live" : "idle");
  for (const k of ["mute", "pause"]) $(k).disabled = !ready;
  $("interrupt").disabled = !ready || c.paused;
  const picking = listing || $("picker").open;
  for (const k of ["screen", "camera", "change"])
    $(k).disabled =
      !hasVideo || c.paused || (c.busy && !(picking && k !== "camera"));
  // A lit key means that source is being sent. Held sources keep a faint light.
  for (const [k, on] of [
    ["mute", ready && flags.micOpen && !c.muted],
    ["camera", flags.camera],
    ["screen", flags.screen],
    ["pause", !!c?.paused],
  ]) {
    $(k).classList.toggle("on", on);
    $(k).setAttribute("aria-pressed", String(on));
  }
  for (const k of ["camera", "screen"])
    $(k).classList.toggle("held", !flags.sending);
  $("mute").classList.toggle("held", !flags.mic);
  $("screen").classList.toggle("picking", picking);
  label("mute", c?.muted ? "mic-off" : "mic", "Microphone");
  label("pause", c?.paused ? "play" : "pause", c?.paused ? "Resume" : "Pause");
  label(
    "interrupt",
    c?.silenced ? "volume-2" : "volume-x",
    c?.silenced ? "Listen" : "Interrupt",
  );
  $("lampYou").classList.toggle("on", ready && flags.mic);
  $("lampSee").classList.toggle("on", ready && flags.sending);
  $("change").hidden = !flags.screen || mobile;
  const source = c?.source || t("Screen");
  $("change").firstElementChild.textContent = source;
  $("change").title = t("Switch source") + " · " + source;
  $("seen").textContent = flags.camera && !flags.screen ? t("camera") : "";
  if (metersVisible() && ready && !c.paused) {
    if (!c.frame) c.frame = requestAnimationFrame((t) => animateVoice(c, t));
  } else {
    drawMeters();
    orbitLamp(c, false);
  }
  panels.live();
}
// The compact window has room for one line of talk, or for what needs attention.
function caption(status) {
  const box = $("caption");
  box.classList.toggle("status", !!status);
  if (status) {
    const b = document.createElement("b"),
      s = document.createElement("span");
    b.textContent = $("headline").textContent;
    s.textContent = $("hint").textContent;
    box.replaceChildren(b, s);
    return;
  }
  const recent = rows.toSorted((a, b) => (b.seen || 0) - (a.seen || 0));
  // When both talk at once, Orbit's words win.
  const row =
    recent.find(
      (r) => r.role !== "user" && performance.now() - r.seen < 2500,
    ) || recent[0];
  const last =
    row?.text
      .trim()
      .split(/(?<=[.?!…])\s+/)
      .at(-1) || "";
  const line = document.createElement("div");
  line.textContent =
    last && row.role === "user" ? t("You") + ": " + last : last;
  box.replaceChildren(line);
}
// One light for what Orbit does: it can think and speak at the same time.
function orbitLamp(c, speaking) {
  const lamp = $("lampOrbit"),
    thinking = !speaking && !!c?.ready && !c.closing && !c.paused && !!c.tasks;
  lamp.classList.toggle("on", speaking || thinking);
  lamp.classList.toggle("think", thinking);
  lamp.firstElementChild.textContent = t(thinking ? "Thinking" : "Speaking");
}
function metersVisible() {
  return !mobile && !state.hidden && !$("studio").hidden;
}
function animateVoice(c, t) {
  c.frame = 0;
  if (c !== call || c.closing || c.paused || !metersVisible()) return;
  c.frame = requestAnimationFrame((now) => animateVoice(c, now));
  const dt = Math.min(80, t - (c.lastFrame ?? t - 34));
  if (dt < 30) return;
  c.lastFrame = t;
  const levels = [
    c.muted ? 0 : (c.micMonitor?.level() ?? state.stats?.input ?? 0),
    c.silenced ? 0 : (c.monitor?.level() ?? state.stats?.output ?? 0),
  ];
  c.envelope = levels.map((level, i) => {
    const target = Math.min(1, Math.max(0, level - 0.004) * 8),
      prev = c.envelope?.[i] ?? 0;
    const next =
      prev + (target - prev) * (1 - Math.exp(-dt / (target > prev ? 42 : 160)));
    return next < 0.001 ? 0 : next;
  });
  drawMeters(...c.envelope);
  // Short gaps between words do not turn the light off.
  if (levels[1] > 0.012) c.spoke = t;
  orbitLamp(c, t - (c.spoke ?? -1e4) < 600);
}
function setMic(c, s) {
  c.stream = s;
  c.micMonitor?.close();
  c.micMonitor = null;
  try {
    c.micMonitor = monitorOutput(s);
  } catch {
    /* Fall back to WebRTC levels. */
  }
  const track = s.getAudioTracks()[0];
  track.enabled = !c.muted && !c.paused;
  track.onended = () => {
    if (c === call && c.stream === s) {
      fail("Conversation ended", "Microphone disconnected. Session ended.");
      end();
    }
  };
}
async function switchMic(c) {
  if (
    !(await permission("microphone", await deviceName("audioinput", cfg.mic)))
  )
    return;
  if (c !== call || c.closing) return;
  const next = await microphone(cfg.mic);
  if (c !== call || c.closing) {
    stopStream(next);
    return;
  }
  const old = c.stream;
  try {
    next.getAudioTracks()[0].enabled = !c.muted && !c.paused;
    await c.sender.replaceTrack(next.getAudioTracks()[0]);
    if (c !== call || c.closing) return stopStream(next);
    setMic(c, next);
    stopStream(old);
  } catch (e) {
    stopStream(next);
    throw e;
  }
}
async function start(again = false) {
  if (mobile || waiting || call) return;
  if (!state.hasKey) {
    const res = await api.credential("save");
    if (res.error) return toast(res.error);
    state.hasKey = res.hasKey;
    render();
    return;
  }
  waiting = true;
  trouble = null;
  render();
  try {
    if (
      !(await permission(
        "prepare",
        await deviceName("audioinput", cfg.mic),
        again,
      ))
    )
      return;
    if (!again) {
      rows = [];
      $("feed").replaceChildren();
      if (state.usage) state.today = state.usage.totalToday;
      state.usage = null;
    }
    retry = false;
    const c = (call = {
      voice: cfg.profiles[cfg.selected].voice,
      eco: cfg.eco,
      standby: false,
      muted: false,
      paused: false,
      ready: false,
      tasks: 0,
    });
    render();
    c.timeout = setTimeout(() => {
      if (call === c) {
        fail("Couldn’t start", "Connection timed out.");
        end();
      }
    }, 55000);
    try {
      const stream = await microphone(cfg.mic);
      if (c !== call || c.closing) return stopStream(stream);
      setMic(c, stream);
      render();
      if (cfg.speaker || audio.sinkId) await audio.setSinkId(cfg.speaker);
      if (c !== call || c.closing) return;
      const peer = (c.peer = new RTCPeerConnection());
      Object.assign(
        c,
        negotiate(peer, stream, audio, (event) => receive(c, event)),
      );
      c.vision = new Vision(c.video?.sender, $("preview"), (kind) => {
        toast(kind + " capture stopped.");
        refresh(c, true).catch(message);
      });
      peer.onconnectionstatechange = () => {
        if (c !== call || c.closing) return;
        const s = peer.connectionState;
        if (s === "failed") return disconnect(c);
        if (s === "disconnected" && !c.recover)
          c.recover = setTimeout(() => disconnect(c), 10000);
        if (s === "connected") {
          clearTimeout(c.recover);
          c.recover = null;
        }
        render();
      };
      c.events.onclose = () => {
        if (c === call && c.ready && !c.closing) disconnect(c);
      };
      await peer.setLocalDescription(await peer.createOffer());
      await gatherIce(peer);
      if (c !== call || c.closing) return;
      const result = await api.start(
        peer.localDescription.sdp,
        rows.slice(-12).map(({ role, text }) => ({ role, text })),
        again,
      );
      if (result?.error) throw Error(result.error);
    } catch (e) {
      if (c === call && !c.closing) {
        fail(
          ...((!c.stream && micTrouble[e?.name]) || [
            "Couldn’t start",
            reason(e),
          ]),
        );
        await end();
      }
    }
  } finally {
    waiting = false;
    render();
  }
}
function receive(c, e) {
  if (c !== call || c.closing) return;
  if (e.type === "session.started") {
    clearTimeout(c.timeout);
    c.ready = true;
    if (c.video?.currentDirection !== "sendonly")
      toast("Video unavailable. Voice remains connected.");
    c.sample = setInterval(async () => {
      if (c.busySample || c.closing || (state.hidden && !c.silenced)) return;
      c.busySample = true;
      try {
        const s = await stats(c.peer);
        if (c === call && !c.closing) {
          if (!c.monitor && audio.srcObject?.active)
            c.monitor = monitorOutput(audio.srcObject);
          if (c.monitor) s.output = Math.max(s.output, c.monitor.level());
          state.stats = s;
          if (c.silenced && c.heardNewInput && s.output < 0.012) {
            c.silenced = false;
            audio.muted = c.paused;
          }
          render();
        }
      } catch {
      } finally {
        c.busySample = false;
      }
    }, 400);
    render();
  } else if (e.type === "error") {
    toast("Live rejected a command. Check your session configuration.");
    if (!c.ready) end();
  } else if (e.type === "audio.blocked") {
    c.silenced = true;
    render();
    toast("Select Listen to enable playback.");
  }
}
function disconnect(c) {
  if (c !== call || c.closing) return;
  c.interrupted = true;
  end(true);
}
function release(c) {
  c.closing = true;
  clearTimeout(c.timeout);
  clearTimeout(c.recover);
  clearInterval(c.sample);
  cancelAnimationFrame(c.frame);
  c.micMonitor?.close();
  c.micMonitor = null;
  c.monitor?.close();
  c.monitor = null;
  c.vision?.close();
  stopStream(c.stream);
  audio.muted = true;
  audio.pause();
  audio.srcObject = null;
  if ($("picker").open) $("picker").close();
  render();
}
function finish(c, outcome = {}) {
  if (c !== call) return;
  release(c);
  c.events?.close();
  c.peer?.close();
  call = null;
  audio.muted = false;
  state.stats = null;
  retry =
    !!(
      c.interrupted || ["expired", "connection_lost"].includes(outcome.reason)
    ) && !!outcome.confirmed;
  populate();
  if (outcome.message) {
    if (retry || trouble) toast(outcome.message);
    else fail("Conversation ended", outcome.message);
  }
  render();
}
async function end(network = false) {
  const c = call;
  if (!c || c.closing) return;
  if (!network) c.interrupted = false;
  release(c);
  try {
    const outcome = await api.end();
    if (c === call) finish(c, outcome);
  } catch {
    finish(c, { message: "Final usage could not be confirmed." });
  }
}
async function refresh(c, announce = false) {
  if (c !== call || c.closing || !c.vision) return;
  try {
    await c.vision.refresh(cfg, c.paused || c.standby);
    if (c !== call || c.closing) return;
    if (announce && !c.standby && !c.paused)
      reportCamera(c.events, !!c.vision.screen, !!c.vision.camera);
  } finally {
    render();
  }
}
async function pick() {
  const owner = mobile ? phone.id : call;
  // Thumbnails can take a second. The key goes down right away.
  listing = true;
  render();
  const sources = await api.sources().finally(() => (listing = false));
  if (!owner || owner !== (mobile ? phone.id : call)) return;
  if (!sources?.length) {
    toast("No shareable displays or windows.");
    return;
  }
  const box = $("picker");
  box.querySelector("p").textContent = t(
    mobile
      ? "The selected window or display goes to your phone without audio. Hide private content first."
      : "Only the selected window or display will be sent to OpenAI. System audio is excluded.",
  );
  // A window shows less than a whole display, so windows come first.
  const display = (s) => s.id.startsWith("screen:");
  sources.sort((a, b) => display(a) - display(b));
  const single = sources.filter(display).length === 1;
  let shown = 0;
  // The list takes the place of the picture: same spot, no extra window.
  (compact ? $("studio") : $(mobile ? "linkStage" : "stage")).append(box);
  return new Promise((resolve) => {
    pickResolve = resolve;
    $("options").replaceChildren(
      ...sources.map((s) => {
        const b = document.createElement("button"),
          view = document.createElement("span"),
          name = document.createElement("b");
        name.textContent = display(s)
          ? (isPt() ? "Tela inteira" : "Full display") +
            (single ? "" : " " + ++shown)
          : s.name;
        b.title = s.name;
        if (s.image) {
          const img = document.createElement("img");
          img.src = s.image;
          img.alt = "";
          view.append(img);
        } else view.innerHTML = icon("monitor");
        b.append(view, name);
        b.onclick = () => {
          resolve({ id: s.id, name: name.textContent });
          box.close();
        };
        return b;
      }),
    );
    box.show();
    box.focus();
    $("options").scrollTop = 0;
    render();
  });
}
async function share(kind, replace = false) {
  const c = call;
  if (
    !c?.ready ||
    c.closing ||
    c.paused ||
    c.busy ||
    c.video?.currentDirection !== "sendonly"
  )
    return;
  c.busy = true;
  render();
  let name;
  try {
    if (c.vision[kind] && !replace) c.vision.remove(kind);
    else {
      if (kind === "camera") {
        if (
          !(await permission(
            "camera",
            await deviceName("videoinput", cfg.camera),
          ))
        )
          return;
      } else {
        const choice = await pick();
        if (!choice || !(await api.choose(choice.id))) return;
        name = choice.name;
      }
      if (c !== call || c.closing || c.paused) return;
      const s = await source(kind, cfg);
      if (c !== call || c.closing || c.paused) return stopStream(s);
      await c.vision.set(kind, s);
      if (name) c.source = name;
    }
    await refresh(c, true);
  } catch (e) {
    message(e);
  } finally {
    c.busy = false;
    render();
  }
}
async function togglePause() {
  const c = call;
  if (!c?.ready || c.closing) return;
  if (c.paused && !(await permission("resume"))) return;
  if (c !== call || c.closing) return;
  c.paused = !c.paused;
  c.stream.getAudioTracks()[0].enabled = !c.paused && !c.muted;
  audio.muted = c.paused || !!c.silenced;
  await refresh(c, true);
}
function interrupt() {
  const c = call;
  if (!c?.ready || c.closing) return;
  c.silenced = !c.silenced;
  c.heardNewInput = false;
  audio.muted = c.silenced || c.paused;
  if (c.silenced) {
    if (!c.standby)
      instruction(
        c.events,
        "Stop your current reply immediately. Wait silently for the next user utterance. Do not acknowledge this instruction.",
      );
  } else
    // Ending the session right after this also rejects play().
    audio.play().catch((e) => e.name !== "AbortError" && message(e));
  render();
}
async function action(k) {
  if (k === "compact") {
    if (mobile && !phone.sharing && !compact) return;
    if ($("picker").open) $("picker").close();
    if (!$("settings").hidden) panels.close();
    compact = await api.window("compact");
    document.body.classList.toggle("compact", compact);
    label("compact", compact ? "maximize-2" : "minimize-2");
    render();
    return;
  }
  if (["hide", "min", "quit"].includes(k)) return api.window(k);
  if (mobile) {
    if (k === "end" || (k === "screen" && phone.sharing)) return phone.stop();
    if (k === "start" && !phone.active && !$("studio").hidden && !compact)
      return phone.begin();
    return;
  }
  // Pressing Screen again closes the list.
  if (["screen", "change"].includes(k) && $("picker").open)
    return $("picker").close();
  if (k === "end") return end();
  if (k === "start") return call ? end() : start(retry);
  if (k === "camera" || k === "screen") return share(k);
  if (k === "change") return share("screen", true);
  if (k === "interrupt") return interrupt();
  if (k === "pause") return togglePause();
  if (k === "mute" && call?.ready && !call.closing) {
    call.muted = !call.muted;
    call.stream.getAudioTracks()[0].enabled = !call.muted && !call.paused;
    render();
  }
}
api.listen(async (kind, data) => {
  const c = call;
  try {
    if (kind === "action") return await action(data);
    if (kind === "phone") return await phone.event(data);
    if (kind === "visibility") {
      state.hidden = !data;
      if (data) render();
      return;
    }
    if (kind === "problem" && c) release(c);
    if (kind === "problem") {
      fail("Conversation ended", data);
      return render();
    }
    if (kind === "warning") return toast(data);
    if (kind === "usage") {
      state.usage = data;
      if (!mobile) readout();
      panels.live();
      return;
    }
    if (!c) return;
    if (kind === "closed") return finish(c, data);
    if (["lost", "shutdown", "budgetStop"].includes(kind)) {
      if (kind === "lost") c.interrupted = true;
      if (kind === "budgetStop")
        fail("Budget reached", "Raise the limit in settings to keep talking.");
      release(c);
      return;
    }
    if (c.closing) return;
    if (kind === "answer")
      await c.peer.setRemoteDescription({ type: "answer", sdp: data });
    if (kind === "fragment") {
      updateTranscript(rows, data);
      if (data.role === "user") c.heardNewInput = true;
      render();
    }
    if (kind === "standby" && c.standby !== data) {
      c.standby = data;
      await refresh(c, !!(c.vision?.screen || c.vision?.camera));
    }
    if (kind === "tasks") {
      c.tasks = data;
      render();
    }
  } catch (e) {
    message(e);
    if (kind === "answer") end();
  }
});
$("quickEnd").onclick = () => action("end").catch(message);
$("cancel").onclick = () => $("picker").close();
$("picker").onclose = () => {
  pickResolve?.();
  render();
};
$("picker").onkeydown = (e) => {
  if (e.key === "Escape") $("picker").close();
};
$("feed").onscroll = () =>
  $("feed").classList.toggle("cut", $("feed").scrollTop > 4);
$("clear").onclick = () => {
  rows = [];
  $("feed").replaceChildren();
  retry = false;
  trouble = null;
  render();
};
$("message").onclick = () => ($("message").hidden = true);
$("edit").onclick = () => panels.open("Assistant");
$("costs").onclick = () => panels.open("Budget");
$("economy").onclick = () => panels.open("General");
$("profile").onchange = () =>
  save({ ...cfg, selected: +$("profile").value }, true);
for (const key of [
  "compact",
  "hide",
  "min",
  "quit",
  "start",
  "mute",
  "camera",
  "screen",
  "change",
  "interrupt",
  "pause",
])
  $(key).onclick = () => action(key).catch(message);
window.addEventListener("beforeunload", () => {
  if (phone.active) phone.stop();
  if (call) {
    release(call);
    call.peer?.close();
  }
});
populate();
render();
if (state.registerFailures.length)
  toast("Unavailable shortcuts: " + state.registerFailures.join(", "));
