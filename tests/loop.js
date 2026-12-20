import {
  negotiate,
  gatherIce,
  Vision,
  stats,
  stopStream,
} from "../app/ui/media.js";
const wait = (n) => new Promise((r) => setTimeout(r, n));
const assert = (b, m) => {
  if (!b) throw Error(m);
};
function pattern(a, b) {
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 720;
  const x = c.getContext("2d");
  function paint() {
    x.fillStyle = a;
    x.fillRect(0, 0, 640, 720);
    x.fillStyle = b;
    x.fillRect(640, 0, 640, 720);
    x.fillStyle = "white";
    x.fillRect((Date.now() / 10) % 1200, 15, 45, 65);
  }
  paint();
  const timer = setInterval(paint, 80);
  return { stream: c.captureStream(10), stop: () => clearInterval(timer) };
}
window.run = async (long, perf) => {
  if (perf) {
    console.log("phase:idle");
    await wait(6500);
  }
  const a = new RTCPeerConnection(),
    b = new RTCPeerConnection();
  const ac = new AudioContext(),
    osc = ac.createOscillator(),
    out = ac.createMediaStreamDestination();
  osc.connect(out);
  osc.start();
  await ac.resume();
  const client = negotiate(
    a,
    out.stream,
    document.querySelector("audio"),
    () => {},
  );
  const v = document.querySelector("#incoming");
  b.ontrack = (e) => {
    if (e.track.kind === "video") v.srcObject = new MediaStream([e.track]);
  };
  b.ondatachannel = (e) => {
    e.channel.onopen = () => e.channel.send('{"type":"session.started"}');
  };
  const h = RTCRtpSender.getCapabilities("video").codecs.filter(
    (c) => c.mimeType === "video/H264",
  );
  assert(h.length, "No H264");
  client.video.setCodecPreferences(h);
  await a.setLocalDescription(await a.createOffer());
  await gatherIce(a);
  await b.setRemoteDescription(a.localDescription);
  await b.setLocalDescription(await b.createAnswer());
  await gatherIce(b);
  await a.setRemoteDescription(b.localDescription);
  for (let i = 0; i < 50 && client.events.readyState !== "open"; i++)
    await wait(100);
  assert(client.events.readyState === "open", "Data channel");
  const vision = new Vision(
    client.video.sender,
    document.querySelector("#preview"),
    () => {},
  );
  const cfg = {
    width: 1280,
    fps: 10,
    position: "Bottom right",
    size: 30,
    preview: true,
    mirror: false,
  };
  const c = document.createElement("canvas");
  c.width = 1280;
  c.height = 720;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  const read = (x, y) =>
    Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0, 3);
  const report = [];
  const sample = async (name, expect, duration = 1250) => {
    if (perf) {
      console.log("phase:" + name);
      duration = 6500;
    }
    const begin = await stats(a);
    await wait(duration);
    const after = await stats(a);
    const delta = after.videoBytes - begin.videoBytes;
    let samples = [];
    if (expect) {
      ctx.drawImage(v, 0, 0, 1280, 720);
      samples = [read(210, 310), read(940, 590), read(1170, 590)];
      const values = samples.map((p) => p.indexOf(Math.max(...p))).join("");
      assert(values === expect, name + " " + JSON.stringify(samples));
      assert(delta > 0 && after.codec === "video/H264", name + " transport");
    }
    report.push({
      name,
      ms: duration,
      delta,
      frames: (after.frames || 0) - (begin.frames || 0),
      codec: after.codec,
      encoder: after.encoder,
      samples,
    });
    console.log(JSON.stringify(report.at(-1)));
  };
  await sample("audio", null);
  const screen = pattern("blue", "blue");
  await vision.set("screen", screen.stream);
  await vision.refresh(cfg);
  await sample("screen", "222");
  const cam = pattern("red", "lime");
  await vision.set("camera", cam.stream);
  await vision.refresh(cfg);
  await sample("both", "201");
  cfg.mirror = true;
  await vision.refresh(cfg);
  await sample("mirror", "210");
  cfg.preview = false;
  await vision.refresh(cfg);
  await sample("hidden preview", "210");
  await vision.refresh(cfg, true);
  await wait(600);
  await sample("suspended", null);
  assert(
    !client.video.sender.track && report.at(-1).delta === 0,
    "suspended bytes",
  );
  await vision.refresh(cfg);
  await sample("resume", "210");
  vision.remove("screen");
  screen.stop();
  cfg.mirror = false;
  await vision.refresh(cfg);
  await sample("camera", "011");
  if (perf) console.log("phase:changes");
  for (let i = 0; i < (long ? 60 : 8); i++) {
    cfg.mirror = !cfg.mirror;
    await vision.refresh(cfg);
    await wait(long ? 500 : 60);
  }
  vision.remove("camera");
  await vision.refresh(cfg);
  assert(!client.video.sender.track, "audio return");
  const incoming = Array.from((await b.getStats()).values()).find(
    (q) => q.type === "inbound-rtp" && q.kind === "audio",
  );
  assert(incoming?.bytesReceived > 0, "no audio");
  vision.close();
  stopStream(out.stream);
  screen.stop();
  cam.stop();
  osc.stop();
  await ac.close();
  a.close();
  b.close();
  assert(
    [screen, cam, out].every((s) =>
      s.stream.getTracks().every((t) => t.readyState === "ended"),
    ),
    "Tracks left open",
  );
  return { report, audioBytes: incoming.bytesReceived, cycles: long ? 60 : 8 };
};
