// Offline integration harness. Test-only host that substitutes both OpenAI and the display picker.
const {
  app,
  BrowserWindow,
  dialog,
  desktopCapturer,
  safeStorage,
} = require("electron");
const { Live } = require("../app/lib/live.cjs");
const { Meter } = require("../app/lib/prices.cjs");
const { defaults } = require("../app/lib/config.cjs");
const fs = require("node:fs"),
  path = require("node:path");
const windowsPicker = process.argv.includes("--window");
const user = path.resolve(".test-output", "session-" + Date.now());
fs.mkdirSync(user, { recursive: true });
app.setPath("userData", user);
app.commandLine.appendSwitch("lang", "en-US");
app.commandLine.appendSwitch("use-fake-device-for-media-stream");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
dialog.showMessageBox = async () => ({ response: 1 });
const enumerate = desktopCapturer.getSources.bind(desktopCapturer);
let blue;
desktopCapturer.getSources = async () =>
  windowsPicker
    ? (
        await enumerate({
          types: ["window"],
          thumbnailSize: { width: 0, height: 0 },
        })
      ).filter((s) => s.id === blue.getMediaSourceId())
    : [{ name: "Synthetic grid", id: "window:999981:0" }];
let current;
Live.prototype.create = async function (sdp) {
  current = this;
  this.meter = new Meter("gpt-6-luna");
  this.emit("meterReady");
  const answer = await BrowserWindow.getAllWindows()
    .find((w) => w !== blue)
    .webContents.executeJavaScript(
      "window.answer(" + JSON.stringify(sdp) + ")",
    );
  this.emit("answer", answer);
};
Live.prototype.stop = function () {
  if (!this.stopping) {
    this.stopping = true;
    setTimeout(
      () =>
        this.handle({
          type: "session.closed",
          reason: "close_requested",
          usage: { seconds: 30, active_seconds: 30, paused_seconds: 0 },
        }),
      90,
    );
  }
  return this.done;
};
app
  .whenReady()
  .then(async () => {
    const key = await safeStorage.encryptStringAsync("fixture-invalid");
    fs.writeFileSync(path.join(user, "credential.bin"), key);
    fs.writeFileSync(
      path.join(user, "preferences.json"),
      JSON.stringify({ ...defaults, eco: true }),
    );
    require("../app/main.cjs");
    const w = await new Promise((resolve) => {
      const timer = setInterval(() => {
        const win = BrowserWindow.getAllWindows()[0];
        if (win) {
          clearInterval(timer);
          resolve(win);
        }
      }, 40);
    });
    if (windowsPicker) {
      blue = new BrowserWindow({
        width: 360,
        height: 220,
        frame: false,
        webPreferences: { sandbox: true },
      });
      await blue.loadURL(
        'data:text/html,<title>Orbit generated test</title><body style="background:blue">',
      );
      await new Promise((r) => setTimeout(r, 400));
    }
    const evaluate = (s) => w.webContents.executeJavaScript(s, true);
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const until = async (expr) => {
      for (let i = 0; i < 120; i++) {
        if (await evaluate(expr)) return;
        await wait(80);
      }
      throw Error(
        "Timeout " +
          expr +
          " " +
          (await evaluate("document.body.innerText.slice(-180)")),
      );
    };
    const click = (id) =>
      evaluate("document.getElementById(" + JSON.stringify(id) + ").click()");
    w.webContents.on("console-message", (e) => {
      if (e.level === "error")
        console.error("UI error:", String(e.message).slice(0, 160));
    });
    await until(
      'document.getElementById("start")?.textContent==="Start session"',
    );
    await evaluate(`window.streams=[];
 const original=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getUserMedia=async opts=>{const s=await original(opts);streams.push(s);return s};
 const display=navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
 navigator.mediaDevices.getDisplayMedia=async o=>{if(${windowsPicker}){const s=await display(o);streams.push(s);return s}const c=document.createElement("canvas");c.width=640;c.height=360;const ctx=c.getContext("2d");setInterval(()=>{ctx.fillStyle='blue';ctx.fillRect(0,0,640,360)},100);const s=c.captureStream(10);streams.push(s);return s};
 window.answer=async sdp=>{
  const b=window.remote=new RTCPeerConnection();
  b.ondatachannel=e=>{e.channel.onopen=()=>e.channel.send(JSON.stringify({type:'session.started'}))};
  await b.setRemoteDescription({type:'offer',sdp});await b.setLocalDescription(await b.createAnswer());
  if(b.iceGatheringState!=='complete')await new Promise(res=>b.onicegatheringstatechange=()=>{if(b.iceGatheringState==='complete')res()});
  return b.localDescription.sdp
 };true`);
    await click("start");
    await until('!document.getElementById("camera").disabled');
    // The level meters read the analyser once per drawn frame. The slower
    // stats sample does not read the microphone.
    await evaluate(`window.draws=[];window.moves=0;
    new MutationObserver(m=>moves+=m.length).observe(document.querySelector('#lampYou .lv'),{attributes:true,attributeFilter:['style']});
    AnalyserNode.prototype.getFloatTimeDomainData=function(samples){ draws.push(performance.now()); samples.fill(.07+.05*Math.sin(performance.now()/130)) }; true`);
    await wait(2100);
    const count = await evaluate("draws.length");
    console.log("Animated draws per second", count / 2.1);
    if (count < 20) throw Error("Animation still bound to stats");
    if ((await evaluate("moves")) < 8) throw Error("Level meter did not move");
    w.hide();
    await wait(400);
    const before = await evaluate("draws.length");
    await wait(550);
    if ((await evaluate("draws.length")) !== before)
      throw Error("Animation continued while hidden");
    w.show();
    await wait(450);
    if ((await evaluate("draws.length")) <= before)
      throw Error("Animation did not resume");
    console.log("PASS hidden and resumed");
    await click("mute");
    await until("!streams[0].getAudioTracks()[0].enabled");
    await click("mute");
    await click("camera");
    await until('document.getElementById("camera").classList.contains("on")');
    await click("screen");
    await until('document.querySelector("#options button")!==null');
    await evaluate('document.querySelector("#options button").click()');
    await until('document.getElementById("screen").classList.contains("on")');
    await until('document.querySelector("#preview").videoWidth>0');
    if (windowsPicker)
      console.log("PASS Windows chooser on generated test window");
    current.handle({
      type: "session.input_transcript.delta",
      start_ms: 1000,
      delta: "test fragment",
    });
    await until(
      'document.getElementById("feed").innerText.includes("test fragment")',
    );
    current.handle({ type: "session.paused" });
    await until('document.querySelector("#preview").srcObject===null');
    current.handle({
      type: "session.input_transcript.delta",
      start_ms: 3000,
      delta: "wake without event",
    });
    await until('document.querySelector("#preview").srcObject!==null');
    await click("pause");
    await until(
      'document.querySelector("#preview").srcObject===null&&streams[0].getAudioTracks()[0].enabled===false',
    );
    await click("pause");
    await until('document.querySelector("#preview").srcObject!==null');
    await click("interrupt");
    await until('document.querySelector("audio").muted');
    await click("interrupt");
    await click("screen");
    await until("streams[2].active===false");
    await click("camera");
    await until("streams[1].active===false");
    await click("start");
    await until(
      'document.getElementById("state").textContent==="Offline"&&streams.every(s=>!s.active)',
    );
    await evaluate("window.remote.close()");
    const usage = fs.readFileSync(path.join(user, "usage.json"), "utf8");
    if (usage.includes("fragment") || !JSON.parse(usage)[0].final)
      throw Error("Unsafe or incomplete history");
    await evaluate(
      "(async()=>{const p=(await window.orbit.load()).prefs;p.sessionLimit=.020;p.autoStop=true;await window.orbit.save(p)})()",
    );
    await click("start");
    await until('!document.getElementById("mute").disabled');
    current.handle({
      type: "response.event",
      event: {
        type: "response.completed",
        response: {
          id: "big",
          usage: { input_tokens: 100000, output_tokens: 5000 },
        },
      },
    });
    await until(
      'document.getElementById("state").textContent==="Offline"&&streams.every(s=>!s.active)',
    );
    const second = JSON.parse(
      fs.readFileSync(path.join(user, "usage.json"), "utf8"),
    );
    if (second.length !== 2 || !second[0].responses || second[0].total < 0.02)
      throw Error("Budget stop or ledger failed");
    console.log("PASS automatic budget stop, released inputs, confirmed usage");
    console.log(
      "PASS session, controls, standby, captions, capture release, ledger",
    );
    app.exit(0);
  })
  .catch((e) => {
    console.error(e.message);
    app.exit(1);
  });
setTimeout(() => app.exit(3), 40000);
