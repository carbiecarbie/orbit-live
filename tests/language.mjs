import { _electron as electron } from "playwright-core";
import path from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const packaged = process.argv.includes("--packaged");
const user = path.resolve(".test-output", "language-" + Date.now());
let app, w;
async function launch() {
  app = await electron.launch({
    executablePath: packaged
      ? path.resolve("release/win-unpacked/Orbit Live.exe")
      : createRequire(import.meta.url)("electron"),
    args: [
      ...(packaged ? [] : ["."]),
      "--user-data-dir=" + user,
      "--use-fake-device-for-media-stream",
    ],
  });
  w = await app.firstWindow();
  w.setDefaultTimeout(6000);
  await w.waitForSelector("#start:enabled");
}
const prefs = () => w.evaluate(async () => (await window.orbit.load()).prefs);
const open = () => w.click("[data-page=General]");
async function choose(v) {
  await w.selectOption("#f-locale", v);
  await w.click("#save");
  await w.waitForSelector("#studio");
  await w.click("#message");
}
try {
  await launch();
  const old = await prefs();
  assert.equal(old.locale, "en");
  await open();
  await choose("pt-BR");
  assert.deepEqual(await prefs(), { ...old, locale: "pt-BR" });
  assert.equal(await w.innerText("#start"), "Adicionar chave da API");
  assert.equal(
    await w.getAttribute("[data-page=General]", "title"),
    "Configurações",
  );
  await app.close();
  await launch();
  assert.equal(await w.getAttribute("html", "lang"), "pt-BR");
  await open();
  for (const tab of [
    "Geral",
    "Áudio",
    "Vídeo",
    "Assistente",
    "Orçamento",
    "Atalhos",
    "Privacidade",
    "Diagnóstico",
    "Histórico",
  ]) {
    await w.getByRole("button", { name: tab, exact: true }).click();
    await w.waitForFunction(
      (key) => document.querySelector("#fields h2")?.textContent === key,
      tab,
    );
    console.log(tab, (await w.innerText("#fields")).slice(0, 100));
  }
  await w.getByRole("button", { name: "Geral", exact: true }).click();
  await choose("en");
  assert.deepEqual(await prefs(), old);
  assert.equal(await w.innerText("#start"), "Add API key");
  console.log(
    "PASS language switch, restart, nine pages, unchanged profiles and return to English",
  );
} finally {
  await app?.close();
}
