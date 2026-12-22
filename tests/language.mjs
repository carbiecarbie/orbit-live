import { _electron as electron } from "playwright-core";
import path from "node:path";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const packaged = process.argv.includes("--packaged");
let user = path.resolve(".test-output", "language-" + Date.now());
let app, w;
async function launch(lang = "en-US") {
  app = await electron.launch({
    executablePath: packaged
      ? process.env.ORBIT_TEST_EXE ||
        path.resolve("release/win-unpacked/Orbit Live.exe")
      : createRequire(import.meta.url)("electron"),
    args: [
      ...(packaged ? [] : ["."]),
      "--user-data-dir=" + user,
      "--lang=" + lang,
      "--use-fake-device-for-media-stream",
    ],
  });
  w = await app.firstWindow();
  w.setDefaultTimeout(6000);
  await w.waitForSelector("#apiMode:enabled");
  if (await w.isVisible("#phonePanel")) await w.click("#apiMode");
  await w.waitForSelector("#start:enabled");
  await w.waitForFunction(
    async () => (await window.orbit.load()).prefs.mode === "api",
  );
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
  const spoken = async () => [
    ...new Set((await prefs()).profiles.map((p) => p.language)),
  ];
  // Each clean folder is a new installation.
  const folder = user;
  for (const [lang, expected] of [
    ["pt-BR", "Brazilian Portuguese"],
    ["fr", "English"],
  ]) {
    user = folder + "-" + lang;
    await launch(lang);
    assert.deepEqual(await spoken(), [expected], lang);
    await app.close();
  }
  user = folder;
  await launch();
  const old = await prefs();
  assert.deepEqual(await spoken(), ["English"]);
  assert.equal(old.locale, "system");
  assert.equal(await w.getAttribute("html", "lang"), "en");
  await app.close();
  for (const [lang, expected] of [
    ["pt-BR", "pt-BR"],
    ["pt-PT", "pt-BR"],
    ["fr", "en"],
    ["en-US", "en"],
  ]) {
    await launch(lang);
    assert.equal(await w.getAttribute("html", "lang"), expected, lang);
    if (lang !== "en-US") await app.close();
  }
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
  assert.deepEqual(await prefs(), { ...old, locale: "en" });
  assert.equal(await w.innerText("#start"), "Add API key");
  await app.close();
  await launch("pt-BR");
  assert.equal(await w.getAttribute("html", "lang"), "en");
  // Saved profiles keep their language when Windows changes.
  assert.deepEqual(await spoken(), ["English"]);
  await open();
  await choose("system");
  assert.equal(await w.getAttribute("html", "lang"), "pt-BR");
  console.log(
    "PASS Windows language, language switch, restart, nine pages, unchanged profiles and return to English",
  );
} finally {
  await app?.close();
}
