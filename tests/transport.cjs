const { app, BrowserWindow } = require("electron");
const path = require("node:path"),
  fs = require("node:fs");
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
const perf = process.argv.includes("--measure");
const software = process.argv.includes("--software");
if (software) app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, backgroundThrottling: false },
  });
  let phase = "before";
  w.webContents.on("console-message", (e) => {
    if (e.message.startsWith("phase:")) phase = e.message.slice(6);
    else console.log(e.message);
  });
  setTimeout(() => app.exit(2), 120000);
  try {
    await w.loadFile(path.join(__dirname, "loop.html"));
    let metrics = [];
    const timer = setInterval(() => {
      const items = app.getAppMetrics();
      metrics.push({
        phase,
        cpu: items.reduce((s, i) => s + i.cpu.percentCPUUsage, 0),
        rss: items.reduce((s, i) => s + i.memory.workingSetSize, 0),
      });
    }, 500);
    const res = await w.webContents.executeJavaScript(
      "window.run(" + process.argv.includes("--long") + "," + perf + ")",
      true,
    );
    clearInterval(timer);
    const output = { ...res, metrics, gpu: app.getGPUFeatureStatus() };
    fs.mkdirSync(".test-output", { recursive: true });
    fs.writeFileSync(
      ".test-output/" +
        (perf ? (software ? "software" : "accelerated") : "loop") +
        ".json",
      JSON.stringify(output, null, 2),
    );
    console.log("PASS", res.audioBytes, res.cycles);
    app.exit(0);
  } catch (e) {
    console.error(e);
    app.exit(1);
  }
});
