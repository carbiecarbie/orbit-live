import { _electron as electron } from "playwright-core";
import { strict as assert } from "node:assert";
import path from "node:path";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const packaged = process.argv.includes("--packaged");
const out = path.resolve(".test-output");
const user = path.join(out, "desktop-" + Date.now());
fs.mkdirSync(user, { recursive: true });
const exe = packaged
  ? process.env.ORBIT_TEST_EXE ||
    path.resolve("release/win-unpacked/Orbit Live.exe")
  : require("electron");
const args = [
  ...(packaged ? [] : ["."]),
  "--user-data-dir=" + user,
  "--lang=en-US",
  "--use-fake-device-for-media-stream",
];
const launch = () =>
  electron.launch({ executablePath: exe, args, timeout: 17000 });
let app = await launch();
const errors = [];
async function load() {
  const win = await app.firstWindow({ timeout: 10000 });
  win.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("ERROR", e.message);
  });
  win.on("console", (m) => {
    if (m.type() === "error")
      console.log("Console error:", m.text().slice(0, 200));
  });
  win.setDefaultTimeout(5000);
  await win.waitForLoadState("domcontentloaded");
  await win.waitForTimeout(600);
  console.log(
    "title",
    await win.title(),
    (await win.locator("body").innerText()).slice(0, 300),
  );
  return win;
}
try {
  const w = await load();
  const shot = (name) => w.screenshot({ path: path.join(out, name + ".png") });
  await shot("home");
  assert.equal(await w.locator("#phonePanel").isVisible(), true);
  await w.click("#apiMode");
  await shot("api");
  assert.equal(await w.locator("#start").innerText(), "Add API key");
  assert.equal(await w.evaluate(() => typeof window.require), "undefined");
  assert.equal(await w.evaluate(() => typeof window.process), "undefined");
  assert.equal(
    await w.evaluate(async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: true });
        s.getTracks().forEach((t) => t.stop());
        return true;
      } catch {
        return false;
      }
    }),
    false,
  );
  await w.locator("#edit").click();
  await shot("profiles");
  await w.locator("#duplicate").click();
  await w.locator("#f-name").fill("Test study");
  await w.locator("#f-language").fill("French");
  await w.locator("#save").click();
  await w.locator("#studio").waitFor({ state: "visible" });
  await w.locator("#message").click();
  assert.equal(
    await w.locator("#profile option:checked").innerText(),
    "Test study",
  );
  await w.locator("#costs").click();
  await w.locator("#f-sessionLimit").fill("1.75");
  await w.locator("#f-dayLimit").fill("7");
  await w.locator("#save").click();
  await w.locator("#studio").waitFor();
  await w.locator("#message").click();
  await w.locator("#compact").click();
  await w.waitForTimeout(420);
  await shot("compact");
  assert(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].isAlwaysOnTop(),
    ),
  );
  await w.locator("#compact").click();
  await w.waitForTimeout(450);
  await w.locator("#safe").click();
  for (const tab of [
    "Audio",
    "Video",
    "Shortcuts",
    "Privacy",
    "Diagnostics",
    "History",
    "General",
  ]) {
    await w.getByRole("button", { name: tab, exact: true }).click();
    await w.waitForFunction(
      (expected) =>
        document.querySelector("#fields h2")?.textContent === expected,
      tab,
    );
  }
  await w.locator("#back").click();
  await w.locator("#hide").click();
  await w.waitForTimeout(200);
  assert.equal(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].isVisible(),
    ),
    false,
  );
  await app.close();
  app = await launch();
  const next = await load();
  assert.equal(
    await next.locator("#profile option:checked").innerText(),
    "Test study",
  );
  assert.equal(
    (await next.evaluate(() => window.orbit.load())).prefs.sessionLimit,
    1.75,
  );
  assert.deepEqual(errors, []);
  console.log("PASS desktop", packaged ? "packaged" : "development");
} finally {
  await app.close();
}
