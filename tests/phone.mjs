import { _electron as electron, chromium } from "playwright-core";
import { createRequire } from "node:module";
import { strict as assert } from "node:assert";
import path from "node:path";
import fs from "node:fs";
import jsQR from "jsqr";
import { PNG } from "pngjs";

const output = path.resolve(".test-output");
const user = path.join(output, "phone-" + Date.now());
fs.mkdirSync(user, { recursive: true });
const executablePath =
  process.env.ORBIT_TEST_EXE || createRequire(import.meta.url)("electron");
const args = [
  ...(process.env.ORBIT_TEST_EXE ? [] : ["."]),
  "--user-data-dir=" + user,
  "--lang=en-US",
  "--force-device-scale-factor=1",
];
const errors = [];
let app, browser, w, m;
function listen(page) {
  page.setDefaultTimeout(13000);
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("Page error", e.message);
  });
}
const shot = (name, page = w) =>
  page.screenshot({ path: path.join(output, "phone-" + name + ".png") });
async function guideShot(name) {
  await w.evaluate(() => {
    const option = document.querySelector("#network").selectedOptions[0];
    option.dataset.original = option.textContent;
    option.textContent = "Wi-Fi · 192.0.2.10";
  });
  await shot(name);
  await w.evaluate(() => {
    const option = document.querySelector("#network").selectedOptions[0];
    option.textContent = option.dataset.original;
  });
}
async function getQr() {
  await w.waitForFunction(
    () => document.querySelector("#linkQr").naturalWidth > 0,
  );
  const png = PNG.sync.read(await w.locator("#linkQr").screenshot());
  const data = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  assert(data, "Unreadable QR code");
  return data.data;
}
async function size(width, height) {
  await app.evaluate(
    ({ BrowserWindow }, [width, height]) =>
      BrowserWindow.getAllWindows()
        .find((x) => x.getTitle() === "Orbit Live")
        .setSize(width, height),
    [width, height],
  );
  await w.waitForTimeout(320);
}
async function checkColor(rgb) {
  await m.waitForFunction((rgb) => {
    const v = document.querySelector("video");
    if (!v.videoWidth) return false;
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.drawImage(v, 0, 0, 200, 140);
    const pixel = ctx.getImageData(100, 70, 1, 1).data;
    return rgb.every((n, i) => Math.abs(n - pixel[i]) < 40);
  }, rgb);
}
async function launch() {
  app = await electron.launch({ executablePath, args, timeout: 24000 });
  w = await app.firstWindow();
  listen(w);
  await w.waitForSelector("#phoneMode:enabled");
}
try {
  await launch();
  assert(await w.isVisible("#phonePanel"));
  await w.waitForFunction(() => document.querySelector("#network").value);
  await w.evaluate(() => {
    window.streams = [];
    const md = navigator.mediaDevices;
    for (const method of ["getDisplayMedia", "getUserMedia"]) {
      const orig = md[method].bind(md);
      md[method] = async (args) => {
        const stream = await orig(args);
        window.streams.push(stream);
        return stream;
      };
    }
  });
  await guideShot("home");
  const title = "Orbit Test " + Date.now();
  const fixture = await app.evaluateHandle(async ({ BrowserWindow }, title) => {
    const win = new BrowserWindow({
      width: 480,
      height: 270,
      frame: false,
      show: true,
      webPreferences: { sandbox: true },
    });
    await win.loadURL(
      "data:text/html," +
        encodeURIComponent(
          "<title>" + title + "</title><body style='background:#187add'>",
        ),
    );
    return win;
  }, title);
  await w.bringToFront();
  browser = await chromium.launch({ channel: "msedge", headless: true });
  m = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  listen(m);
  await w.click("#linkMain");
  const first = await getQr();
  await shot("qr");
  await w.click("#linkMain");
  await w.waitForTimeout(350);
  const second = await getQr();
  assert.notEqual(second, first);
  assert.equal(await w.isDisabled("#apiMode"), true);
  assert.equal((await fetch(new URL("/pc.js", second))).status, 403);
  assert.equal((await fetch(new URL("/app/main.cjs", second))).status, 403);
  assert.deepEqual(await w.evaluate(() => window.orbit.sources()), []);
  assert.equal(
    await w.evaluate(() => window.orbit.permission("prepare", "")),
    false,
  );
  assert.equal(
    await w.evaluate(
      async () => !!(await window.orbit.start("v=0 m=audio", [], false)).error,
    ),
    true,
  );
  console.log("PASS initial QR, renewal, desktop isolation and API interlock");
  await m.goto(second);
  await m.waitForSelector("#digits:visible");
  await w.waitForSelector("#linkPin:visible");
  assert.equal(await m.textContent("#digits"), await w.textContent("#linkPin"));
  await shot("pin");
  await shot("mobile-pin", m);
  assert.equal(
    await m.evaluate(() => document.querySelector("video").videoWidth),
    0,
  );
  assert.equal(await w.evaluate(() => window.streams.length), 0);
  await w.click("#linkStop");
  await w.waitForSelector("#apiMode:enabled");
  await w.click("[data-page=General]");
  await w.selectOption("#f-locale", "pt-BR");
  await w.click("#save");
  await w.waitForFunction(() => document.documentElement.lang === "pt-BR");
  await guideShot("home-pt");
  await size(640, 560);
  await shot("small");
  await w.click("#linkMain");
  const third = await getQr();
  await shot("small-qr");
  await m.goto("about:blank");
  let dropped = false;
  await m.route("**/join", async (route) => {
    if (dropped) return route.continue();
    const response = await route.fetch();
    assert.equal(response.status(), 200);
    dropped = true;
    await route.abort();
  });
  await m.goto(third);
  await m.waitForSelector("#digits:visible");
  assert(dropped);
  assert.equal(await m.getAttribute("html", "lang"), "pt-BR");
  assert.equal(await w.textContent("#linkPin"), await m.textContent("#digits"));
  console.log(
    "PASS matching PIN, no capture, rejection, PT-BR and small window",
  );
  await w.click("#linkMain");
  await w.waitForSelector("#picker[open]");
  await w.click("#cancel");
  assert.equal(await w.evaluate(() => window.streams.length), 0);
  await size(1000, 728);
  await w.click("#linkMain");
  const pick = w.locator("#options button").filter({ hasText: title });
  await pick.click();
  await checkColor([24, 122, 221]);
  assert.equal(
    await m.evaluate(
      () => document.querySelector("video").srcObject.getAudioTracks().length,
    ),
    0,
  );
  await fixture.evaluate((obj) =>
    obj.webContents.executeJavaScript(
      "document.body.style.background='#ee7700'",
    ),
  );
  await checkColor([238, 119, 0]);
  await shot("sharing-pt");
  await m.waitForTimeout(3800);
  await shot("phone-view", m);
  assert.equal(await m.evaluate(() => document.fullscreenElement), null);
  await m.touchscreen.tap(195, 411);
  await m.tap("#fit");
  await m.touchscreen.tap(195, 411);
  await m.tap("#fill");
  await m.mouse.move(300, 300);
  await m.mouse.down();
  await m.mouse.move(50, 300, { steps: 3 });
  await m.mouse.up();
  assert((await m.locator("video").boundingBox()).x < -600);
  await m.touchscreen.tap(195, 411);
  await m.tap("#wide");
  await m.setViewportSize({ width: 844, height: 390 });
  await checkColor([238, 119, 0]);
  await w.click("#linkMain");
  await pick.click();
  await w.waitForFunction(
    () => window.streams.length === 2 && !window.streams[0].active,
  );
  await w.click("#compact");
  await w.waitForTimeout(360);
  await shot("compact");
  await w.click("#linkStop");
  await w.waitForFunction(() => !document.body.classList.contains("compact"));
  await w.waitForFunction(() => window.streams.every((s) => !s.active));
  await m.waitForFunction(
    () => document.getElementById("title").textContent === "Sem conexão",
  );
  await assert.rejects(fetch(new URL("/", third)));
  assert.deepEqual((await w.evaluate(() => window.orbit.history())).rows, []);
  console.log(
    "PASS real window, live colors, video only, orientation, switch, compact, stop + no charges",
  );
  await w.click("#apiMode");
  await w.waitForSelector("#start:visible");
  await w.waitForFunction(
    async () => (await window.orbit.load()).prefs.mode === "api",
  );
  assert.equal(await w.innerText("#start"), "Adicionar chave da API");
  await fixture.evaluate((obj) => obj.destroy());
  await app.close();
  app = null;
  await launch();
  assert(await w.isVisible("#apiPanel"));
  await w.click("#phoneMode");
  await w.click("#linkMain");
  const last = await getQr();
  await m.goto("about:blank");
  await m.goto(last);
  await w.waitForSelector("#linkPin:visible");
  await m.waitForSelector("#digits:visible");
  await m.goto("about:blank");
  await w.waitForSelector("#apiMode:enabled");
  await w.click("#linkMain");
  const closing = await getQr();
  await app.close();
  app = null;
  await assert.rejects(fetch(new URL("/", closing)));
  assert.deepEqual(errors, []);
  console.log("PASS persistence and cleanup on exit");
} catch (e) {
  if (w && !w.isClosed()) await shot("err").catch(() => {});
  if (m && !m.isClosed()) await shot("err-view", m).catch(() => {});
  throw e;
} finally {
  await browser?.close();
  await app?.close();
}
