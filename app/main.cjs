const {
  app,
  BrowserWindow,
  Menu,
  Tray,
  nativeImage,
  nativeTheme,
  globalShortcut,
  ipcMain,
  safeStorage,
  dialog,
  desktopCapturer,
  screen,
} = require("electron");
const { execFile } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs"),
  path = require("node:path");
const { Live } = require("./lib/live.cjs");
const { networks, viewer } = require("./lib/phone.cjs");
const { randomUUID } = require("node:crypto");
let phone;
function stopPhone(reason) {
  if (!phone) return;
  const old = phone;
  phone = null;
  old.viewer.close();
  clearGrants();
  flags = {};
  if (reason) send("phone", { id: old.id, kind: reason });
  if (tray && !tray.isDestroyed() && !quitting) updateTray();
}
function canShare() {
  return !!phone?.viewer.approved || (!!call && !call.stopping);
}
const {
  schema,
  voices,
  defaults,
  presets,
  initiatives,
} = require("./lib/config.cjs");
const { budget, models, rates, dayKey, initial } = require("./lib/prices.cjs");
const { read, write } = require("./lib/disk.cjs");
const ui = path.join(__dirname, "ui"),
  url = pathToFileURL(path.join(ui, "index.html")).href;
const file = (name) => path.join(app.getPath("userData"), name);
const keyFile = () => file("credential.bin");
const stateFile = () => file("preferences.json");
const ledgerFile = () => file("usage.json");
const checkpoint = () => file("current.json");
let win,
  tray,
  trayMenu,
  prefs,
  ledger = [],
  call,
  flags = {},
  compact = false,
  oldBounds,
  quitting = false,
  registerFailures = [],
  chosen,
  picker = [],
  allowed = {},
  canCall = false,
  dayTotal = 0,
  date,
  entering = false;
let sessionSpent = 0,
  alerts = new Set(),
  tickCount = 0;
const translations = require("./lib/pt-BR.json");
// Portuguese on a Portuguese Windows, English on any other.
const portuguese = () => /^pt\b/i.test(app.getLocale());
function language() {
  if (prefs && prefs.locale !== "system") return prefs.locale;
  return portuguese() ? "pt-BR" : "en";
}
function t(s) {
  return language() === "pt-BR" && Object.hasOwn(translations, s)
    ? translations[s]
    : s;
}
function send(kind, data) {
  if (win && !win.isDestroyed() && !win.webContents.isDestroyed())
    win.webContents.send("orbit:event", kind, data);
}
function show() {
  win.show();
  if (win.isMinimized()) win.restore();
  win.focus();
}
// Same as --body in ui/orbit.css. Avoids a flash before the page is drawn.
const backdrop = () =>
  nativeTheme.shouldUseDarkColors ? "#1b242d" : "#6aa3dd";
function control(action) {
  if (action === "show") return show();
  if (action === "compact") show();
  if (["camera", "screen", "pause"].includes(action) && !win.isVisible())
    show();
  send("action", action);
}
// Windows picks the drawing for the current scale straight from the .ico file.
function trayIcon(active) {
  return nativeImage.createFromPath(
    path.join(ui, active ? "live.ico" : "idle.ico"),
  );
}
function updateTray() {
  const bits = [
    flags.mic ? "Mic" : flags.micOpen ? "Mic muted" : "",
    flags.camera ? "Camera" : "",
    flags.screen ? "Screen" : "",
  ].filter(Boolean);
  const active = bits.length > 0;
  tray.setImage(trayIcon(active));
  const title = phone
    ? t(flags.screen ? "Sharing with phone" : "Connecting phone")
    : active
      ? bits.map(t).join(" • ") +
        (flags.sending
          ? " • " + t("Sharing")
          : flags.camera || flags.screen
            ? " • " + t("Video held")
            : "")
      : call
        ? t("Session open")
        : t("No capture");
  tray.setToolTip("Orbit Live • " + title);
  trayMenu = Menu.buildFromTemplate([
    { label: title, enabled: false },
    { label: t("Show Orbit Live"), click: show },
    { label: t("Hide to tray"), click: () => win.hide() },
    { type: "separator" },
    ...["mute", "pause", "interrupt", "end"].map((a, i) => ({
      label: t(
        ["Toggle microphone", "Pause / resume", "Interrupt", "End session"][i],
      ),
      enabled: phone ? a === "end" : !!call || active,
      click: () => control(a),
    })),
    { type: "separator" },
    { label: t("Quit Orbit Live"), click: () => app.quit() },
  ]);
  if (process.platform !== "win32") tray.setContextMenu(trayMenu);
}
function bind() {
  globalShortcut.unregisterAll();
  registerFailures = [];
  for (const [action, key] of Object.entries(prefs.shortcuts))
    if (key) {
      try {
        if (!globalShortcut.register(key, () => control(action)))
          registerFailures.push(key);
      } catch {
        registerFailures.push(key);
      }
    }
}
function today() {
  const now = dayKey();
  if (date !== now) {
    date = now;
    dayTotal = ledger.reduce((s, l) => s + (l.days[now] || 0), 0);
  }
  return dayTotal;
}
function warn(message) {
  send("warning", message);
  if (!win.isVisible())
    tray.displayBalloon({
      title: "Orbit Live",
      content:
        language() === "pt-BR"
          ? t(message)
              .replace("Daily budget reached", "Orçamento diário atingiu")
              .replace("Session budget reached", "Orçamento da sessão atingiu")
          : message,
    });
}
function account(final = false, force = false) {
  if (!call?.meter) return;
  const row = call.meter.snapshot();
  const totalToday = today() + (row.days[date] || 0);
  const spent = sessionSpent + row.total;
  const check = budget(prefs, spent, totalToday);
  send("usage", { ...row, totalToday, spent });
  try {
    if (final) {
      ledger.unshift(row);
      write(ledgerFile(), JSON.stringify(ledger));
      date = undefined;
      fs.rmSync(checkpoint(), { force: true });
      sessionSpent = spent;
    } else if (force || tickCount++ % 5 === 0)
      write(checkpoint(), JSON.stringify(row));
  } catch {
    warn("Usage storage failed. Ending session for budget safety.");
    check.stop = true;
  }
  for (const a of check.alerts) {
    const tag = a.startsWith("Daily") ? date + a : a;
    if (!alerts.has(tag)) {
      alerts.add(tag);
      warn(a);
    }
  }
  if (check.stop && !final && !call.stopping) {
    send("budgetStop");
    call.stop();
  }
}
function allowedToStart(again) {
  const now = today();
  return (
    !prefs.autoStop ||
    !(
      (prefs.sessionLimit &&
        (again ? sessionSpent : 0) + initial > prefs.sessionLimit + 1e-9) ||
      (prefs.dayLimit && now + initial > prefs.dayLimit + 1e-9)
    )
  );
}
function clearGrants() {
  allowed = {};
  canCall = false;
  chosen = null;
  picker = [];
}
async function credentials() {
  const { result, shouldReEncrypt } = await safeStorage.decryptStringAsync(
    fs.readFileSync(keyFile()),
  );
  if (shouldReEncrypt)
    write(keyFile(), await safeStorage.encryptStringAsync(result));
  return result;
}
async function changeKey(action) {
  if (call || entering || phone) return { error: "End your session first." };
  if (action === "remove") {
    if (
      (
        await dialog.showMessageBox(win, {
          message: t("Remove your saved API key?"),
          buttons: ["Cancel", "Remove"].map(t),
          cancelId: 0,
        })
      ).response === 1
    )
      fs.rmSync(keyFile(), { force: true });
  } else if (action === "save") {
    if (!(await safeStorage.isAsyncEncryptionAvailable()))
      return { error: "Windows encryption unavailable." };
    entering = true;
    try {
      const exe = path.join(
        app.isPackaged
          ? process.resourcesPath
          : path.join(__dirname, "../build"),
        "OrbitKey.exe",
      );
      const value = await new Promise((resolve, reject) =>
        execFile(
          exe,
          [language()],
          { windowsHide: false, maxBuffer: 4096 },
          (err, s) => (err ? reject(Error()) : resolve(s.trim())),
        ),
      );
      if (value) {
        if (!/^sk-[!-~]{12,1020}$/.test(value))
          return { error: "Enter a valid OpenAI project key." };
        write(keyFile(), await safeStorage.encryptStringAsync(value));
      }
    } finally {
      entering = false;
    }
  }
  return { hasKey: fs.existsSync(keyFile()) };
}
function handle(name, fn) {
  ipcMain.handle("orbit:" + name, async (event, ...args) => {
    if (
      event.sender !== win.webContents ||
      event.senderFrame !== win.webContents.mainFrame ||
      event.senderFrame.url !== url
    )
      return { error: "Blocked request." };
    try {
      return await fn(...args);
    } catch {
      return {
        error: "Operation failed. Check your local settings and permissions.",
      };
    }
  });
}
function setupIPC() {
  handle("phone", async (action, id, value) => {
    if (action === "networks")
      return networks().map(({ name, address }) => ({ name, address }));
    if (action === "open") {
      if (call || phone || entering || canCall || quitting || compact)
        return false;
      const nic = networks().find((n) => n.address === id);
      if (!nic) return false;
      clearGrants();
      const session = { id: randomUUID() };
      session.viewer = viewer(nic, language(), (kind, sdp) => {
        if (phone !== session) return;
        if (kind === "offer") send("phone", { id: session.id, kind, sdp });
        else stopPhone(kind);
      });
      phone = session;
      try {
        const info = await session.viewer.open();
        if (phone !== session) return false;
        updateTray();
        return { ...info, id: session.id };
      } catch {
        if (phone === session) stopPhone();
        return false;
      }
    }
    if (!phone || phone.id !== id) return false;
    if (action === "answer") return phone.viewer.answer(value);
    if (action === "approve") return phone.viewer.approve();
    if (action === "close") {
      stopPhone();
      return true;
    }
    return false;
  });
  handle("load", () => ({
    prefs,
    presets,
    language: language(),
    translations,
    voices,
    initiatives,
    models,
    rates,
    registerFailures,
    hasKey: fs.existsSync(keyFile()),
    today: today(),
    version: app.getVersion(),
    gpu: app.getGPUFeatureStatus().video_encode,
  }));
  handle("history", () => ({ rows: ledger, today: today() }));
  handle("save", (v) => {
    const data = schema.safeParse(v);
    if (!data.success)
      return {
        error: "Check names, budgets, percentages and shortcut formats.",
      };
    write(stateFile(), JSON.stringify(data.data, null, 2));
    prefs = data.data;
    nativeTheme.themeSource = prefs.theme;
    updateTray();
    bind();
    account(false, true);
    return { prefs, language: language(), registerFailures };
  });
  handle("credential", changeKey);
  handle("permission", async (kind, label, again) => {
    if (phone) return false;
    const grant = allowed;
    if (!["microphone", "camera", "prepare", "resume"].includes(kind))
      return false;
    const begin = kind === "prepare";
    if (begin && (!fs.existsSync(keyFile()) || !allowedToStart(again)))
      return {
        error:
          "Add your key and allow enough budget for session initialization ($0.0125).",
      };
    const device = String(label || "Default device").slice(0, 250);
    const msg = begin
      ? "Start a paid GPT-Live session?"
      : kind === "resume"
        ? "Resume the microphone and reconnect selected video sources?"
        : "Allow " + kind + " capture?";
    const detail = begin
      ? "Microphone: " +
        device +
        "\nAudio goes to OpenAI. Video stays off until you share it. Voice costs $0.05/min, active video adds $0.02/min. Backend work costs extra." +
        (again
          ? " Recent transcript text will be sent to restore context."
          : "")
      : kind === "resume"
        ? "The previous sources will resume in the same call."
        : device +
          "\nThis device will send live media to OpenAI during the call.";
    const result = await dialog.showMessageBox(win, {
      title: "Orbit Live",
      type: "question",
      message: t(msg),
      detail:
        language() === "pt-BR"
          ? begin
            ? "Microfone: " +
              t(device) +
              "\nO áudio vai para a OpenAI. O vídeo só é enviado se você compartilhar. Voz custa US$ 0,05/min, vídeo ativo acrescenta US$ 0,02/min. Tarefas delegadas têm custo adicional." +
              (again
                ? " O texto recente será enviado para recuperar o contexto."
                : "")
            : kind === "resume"
              ? t(detail)
              : t(device) +
                "\n" +
                t("This device will send live media to OpenAI during the call.")
          : detail,
      buttons: ["Cancel", begin ? "Allow & start" : "Allow"].map(t),
      defaultId: 0,
      cancelId: 0,
    });
    if (result.response !== 1 || grant !== allowed || quitting) return false;
    if (begin) {
      canCall = true;
      allowed.audio = true;
    }
    if (kind === "camera") allowed.video = true;
    if (kind === "microphone") allowed.audio = true;
    return true;
  });
  handle("sources", async () => {
    if (!canShare()) return [];
    const owner = phone || call;
    const sources = await desktopCapturer.getSources({
      types: ["screen", "window"],
      // Small previews for the list. They stay in this window.
      thumbnailSize: { width: 320, height: 200 },
      fetchWindowIcons: false,
    });
    const self = win.getMediaSourceId().split(":")[1];
    if (owner !== (phone || call) || !canShare()) return [];
    picker = sources.filter((s) => !s.id.startsWith("window:" + self + ":"));
    return picker.map((s) => ({
      name: s.name,
      id: s.id,
      image:
        s.thumbnail && !s.thumbnail.isEmpty()
          ? "data:image/jpeg;base64," +
            s.thumbnail.toJPEG(80).toString("base64")
          : "",
    }));
  });
  handle("choose", (id) => {
    chosen = picker.find((s) => s.id === id);
    picker = [];
    return !!chosen && canShare();
  });
  handle("start", async (sdp, history, again) => {
    if (phone || call || !canCall || !allowedToStart(again))
      return {
        error: "Session blocked. Check permission and remaining budget.",
      };
    canCall = false;
    if (
      typeof sdp !== "string" ||
      sdp.length > 200000 ||
      !sdp.startsWith("v=0") ||
      !sdp.includes("m=audio")
    )
      return { error: "Invalid WebRTC offer." };
    if (!again) {
      alerts = new Set();
      sessionSpent = 0;
    }
    const prior =
      again && Array.isArray(history)
        ? history.filter(
            (x) =>
              ["user", "assistant"].includes(x.role) &&
              typeof x.text === "string",
          )
        : [];
    const grant = allowed;
    let key;
    try {
      key = await credentials();
    } catch {
      return { error: "Cannot decrypt this key. Save it again under Privacy." };
    }
    if (grant !== allowed || call || quitting)
      return { error: "Session canceled." };
    const live = new Live({
      prefs,
      key,
      emit: (kind, data) => {
        if (live !== call) return;
        if (kind === "meterReady") {
          account(false, true);
          return;
        }
        send(kind, data);
        if (["standby", "tasks"].includes(kind)) account(false, true);
      },
      finish: (outcome) => {
        if (call !== live) return;
        account(true);
        call = null;
        clearGrants();
        updateTray();
        send("closed", outcome);
      },
    });
    call = live;
    updateTray();
    live.create(sdp, prior);
    return true;
  });
  handle("end", () => {
    clearGrants();
    if (call) return call.stop();
    return { confirmed: true };
  });
  handle("flags", (v) => {
    if (phone && !phone.viewer.approved) return;
    if (!phone && !call && v.sending) return;
    const old = flags;
    flags = Object.fromEntries(
      ["mic", "micOpen", "screen", "camera", "sending"].map((k) => [
        k,
        v[k] === true,
      ]),
    );
    if (call?.meter && old.sending !== flags.sending) {
      call.meter.advance(Date.now());
      call.meter.sharing = flags.sending;
      account(false, true);
    }
    updateTray();
  });
  handle("window", (action) => {
    if (action === "hide") win.hide();
    if (action === "min") win.minimize();
    if (action === "quit") app.quit();
    if (action === "compact") {
      compact = !compact;
      win.setAlwaysOnTop(compact, "floating");
      if (compact) {
        oldBounds = win.getBounds();
        win.setMinimumSize(410, 235);
        win.setSize(430, 242);
      } else {
        win.setMinimumSize(640, 560);
        win.setBounds(oldBounds);
      }
      return compact;
    }
  });
}
function permissions() {
  const s = win.webContents.session;
  const isHere = (wc) => wc === win.webContents && wc.getURL() === url;
  s.setPermissionCheckHandler((wc, p, origin, details) => {
    if (!isHere(wc)) return false;
    if (p === "speaker-selection") return true;
    if (p === "display-capture") return !!chosen;
    // Chromium checks this before exposing device names and selectable IDs.
    // Actual capture goes through the separate request handler below.
    return p === "media" && ["audio", "video"].includes(details.mediaType);
  });
  s.setPermissionRequestHandler((wc, p, cb, d) => {
    if (!isHere(wc)) return cb(false);
    if (p === "speaker-selection") return cb(true);
    if (p === "display-capture") return cb(!!chosen);
    const granted =
      p === "media" &&
      !!d.mediaTypes?.length &&
      d.mediaTypes.every((t) => allowed[t] === true);
    if (granted) for (const kind of d.mediaTypes) delete allowed[kind];
    cb(granted);
  });
  s.setDisplayMediaRequestHandler((request, cb) => {
    const src = chosen;
    chosen = null;
    if (
      request.frame !== win.webContents.mainFrame ||
      request.audioRequested ||
      !src ||
      !canShare()
    )
      return cb(null);
    cb({ video: src });
  });
}
function init() {
  app.setAppUserModelId("local.orbit.live.desktop");
  // Only new and restored profiles use this. Saved ones keep their language.
  for (const p of presets)
    p.language = portuguese() ? "Brazilian Portuguese" : "English";
  try {
    prefs = schema.parse(read(stateFile(), defaults));
    ledger = read(ledgerFile(), []);
    if (!Array.isArray(ledger) || ledger.some((x) => !x?.days)) throw Error();
    const pending = read(checkpoint(), null);
    if (pending) {
      if (!ledger.some((x) => x.start === pending.start)) {
        ledger.unshift({ ...pending, partial: true });
        write(ledgerFile(), JSON.stringify(ledger));
      }
      fs.rmSync(checkpoint(), { force: true });
    }
  } catch {
    dialog.showErrorBox(
      "Orbit Live",
      "Could not read preferences or usage. Files preserved in " +
        app.getPath("userData"),
    );
    app.quit();
    return;
  }
  nativeTheme.themeSource = prefs.theme;
  const bounds = screen.getPrimaryDisplay().workArea;
  win = new BrowserWindow({
    width: Math.min(1000, bounds.width),
    height: Math.min(728, bounds.height),
    minWidth: 640,
    minHeight: 560,
    frame: false,
    show: false,
    backgroundColor: backdrop(),
    icon: path.join(ui, "icon.ico"),
    title: "Orbit Live",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: !app.isPackaged,
      backgroundThrottling: false,
      partition: "persist:orbit-media",
    },
  });
  nativeTheme.on("updated", () => {
    if (!win.isDestroyed()) win.setBackgroundColor(backdrop());
  });
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (e) => e.preventDefault());
  win.webContents.on("render-process-gone", () => {
    stopPhone();
    clearGrants();
    flags = {};
    call?.stop();
    app.quit();
  });
  win.webContents.on("before-input-event", (e, key) => {
    if (key.key === "F5" || (key.control && key.key.toLowerCase() === "r"))
      e.preventDefault();
  });
  win.on("close", (e) => {
    if (!quitting) {
      e.preventDefault();
      win.hide();
    }
  });
  win.on("minimize", () => win.hide());
  win.on("hide", () => send("visibility", false));
  win.on("show", () => send("visibility", true));
  win.once("ready-to-show", () => win.show());
  tray = new Tray(trayIcon(false));
  tray.on("click", show);
  if (process.platform === "win32") {
    // Keep the popup anchored to the click even when Explorer collapses overflow.
    tray.on("right-click", () => {
      const point = screen.getCursorScreenPoint();
      if (!quitting && !tray.isDestroyed())
        tray.popUpContextMenu(trayMenu, point);
    });
  }
  updateTray();
  Menu.setApplicationMenu(null);
  setupIPC();
  permissions();
  bind();
  win.loadURL(url);
  setInterval(() => account(), 1000);
  app.on("second-instance", show);
  app.once("will-quit", () => {
    if (!tray.isDestroyed()) tray.destroy();
  });
  app.on("before-quit", (e) => {
    if (quitting) return;
    quitting = true;
    stopPhone();

    globalShortcut.unregisterAll();
    if (call) {
      e.preventDefault();
      send("shutdown");
      call.stop().finally(() => app.quit());
    }
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(init);
