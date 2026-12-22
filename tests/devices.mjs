import { _electron as electron } from "playwright-core";
import { strict as assert } from "node:assert";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const packaged = process.argv.includes("--packaged");
const inventory = process.argv.includes("--inventory");
const exe = packaged
  ? process.env.ORBIT_TEST_EXE ||
    path.resolve("release/win-unpacked/Orbit Live.exe")
  : require("electron");
const user = path.resolve(".test-output", "devices-" + Date.now());
fs.mkdirSync(user, { recursive: true });
let app;
async function launch() {
  app = await electron.launch({
    executablePath: exe,
    args: [
      ...(packaged ? [] : ["."]),
      "--user-data-dir=" + user,
      "--lang=en-US",
      ...(inventory ? [] : ["--use-fake-device-for-media-stream"]),
    ],
  });
  const w = await app.firstWindow();
  w.setDefaultTimeout(8000);
  await w.waitForSelector("#apiMode:enabled");
  if (await w.isVisible("#phonePanel")) await w.click("#apiMode");
  await w.waitForSelector("#start:enabled");
  await w.evaluate(() => {
    const md = navigator.mediaDevices;
    window.captureAttempts = 0;
    window.originalCapture = md.getUserMedia.bind(md);
    md.getUserMedia = async () => {
      window.captureAttempts++;
      throw Error("Listing devices must not start a stream");
    };
  });
  await w.locator('[data-page="General"]').click();
  await w.locator("#tabs button").filter({ hasText: "Audio" }).click();
  await w.waitForSelector("#f-mic");
  return w;
}
const choices = (w, id) =>
  w
    .locator("#f-" + id + " option")
    .evaluateAll((nodes) =>
      nodes.map((n) => ({ id: n.value, label: n.textContent })),
    );
async function selectTab(w, name) {
  await w.locator("#tabs button").filter({ hasText: name }).click();
  await w.waitForFunction(
    (n) => document.querySelector("#fields h2").textContent === n,
    name,
  );
}
async function denied(w, kind) {
  const result = await w.evaluate(async (k) => {
    try {
      const stream = await window.originalCapture({ [k]: true });
      stream.getTracks().forEach((t) => t.stop());
      return "granted";
    } catch (e) {
      return e.name;
    }
  }, kind);
  assert.equal(result, "NotAllowedError");
}
try {
  const w = await launch();
  const mics = await choices(w, "mic");
  const speakers = await choices(w, "speaker");
  console.log(
    "Microphones",
    mics.map((m) => m.label),
    "output choices",
    speakers.length,
  );
  assert.equal(mics[0].id, "");
  assert.equal(mics[0].label, "System default");
  assert.equal(new Set(mics.map((m) => m.id)).size, mics.length);
  if (!inventory) assert.equal(mics.length, 3);
  assert(mics.length > 1 && speakers.length > 1);
  for (const m of mics.slice(1)) {
    await w.selectOption("#f-mic", m.id);
    assert.equal(await w.inputValue("#f-mic"), m.id);
  }
  const chosen = mics.at(-1);
  const old = await w.locator("#f-mic").elementHandle();
  await w.locator("#reload").click();
  await old.waitForElementState("hidden");
  assert.equal(await w.inputValue("#f-mic"), chosen.id);
  const refreshed = await w.locator("#f-mic").elementHandle();
  await w.evaluate(() =>
    navigator.mediaDevices.dispatchEvent(new Event("devicechange")),
  );
  await refreshed.waitForElementState("hidden");
  assert.equal(await w.inputValue("#f-mic"), chosen.id);
  await selectTab(w, "Video");
  const cameras = await choices(w, "camera");
  if (cameras.length > 1) await w.selectOption("#f-camera", cameras[1].id);
  await selectTab(w, "Audio");
  assert.equal(await w.inputValue("#f-mic"), chosen.id);
  await w.locator("#save").click();
  await w.waitForSelector("#studio");
  assert.equal(await w.evaluate(() => window.captureAttempts), 0);
  await app.close();
  app = undefined;
  const next = await launch();
  assert.equal(await next.inputValue("#f-mic"), chosen.id);
  assert.equal(
    await next.locator("#f-mic option:checked").innerText(),
    chosen.label,
  );
  await selectTab(next, "Video");
  if (cameras.length > 1)
    assert.equal(await next.inputValue("#f-camera"), cameras[1].id);
  assert.equal(await next.evaluate(() => window.captureAttempts), 0);
  if (!inventory) {
    await denied(next, "audio");
    await denied(next, "video");
    await app.evaluate(({ dialog }) => {
      dialog.showMessageBox = async () => ({ response: 1 });
    });
    assert.equal(
      await next.evaluate(() =>
        window.orbit.permission("microphone", "Simulated input"),
      ),
      true,
    );
    const actual = await next.evaluate(async (id) => {
      const s = await window.originalCapture({
        audio: { deviceId: { exact: id } },
      });
      const selected = s.getAudioTracks()[0].getSettings().deviceId;
      s.getTracks().forEach((t) => t.stop());
      return selected;
    }, chosen.id);
    assert.equal(actual, chosen.id);
    await denied(next, "audio");
    console.log(
      "PASS denied before consent, exact fake mic opened once, permission consumed",
    );
  }
  console.log(
    "PASS",
    packaged ? "package" : "development",
    inventory ? "hardware list only" : "fake devices",
    "refresh, hotplug event, selection and restart",
  );
} finally {
  await app?.close();
}
