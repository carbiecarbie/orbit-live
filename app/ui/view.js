import { t, notice, isPt } from "./locale.js";
export const $ = (id) => document.getElementById(id);
export const icon = (id) =>
  '<svg aria-hidden="true"><use href="icons.svg#' + id + '"></use></svg>';
export function label(id, image, title) {
  const e = $(id);
  e.innerHTML = icon(image);
  if (title) e.append(document.createTextNode(t(title)));
}
export function money(n, d = 4) {
  const s = (n || 0).toFixed(d);
  return isPt() ? "US$ " + s.replace(".", ",") : "$" + s;
}
export function time(n = 0) {
  const s = Math.floor(n % 60),
    m = Math.floor(n / 60) % 60,
    h = Math.floor(n / 3600);
  return (h ? [h, m, s] : [m, s])
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
let timer;
export function toast(msg) {
  clearTimeout(timer);
  $("message").textContent = notice(msg);
  $("message").hidden = false;
  timer = setTimeout(() => ($("message").hidden = true), 8500);
}
// Two level meters. Style changes only when a meter moves by a visible step.
const STEPS = 24;
const shown = {};
export function drawMeters(you = 0, orbit = 0) {
  for (const [id, level] of [
    ["lampYou", you],
    ["lampOrbit", orbit],
  ]) {
    const step = Math.round(Math.min(1, level) * STEPS);
    if (shown[id] === step) continue;
    shown[id] = step;
    $(id)
      .querySelector(".lv")
      .style.setProperty("--l", step / STEPS);
  }
}
export function updateTranscript(rows, f) {
  const feed = $("feed"),
    near = feed.scrollHeight - feed.clientHeight - feed.scrollTop < 65;
  // In full duplex, captions from both speakers can be interleaved word by word.
  let item = rows.findLast((r) => r.role === f.role);
  if (!item || f.start - item.end > 1900 || f.start < item.start) {
    item = { ...f, text: "" };
    rows.push(item);
    const name = document.createElement("b");
    name.className = f.role;
    name.textContent = f.role === "user" ? t("You") : "Orbit";
    const ts = document.createElement("small");
    ts.textContent = time(f.start / 1000);
    item.node = document.createElement("p");
    feed.append(name, ts, item.node);
    if (rows.length > 300) {
      rows.shift();
      for (let i = 0; i < 3; i++) feed.firstChild.remove();
    }
  }
  item.text += f.text;
  item.end = f.end;
  item.seen = performance.now();
  item.node.textContent = item.text;
  if (near) feed.scrollTop = feed.scrollHeight;
}
