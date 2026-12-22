// Adapted from OpenAI examples/live/static/app.js. See OPENAI-LICENSE.txt.
export async function gatherIce(peer) {
  if (peer.iceGatheringState === "complete") return;
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      peer.removeEventListener("icegatheringstatechange", changed);
      reject(Error("ICE gathering timed out."));
    }, 10000);
    function changed() {
      if (peer.iceGatheringState === "complete") {
        clearTimeout(timeout);
        peer.removeEventListener("icegatheringstatechange", changed);
        resolve();
      }
    }
    peer.addEventListener("icegatheringstatechange", changed);
    changed();
  });
}
export function negotiate(peer, microphone, audio, receive) {
  const sender = peer.addTrack(microphone.getAudioTracks()[0], microphone);
  const codecs = RTCRtpSender.getCapabilities("video")?.codecs || [];
  const video = codecs.some((c) => c.mimeType.toLowerCase() === "video/h264")
    ? peer.addTransceiver("video", { direction: "sendonly" })
    : null;
  peer.addEventListener("track", (event) => {
    if (event.track.kind === "audio" && peer.signalingState !== "closed") {
      audio.srcObject = new MediaStream([event.track]);
      audio.play().catch(() => receive({ type: "audio.blocked" }));
    }
  });
  const events = peer.createDataChannel("oai-events");
  events.addEventListener("message", ({ data }) => {
    try {
      receive(JSON.parse(data));
    } catch {}
  });
  return { sender, video, events };
}
export function instruction(channel, content) {
  if (channel?.readyState !== "open") return false;
  try {
    channel.send(
      JSON.stringify({
        type: "session.instructions.append",
        event_id: crypto.randomUUID(),
        delegation_id: null,
        content,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
export function reportCamera(channel, screen, camera) {
  const source = screen
    ? camera
      ? "Screen with a webcam inset"
      : "Shared screen"
    : camera
      ? "Webcam"
      : "";
  return instruction(
    channel,
    (source
      ? source + " is live. Use fresh frames."
      : "No live video. Earlier images are history.") +
      " Do not announce this change.",
  );
}
export const stopStream = (s) => s?.getTracks().forEach((t) => t.stop());
export function microphone(id) {
  return navigator.mediaDevices.getUserMedia({
    audio: {
      ...(id ? { deviceId: { exact: id } } : {}),
      echoCancellation: true,
      autoGainControl: true,
      noiseSuppression: true,
    },
    video: false,
  });
}
export async function source(kind, cfg) {
  const size = {
    width: { ideal: cfg.width, max: cfg.width },
    frameRate: { ideal: cfg.fps, max: cfg.fps },
  };
  return kind === "screen"
    ? navigator.mediaDevices.getDisplayMedia({ video: size, audio: false })
    : navigator.mediaDevices.getUserMedia({
        video: {
          ...size,
          ...(cfg.camera ? { deviceId: { exact: cfg.camera } } : {}),
        },
        audio: false,
      });
}
function dispose(v) {
  if (!v) return;
  v.srcObject?.getTracks().forEach((t) => {
    t.onended = null;
    t.stop();
  });
  v.pause();
  v.srcObject = null;
}
export class Vision {
  constructor(sender, preview, changed) {
    this.sender = sender;
    this.preview = preview;
    this.changed = changed;
    this.queue = Promise.resolve();
    this.pending = new Set();
  }
  async set(kind, stream) {
    if (this.dead) {
      stopStream(stream);
      return;
    }
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.srcObject = stream;
    this.pending.add(v);
    const track = stream.getVideoTracks()[0];
    track.onended = () => {
      if (this[kind] === v) {
        this.remove(kind);
        this.changed(kind);
      } else dispose(v);
    };
    let id;
    try {
      await Promise.race([
        v.play(),
        new Promise((_, reject) => {
          id = setTimeout(() => reject(Error("No source frames.")), 6000);
        }),
      ]);
      if (this.dead || track.readyState === "ended")
        throw Error("Source unavailable.");
      dispose(this[kind]);
      this[kind] = v;
    } catch (e) {
      dispose(v);
      throw e;
    } finally {
      clearTimeout(id);
      this.pending.delete(v);
    }
  }
  remove(kind) {
    dispose(this[kind]);
    this[kind] = null;
  }
  refresh(cfg, suspended = false) {
    const apply = async () => {
      if (this.dead) return;
      this.clearComposite();
      const base = this.screen || this.camera;
      let track = null;
      if (!suspended && base) {
        const raw = base.srcObject.getVideoTracks()[0];
        if ((this.screen && this.camera) || (this.camera && cfg.mirror))
          track = this.mix(base, cfg);
        else track = raw;
        track.contentHint = this.screen ? "detail" : "motion";
      }
      try {
        await this.sender?.replaceTrack(track);
      } catch (e) {
        this.clearComposite();
        this.remove("screen");
        this.remove("camera");
        this.preview.srcObject = null;
        throw e;
      }
      if (this.dead) return;
      this.output = track;
      this.preview.srcObject =
        track && cfg.preview ? new MediaStream([track]) : null;
      if (this.preview.srcObject) this.preview.play().catch(() => {});
    };
    this.queue = this.queue.then(apply, apply);
    return this.queue;
  }
  mix(base, cfg) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true });
    const draw = () => {
      if (!base.videoWidth || !base.videoHeight) return;
      const w = Math.max(
          2,
          Math.floor(Math.min(cfg.width, base.videoWidth) / 2) * 2,
        ),
        h = Math.max(
          2,
          Math.round((w * base.videoHeight) / base.videoWidth / 2) * 2,
        );
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const image = (v, x, y, width, height, flip) => {
        ctx.save();
        ctx.translate(x + (flip ? width : 0), y);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(v, 0, 0, width, height);
        ctx.restore();
      };
      image(base, 0, 0, w, h, !this.screen && cfg.mirror);
      const cam = this.camera;
      if (this.screen && cam?.videoWidth) {
        const aspect = cam.videoWidth / cam.videoHeight,
          cw = Math.min((w * cfg.size) / 100, h * 0.8 * aspect),
          ch = cw / aspect;
        const m = Math.min(w, h) * 0.025,
          x = cfg.position.endsWith("right") ? w - m - cw : m,
          y = cfg.position.startsWith("Top") ? m : h - m - ch;
        ctx.strokeStyle = "#f6f3ea";
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, cw, ch);
        image(cam, x, y, cw, ch, cfg.mirror);
      }
    };
    draw();
    this.canvas = canvas;
    this.composite = canvas.captureStream(cfg.fps);
    this.timer = setInterval(draw, 1000 / cfg.fps);
    return this.composite.getVideoTracks()[0];
  }
  clearComposite() {
    clearInterval(this.timer);
    stopStream(this.composite);
    this.canvas = null;
    this.composite = null;
  }
  close() {
    this.dead = true;
    this.clearComposite();
    this.remove("camera");
    this.remove("screen");
    this.pending.forEach(dispose);
    this.output = null;
    this.preview.srcObject = null;
  }
}
// Reading the analyser does not route remote audio to a second output device.
export function monitorOutput(stream) {
  const ctx = new AudioContext(),
    src = ctx.createMediaStreamSource(stream),
    an = ctx.createAnalyser();
  an.fftSize = 1024;
  src.connect(an);
  ctx.resume().catch(() => {});
  const data = new Float32Array(an.fftSize);
  return {
    level() {
      an.getFloatTimeDomainData(data);
      let sum = 0;
      for (const x of data) sum += x * x;
      return Math.sqrt(sum / data.length);
    },
    close() {
      src.disconnect();
      an.disconnect();
      ctx.close().catch(() => {});
    },
  };
}
export async function stats(peer) {
  const s = { input: 0, output: 0, videoBytes: 0, fps: 0 };
  const rows = await peer.getStats();
  for (const v of rows.values()) {
    if (v.type === "media-source" && v.kind === "audio")
      s.input = v.audioLevel || 0;
    if (v.type === "inbound-rtp" && v.kind === "audio")
      s.output = v.audioLevel || 0;
    if (v.type === "outbound-rtp" && v.kind === "video") {
      s.videoBytes += v.bytesSent || 0;
      s.fps = v.framesPerSecond || 0;
      s.width = v.frameWidth;
      s.height = v.frameHeight;
      s.codec = rows.get(v.codecId)?.mimeType;
      s.encoder = v.encoderImplementation;
      s.frames = v.framesEncoded;
    }
    if (v.type === "candidate-pair" && v.nominated && v.state === "succeeded")
      s.rtt = v.currentRoundTripTime;
  }
  return s;
}
