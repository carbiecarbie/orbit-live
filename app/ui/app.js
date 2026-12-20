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
  drawWave,
  updateTranscript,
  indicators,
  toast,
} from "./view.js";
import { settings } from "./settings.js";
import { t, initLanguage, setLanguage, isPt } from "./locale.js";
const api = window.orbit;
const state = await api.load();
let cfg = state.prefs,
  call,
  rows = [],
  compact = false,
  retry = false,
  waiting = false,
  lastFlags = "",
  pickResolve;
const audio = $("audio");
for (const el of document.querySelectorAll("[data-i]"))
  el.innerHTML = icon(el.dataset.i) + el.textContent;
initLanguage(state);
const message = (e) =>
  toast(
    e?.name === "NotAllowedError"
      ? "Access denied. Check Windows permissions."
      : e?.name === "OverconstrainedError"
        ? "Device or format unavailable. Check settings."
        : e?.name === "NotReadableError"
          ? "Device is in use or unavailable."
          : e?.message?.slice(0, 180) || "Action failed.",
  );
async function permission(kind, device, again = false) {
  const result = await api.permission(kind, device, again);
  if (result?.error) toast(result.error);
  return result === true;
}
state.redraw = render;
const panels = settings(state, save);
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
  $("model").textContent =
    "GPT-Live-1.2  ·  " +
    state.voices[call?.voice || cfg.profiles[cfg.selected].voice].split(
      " · ",
    )[0];
}
async function save(next) {
  const was = cfg;
  const saved = await api.save(next);
  if (saved.error) {
    toast(saved.error);
    return false;
  }
  cfg = state.prefs = saved.prefs;
  if (was.locale !== cfg.locale) {
    setLanguage(cfg.locale);
    lastFlags = "";
  }
  populate();
  if (saved.registerFailures?.length)
    toast(
      "Shortcut in use or unavailable: " + saved.registerFailures.join(", "),
    );
  else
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
  const c = call,
    ready = !!c?.ready && !c.closing;
  const hasVideo = ready && c.video?.currentDirection === "sendonly";
  const v = c?.vision;
  const flags = {
    mic: !!c?.stream?.active && !c.paused && !c.muted && !c.closing,
    micOpen: !!c?.stream?.active,
    screen: !!v?.screen,
    camera: !!v?.camera,
    sending: !!v?.output && !c?.closing,
  };
  if (JSON.stringify(flags) !== lastFlags) {
    lastFlags = JSON.stringify(flags);
    api.flags(flags);
    indicators(flags);
  }
  $("mute").style.setProperty(
    "--level",
    Math.min(100, (state.stats?.input || 0) * 630) + "%",
  );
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
                ? "Reasoning"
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
  $("safe").classList.toggle("missing", !state.hasKey);
  $("profile").disabled = !!c;
  $("economy").classList.toggle("on", c ? c.eco : cfg.eco);
  $("art").hidden = !!$("preview").srcObject;
  $("preview").hidden = !$("art").hidden;
  $("headline").textContent = !c
    ? retry
      ? "Connection ended"
      : state.hasKey
        ? "Ready when you are"
        : "Set up Orbit Live"
    : c.closing
      ? "Finishing session"
      : !ready
        ? "Connecting…"
        : c.paused
          ? "Paused locally"
          : c.standby
            ? "Waiting for speech"
            : c.silenced
              ? "Playback interrupted"
              : c.tasks
                ? "Working on your request"
                : flags.sending
                  ? "Video sharing is on"
                  : c.muted
                    ? "Microphone muted"
                    : "Voice connected";
  $("hint").textContent = !c
    ? retry
      ? "Reconnect with recent text or start fresh."
      : state.hasKey
        ? "Start with voice. Share video anytime."
        : "Add your OpenAI API key to start talking."
    : c.closing
      ? "Waiting for final usage."
      : !ready
        ? "Setting up encrypted media."
        : c.paused
          ? "Capture is held. Billing continues."
          : c.standby
            ? "Speak to wake. Video sending is suspended."
            : c.silenced
              ? "Speak to continue or restore playback."
              : flags.sending
                ? "Preview hidden in Video settings."
                : "Turn on your camera or share a screen.";
  for (const key of ["headline", "hint"])
    $(key).textContent = t($(key).textContent);
  $("start").disabled = waiting || !!c?.closing;
  label(
    "start",
    c
      ? "phone-off"
      : retry
        ? "refresh-cw"
        : state.hasKey
          ? "play"
          : "key-round",
    c
      ? c.closing
        ? "Ending…"
        : "End session"
      : retry
        ? "Reconnect"
        : state.hasKey
          ? "Start session"
          : "Add API key",
  );
  $("start").classList.toggle("end", !!c);
  for (const k of ["mute", "pause", "interrupt"]) $(k).disabled = !ready;
  for (const k of ["screen", "camera", "change"])
    $(k).disabled = !hasVideo || c.paused || c.busy;
  $("change").hidden = !flags.screen;
  $("mute").classList.toggle("danger", !!c?.muted);
  $("mute").classList.toggle("on", flags.mic);
  $("pause").classList.toggle("on", !!c?.paused);
  $("camera").classList.toggle("on", flags.camera);
  $("screen").classList.toggle("on", flags.screen);
  label("mute", c?.muted ? "mic-off" : "mic", c?.muted ? "Unmute" : "Mic");
  label("pause", c?.paused ? "play" : "pause", c?.paused ? "Resume" : "Pause");
  label(
    "interrupt",
    c?.silenced ? "volume-2" : "square",
    c?.silenced ? "Listen" : "Interrupt",
  );
  label(
    "screen",
    flags.screen ? "screen-share-off" : "monitor-up",
    flags.screen ? "Stop" : "Share",
  );
  if (waveVisible()) {
    if (c?.ready && !c.closing && !c.paused) {
      if (!c.frame) c.frame = requestAnimationFrame((t) => animateVoice(c, t));
    } else drawWave();
  }
  panels.live();
}
function waveVisible() {
  return !state.hidden && !compact && !$("studio").hidden && !$("art").hidden;
}
function animateVoice(c, t) {
  c.frame = 0;
  if (c !== call || c.closing || c.paused || !waveVisible()) return;
  c.frame = requestAnimationFrame((now) => animateVoice(c, now));
  const dt = Math.min(80, t - (c.lastFrame ?? t - 17));
  if (dt < 15) return;
  c.lastFrame = t;
  const mic = c.muted ? 0 : (c.micMonitor?.level() ?? state.stats?.input ?? 0);
  const voice = c.silenced
    ? 0
    : (c.monitor?.level() ?? state.stats?.output ?? 0);
  const target = Math.min(1, Math.max(0, Math.max(mic, voice) - 0.004) * 8);
  const prev = c.envelope ?? 0;
  c.envelope =
    prev + (target - prev) * (1 - Math.exp(-dt / (target > prev ? 42 : 160)));
  if (c.envelope < 0.001) c.envelope = 0;
  if (c.envelope || prev || !c.drawn) drawWave(c.envelope);
  c.drawn = true;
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
      toast("Microphone disconnected. Session ended.");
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
  if (waiting || call) return;
  if (!state.hasKey) {
    const res = await api.credential("save");
    if (res.error) return toast(res.error);
    state.hasKey = res.hasKey;
    render();
    return;
  }
  waiting = true;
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
      state.usage = null;
      $("duration").textContent = "00:00";
      $("cost").textContent = "$0.0000";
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
        toast("Connection timed out.");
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
        message(e);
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
  toast("Network lost. Ending this connection before retry.");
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
  if (outcome.message) toast(outcome.message);
  if (retry)
    toast(
      "Session ended. Reconnect with recent text or clear the transcript for a fresh call.",
    );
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
  const sources = await api.sources();
  if (!sources?.length) {
    toast("No shareable displays or windows.");
    return;
  }
  const list = $("options");
  list.replaceChildren();
  return new Promise((resolve) => {
    pickResolve = resolve;
    for (const s of sources) {
      const b = document.createElement("button");
      b.textContent =
        (s.id.startsWith("screen:")
          ? isPt()
            ? "Tela  ·  "
            : "Display  ·  "
          : isPt()
            ? "Janela  ·  "
            : "Window  ·  ") + s.name;
      b.onclick = () => {
        resolve(s.id);
        $("picker").close();
      };
      list.append(b);
    }
    $("picker").showModal();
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
        const id = await pick();
        if (!id || !(await api.choose(id))) return;
      }
      if (c !== call || c.closing || c.paused) return;
      const s = await source(kind, cfg);
      if (c !== call || c.closing || c.paused) return stopStream(s);
      await c.vision.set(kind, s);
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
  if (c.paused)
    toast("Local pause. Devices stay open. The session remains billable.");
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
    toast(
      "Playback muted. Select Listen to restore. Backend work may continue.",
    );
  } else audio.play().catch(message);
  render();
}
async function action(k) {
  if (k === "compact") {
    panels.close();
    compact = await api.window("compact");
    document.body.classList.toggle("compact", compact);
    label("compact", compact ? "maximize-2" : "minimize-2");
    render();
    return;
  }
  if (["hide", "min", "quit"].includes(k)) return api.window(k);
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
    if (kind === "visibility") {
      state.hidden = !data;
      if (data) render();
      return;
    }
    if (kind === "problem" && c) release(c);
    if (kind === "warning" || kind === "problem") return toast(data);
    if (kind === "usage") {
      state.usage = data;
      $("duration").textContent = time(data.seconds);
      $("cost").textContent = money(data.spent);
      $("today").textContent = money(data.totalToday, 2);
      panels.live();
      return;
    }
    if (!c) return;
    if (kind === "closed") return finish(c, data);
    if (["lost", "shutdown", "budgetStop"].includes(kind)) {
      if (kind === "lost") c.interrupted = true;
      release(c);
      return;
    }
    if (c.closing) return;
    if (kind === "answer")
      await c.peer.setRemoteDescription({ type: "answer", sdp: data });
    if (kind === "fragment") {
      updateTranscript(rows, data);
      if (data.role === "user") c.heardNewInput = true;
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
$("quickEnd").onclick = () => end();
$("cancel").onclick = () => $("picker").close();
$("picker").onclose = () => pickResolve?.();
$("clear").onclick = () => {
  rows = [];
  $("feed").replaceChildren();
  retry = false;
  render();
};
$("message").onclick = () => ($("message").hidden = true);
$("edit").onclick = () => panels.open("Assistant");
$("costs").onclick = () => panels.open("Budget");
$("economy").onclick = () => panels.open("General");
$("profile").onchange = () => save({ ...cfg, selected: +$("profile").value });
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
window.addEventListener("resize", () => drawWave());
window.addEventListener("beforeunload", () => {
  if (call) {
    release(call);
    call.peer?.close();
  }
});
$("today").textContent = money(state.today, 2);
populate();
render();
if (state.registerFailures.length)
  toast("Unavailable shortcuts: " + state.registerFailures.join(", "));
