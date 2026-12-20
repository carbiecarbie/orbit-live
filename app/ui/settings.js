import { $, icon, money, time, toast } from "./view.js";
import { t, isPt, translateFields } from "./locale.js";
const api = window.orbit;
const pages = [
  "General",
  "Audio",
  "Video",
  "Assistant",
  "Budget",
  "Shortcuts",
  "Privacy",
  "Diagnostics",
  "History",
];
const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
function field(id, name, type = "text", extra = "") {
  return (
    '<label class="' +
    (type === "checkbox" ? "check" : "") +
    '">' +
    name +
    '<input id="f-' +
    id +
    '" type="' +
    type +
    '" ' +
    extra +
    "></label>"
  );
}
const pair = (a, b) => '<div class="pair">' + a + b + "</div>";
const check = (id, name) => field(id, name, "checkbox");
const select = (id, name, values) =>
  "<label>" +
  name +
  '<select id="f-' +
  id +
  '">' +
  Object.entries(
    Array.isArray(values)
      ? Object.fromEntries(values.map((x) => [x, x]))
      : values,
  )
    .map(([k, v]) => '<option value="' + esc(k) + '">' + esc(v) + "</option>")
    .join("") +
  "</select></label>";
const info = (text) => '<div class="info">' + text + "</div>";
const btn = (id, title, image) =>
  '<button id="' + id + '">' + (image ? icon(image) : "") + title + "</button>";
const row = (...items) => '<div class="row">' + items.join("") + "</div>";
const numbered = (arr) =>
  Object.fromEntries(
    arr.map((v, i) => [
      i,
      ["Gaming", "Programming", "Learning", "Casual"].includes(v.name)
        ? t(v.name)
        : v.name,
    ]),
  );
export function settings(state, apply) {
  let page,
    draft,
    devices = [],
    pass = 0;
  const fields = $("fields");
  function keys() {
    const p = draft.profiles[draft.selected];
    // The camera device and the camera shortcut have the same field name.
    return page === "Shortcuts" ? draft.shortcuts : { ...draft, ...p };
  }
  function sync() {
    if (!draft) return;
    const p = draft.profiles[draft.selected];
    for (const el of fields.querySelectorAll('[id^="f-"]')) {
      const k = el.id.slice(2);
      const target =
        page === "Shortcuts"
          ? draft.shortcuts
          : Object.hasOwn(p, k)
            ? p
            : draft;
      if (k === "selected" || el.disabled) continue;
      target[k] =
        el.type === "checkbox"
          ? el.checked
          : typeof target[k] === "number"
            ? Number(el.value)
            : el.value;
    }
  }
  function open(name) {
    if (name === "studio") {
      close();
      return;
    }
    if (!draft) draft = structuredClone(state.prefs);
    else sync();
    page = name;
    $("settings").hidden = false;
    $("studio").hidden = true;
    for (const el of document.querySelectorAll("[data-page]"))
      el.classList.toggle("selected", el.dataset.page === page);
    $("tabs").innerHTML = pages
      .map(
        (x) =>
          '<button class="' +
          (page === x ? "selected" : "") +
          '">' +
          x +
          "</button>",
      )
      .join("");
    for (const b of $("tabs").children) {
      const key = b.textContent;
      b.textContent = t(key);
      b.onclick = () => open(key);
    }
    render();
  }
  function close() {
    draft = null;
    page = null;
    pass++;
    $("settings").hidden = true;
    $("studio").hidden = false;
    for (const el of document.querySelectorAll("[data-page]"))
      el.classList.toggle("selected", el.dataset.page === "studio");
    state.redraw();
  }
  function list(kind, id) {
    const options = { "": "System default" };
    devices
      .filter(
        (d) =>
          d.kind === kind &&
          d.deviceId &&
          !["default", "communications"].includes(d.deviceId),
      )
      .forEach(
        (d, i) => (options[d.deviceId] = d.label || "Device " + (i + 1)),
      );
    if (draft[id] && !options[draft[id]])
      options[draft[id]] = isPt()
        ? "Dispositivo salvo · indisponível ou oculto"
        : "Saved device · unavailable or hidden";
    return options;
  }
  async function render() {
    const seq = ++pass;
    fields.scrollTop = 0;
    const p = draft.profiles[draft.selected];
    let html = "<h2>" + page + "</h2>";
    if (page === "Audio" || page === "Video") {
      const found = await navigator.mediaDevices
        .enumerateDevices()
        .catch(() => null);
      if (seq !== pass) return;
      devices = found || [];
      if (!found)
        toast("Unable to list devices. Check Windows permissions and refresh.");
    }
    if (page === "General") {
      html +=
        select("locale", "Interface language", {
          en: "English",
          "pt-BR": "Português (Brasil)",
        }) +
        info("Orbit Live " + esc(state.version) + " · GPT-Live-1.2 · Windows") +
        "<p>Start with your OpenAI project key, then select a profile. Each session begins with voice only. Camera and screen sharing require separate choices.</p>" +
        row(
          btn("keyPage", "API key", "key-round"),
          btn("editProfile", "Profiles", "sliders-horizontal"),
        ) +
        check("eco", "Economy · use speech wake and automatic standby") +
        pair(
          field("idle", "Idle timeout · 5–60 s", "number", 'min="5" max="60"'),
          field(
            "vad",
            "Wake threshold · 0–1",
            "number",
            'step="0.05" min="0" max="1"',
          ),
        ) +
        "<p>In Economy, only speech wakes the model. Video sending pauses on standby and resumes on speech. Capture stays open. A higher threshold needs stronger evidence of speech. Changes apply to the next session.</p>" +
        "<p>The title bar’s minimize and close buttons keep the app in the tray. Use Quit to release all devices and exit.</p>";
    }
    if (page === "Audio" || page === "Video") {
      html +=
        page === "Audio"
          ? select("mic", "Microphone", list("audioinput", "mic")) +
            select("speaker", "Output", list("audiooutput", "speaker"))
          : select("camera", "Camera", list("videoinput", "camera"));
      html +=
        row(btn("reload", "Refresh", "refresh-cw")) +
        "<p>Listing devices does not start capture. Select a device and save changes. System default follows your Windows settings.</p>";
      if (page === "Video")
        html +=
          pair(
            select("width", "Target width (px)", [640, 960, 1280, 1920, 2560]),
            select("fps", "Frame rate (fps)", [2, 5, 10, 15, 24, 30]),
          ) +
          pair(
            select("position", "Camera corner", [
              "Top left",
              "Top right",
              "Bottom left",
              "Bottom right",
            ]),
            field(
              "size",
              "Inset width · 12–55%",
              "number",
              'min="12" max="55"',
            ),
          ) +
          check("mirror", "Mirror camera in the outgoing video") +
          check("preview", "Show outgoing preview") +
          "<p>Aspect ratio is preserved. Device limits and WebRTC may reduce quality. Resolution and frame rate affect local load and detail. The video rate is time-based.</p>";
    }
    if (page === "Assistant") {
      html +=
        select("selected", "Profile", numbered(draft.profiles)) +
        row(
          btn("new", "New", "plus"),
          btn("duplicate", "Duplicate", "copy"),
          btn("delete", "Delete", "trash-2"),
          btn("reset", "Reset presets", "rotate-ccw"),
        ) +
        pair(
          field("name", "Profile name", "text", 'maxlength="48"'),
          field("language", "Conversation language"),
        ) +
        select(
          "voice",
          "Voice",
          isPt()
            ? Object.fromEntries(
                Object.entries(state.voices).map(([id, desc]) => [id, t(desc)]),
              )
            : state.voices,
        ) +
        pair(
          select("initiative", "Initiative", Object.keys(state.initiatives)),
          select("timing", "Speech eagerness", ["low", "medium", "high"]),
        ) +
        '<p id="initHint"></p><p>Initiative is an instruction. Eagerness changes how soon replies begin during pauses.</p>' +
        select(
          "model",
          "Reasoning backend · Responses delegation",
          Object.keys(state.models),
        ) +
        '<label>Personality and instructions<textarea id="f-prompt" maxlength="6000"></textarea></label><p>Profile changes apply to your next session.</p>';
    }
    if (page === "Budget") {
      html +=
        '<div id="bill"></div>' +
        pair(
          field(
            "sessionLimit",
            "Session cap · USD",
            "number",
            'min="0" step="0.01"',
          ),
          field("dayLimit", "Daily cap · USD", "number", 'min="0" step="0.01"'),
        ) +
        field("warnings", "Warning percentages · comma separated") +
        check("autoStop", "End the session at the estimated limit") +
        "<p>Zero disables a cap. Day resets at local midnight. Late usage, connection failures and work already running can exceed your cap.</p>" +
        info(
          "Per minute · $0.05 voice · +$0.02 active video · $0.02 standby. Initial 15 seconds count toward usage. Delegated reasoning costs extra.",
        ) +
        "<h3>Standard USD per million tokens</h3><p>Input / cached input / output</p>" +
        Object.entries(state.models)
          .map(
            ([name, r]) =>
              "<p>" +
              name +
              " · " +
              [r.input, r.cached, r.output].join(" / ") +
              "</p>",
          )
          .join("");
    }
    if (page === "Shortcuts") {
      html +=
        "<p>Focus a field and press a combination with Ctrl, Alt or Shift plus a letter, number or function key. Backspace clears a shortcut. Defaults are off to avoid game conflicts.</p>" +
        Object.keys(draft.shortcuts)
          .map((x) =>
            field(
              x,
              x[0].toUpperCase() + x.slice(1),
              "text",
              'readonly placeholder="Unassigned"',
            ),
          )
          .join("");
    }
    if (page === "Privacy") {
      html +=
        info(
          state.hasKey
            ? "Key saved · Protected by Windows"
            : "No API key saved",
        ) +
        row(
          btn("key", state.hasKey ? "Replace key" : "Add API key", "key-round"),
          state.hasKey ? btn("removeKey", "Remove key", "trash-2") : "",
        ) +
        "<p>Enter your OpenAI project key in the separate Windows dialog. Orbit keeps the key out of the web interface. Saving a key does not start billing.</p><br>" +
        "<h3>What leaves this computer</h3><p>OpenAI receives selected media, the active assistant instructions and session settings. A delegated task may include transcript and sampled frames. Previously sent frames can remain in context. The provider’s data policies apply.</p><br>" +
        "<h3>What stays here</h3><p>Preferences, protected credentials and usage estimates. Orbit saves no media or conversation text. Recent text can be sent on a confirmed reconnect. End releases devices. Mute and local pause keep them open. Closing the window hides it in the tray.</p>";
    }
    if (page === "Diagnostics")
      html +=
        '<div id="diagnostics"></div><p>Outbound bytes confirm local transport activity. They cannot establish what the model perceived.</p>';
    if (page === "History") {
      const { rows, today } = await api.history();
      if (seq !== pass) return;
      html +=
        info(
          (isPt() ? "Hoje · " : "Today · ") +
            money(today) +
            (isPt()
              ? " em chamadas encerradas. Cada conexão tem seu próprio registro."
              : " in ended calls. Each connection has its own entry."),
        ) +
        (rows.length
          ? rows
              .map(
                (r) =>
                  '<div class="item"><b>' +
                  money(r.total) +
                  "</b>" +
                  new Date(r.start).toLocaleString(isPt() ? "pt-BR" : "en-US") +
                  " · " +
                  time(r.seconds) +
                  "<p>" +
                  (r.synthetic
                    ? isPt()
                      ? "Teste sintético · "
                      : "Synthetic test · "
                    : "") +
                  esc(r.model) +
                  " · " +
                  (r.final
                    ? isPt()
                      ? "Consumo de voz confirmado"
                      : "Final voice usage"
                    : isPt()
                      ? "Consumo de voz não confirmado"
                      : "Unconfirmed voice usage") +
                  (r.partial
                    ? isPt()
                      ? " · Estimativa parcial"
                      : " · Partial estimate"
                    : "") +
                  "</p><p>" +
                  breakdown(r) +
                  "</p></div>",
              )
              .join("")
          : "<p>Session estimates will appear here.</p>");
    }
    fields.innerHTML = html;
    translateFields(fields);
    const data = keys();
    for (const el of fields.querySelectorAll('[id^="f-"]')) {
      const key = el.id.slice(2);
      if (el.type === "checkbox") el.checked = data[key];
      else el.value = data[key];
      if (page === "Shortcuts")
        el.onkeydown = (e) => {
          if (e.key === "Tab") return;
          e.preventDefault();
          if (e.key === "Backspace" || e.key === "Delete") {
            el.value = "";
            return;
          }
          const key = e.code.replace(/^(Key|Digit)/, "");
          if (
            !(e.ctrlKey || e.altKey || e.shiftKey) ||
            !/^([A-Z0-9]|F\d{1,2})$/.test(key)
          )
            return;
          el.value = [
            e.ctrlKey ? "Ctrl" : "",
            e.altKey ? "Alt" : "",
            e.shiftKey ? "Shift" : "",
            key,
          ]
            .filter(Boolean)
            .join("+");
        };
    }
    if (page === "Assistant") {
      $("f-selected").onchange = (e) => {
        sync();
        draft.selected = +e.target.value;
        render();
      };
      $("f-initiative").onchange = () =>
        ($("initHint").textContent = t(
          state.initiatives[$("f-initiative").value],
        ));
      $("f-initiative").onchange();
      const add = (copy) => {
        sync();
        const entry = { ...(copy ? p : state.presets[3]) };
        let i = 1;
        do
          entry.name =
            (copy
              ? isPt()
                ? "Cópia "
                : "Copy "
              : isPt()
                ? "Perfil "
                : "Profile ") + i++;
        while (draft.profiles.some((x) => x.name === entry.name));
        draft.selected = draft.profiles.push(entry) - 1;
        render();
      };
      $("new").onclick = () => add(false);
      $("duplicate").onclick = () => add(true);
      $("delete").disabled = draft.profiles.length <= 1;
      $("delete").onclick = () => {
        draft.profiles.splice(draft.selected, 1);
        draft.selected = 0;
        render();
      };
      $("reset").onclick = () => {
        if (
          confirm(
            t(
              "Replace the current profile list with the four presets? Save to apply.",
            ),
          )
        ) {
          draft.profiles = structuredClone(state.presets);
          draft.selected = 3;
          render();
        }
      };
    }
    if (page === "General") {
      $("keyPage").onclick = () => open("Privacy");
      $("editProfile").onclick = () => open("Assistant");
    }
    if ($("reload")) $("reload").onclick = refreshDevices;
    if (page === "Privacy") {
      const change = async (action) => {
        const res = await api.credential(action);
        if (res.error) return toast(res.error);
        state.hasKey = res.hasKey;
        state.redraw();
        if (page === "Privacy") render();
      };
      $("key").onclick = () => change("save");
      if ($("removeKey")) $("removeKey").onclick = () => change("remove");
    }
    live();
  }
  function breakdown(u) {
    return (
      (isPt() ? "Voz " : "Voice ") +
      money(u.usd.audio) +
      (isPt() ? " · Vídeo " : " · Video ") +
      money(u.usd.video) +
      (isPt() ? " · Espera " : " · Standby ") +
      money(u.usd.standby) +
      (isPt() ? " · Delegação " : " · Backend ") +
      money(u.usd.backend)
    );
  }
  function live() {
    const u = state.usage,
      s = state.stats || {};
    if ($("bill"))
      $("bill").innerHTML = u
        ? info(
            (isPt() ? "Sessão " : "Session ") +
              money(u.spent) +
              (isPt() ? " · Hoje " : " · Today ") +
              money(u.totalToday) +
              "<br>" +
              breakdown(u) +
              (isPt() ? "<br>Ativo " : "<br>Active ") +
              time(u.active) +
              (isPt() ? " · Vídeo " : " · Video ") +
              time(u.video) +
              (isPt() ? " · Espera " : " · Standby ") +
              time(u.paused) +
              (isPt() ? "<br>Taxa observada " : "<br>Observed rate ") +
              (u.seconds >= 15
                ? money((u.total * 3600) / u.seconds, 2) + "/h"
                : isPt()
                  ? "disponível após 15 s"
                  : "available after 15 s") +
              " · " +
              u.responses +
              (isPt() ? " delegações" : " delegated") +
              (u.partial
                ? isPt()
                  ? " · Consumo incompleto"
                  : " · Usage incomplete"
                : ""),
          )
        : isPt()
          ? "<p>Ainda não houve consumo nesta execução.</p>"
          : "<p>No usage in this run.</p>";
    if ($("diagnostics"))
      $("diagnostics").innerHTML = info(
        (isPt() ? "Codificação de vídeo por GPU · " : "GPU video encoding · ") +
          esc(state.gpu) +
          "<br>WebRTC · " +
          esc(state.status || "Offline") +
          (isPt() ? "<br>Latência de ida e volta · " : "<br>Round trip · ") +
          (s.rtt == null ? "—" : Math.round(s.rtt * 1000) + " ms") +
          (isPt() ? "<br>Vídeo · " : "<br>Video · ") +
          esc(s.codec || "—") +
          " · " +
          (s.fps || 0) +
          " fps · " +
          (s.videoBytes || 0) +
          (isPt() ? " bytes<br>Saída · " : " bytes<br>Output · ") +
          (s.width || 0) +
          " × " +
          (s.height || 0) +
          " · " +
          esc(s.encoder || "—") +
          (isPt()
            ? "<br>Consumo de voz informado · "
            : "<br>Voice usage reported · ") +
          (u?.reported ?? "—") +
          " s",
      );
  }
  function refreshDevices() {
    if (
      (page === "Audio" || page === "Video") &&
      fields.querySelector("h2")?.textContent === t(page)
    ) {
      sync();
      render();
    }
  }
  navigator.mediaDevices.addEventListener("devicechange", refreshDevices);
  $("back").onclick = close;
  $("save").onclick = async () => {
    sync();
    if (await apply(draft)) close();
  };
  document
    .querySelectorAll("[data-page]")
    .forEach((b) => (b.onclick = () => open(b.dataset.page)));
  return { open, close, live };
}
