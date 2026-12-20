import { t, notice } from "./locale.js";
export const $ = (id) => document.getElementById(id);
export const icon = (id) =>
  '<svg aria-hidden="true"><use href="icons.svg#' + id + '"></use></svg>';
export function label(id, image, title) {
  const e = $(id);
  e.innerHTML = icon(image);
  if (title) e.append(document.createTextNode(t(title)));
}
export function money(n, d = 4) {
  return "$" + (n || 0).toFixed(d);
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
const rings = Array.from({ length: 38 }, (_, i) => {
  const a = i / 37;
  return Array.from({ length: 121 }, (_, j) => {
    const t = (j * Math.PI) / 60;
    return [
      Math.cos(t),
      Math.sin(t),
      0.83 + 0.108 * Math.cos(t * 3 + a * 4.9) + 0.05 * Math.sin(2 * t + a * 4),
      0.13 * Math.sin(t * 6 + a * 3),
    ];
  });
});
export function drawWave(level = 0) {
  const canvas = $("wave"),
    width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return;
  const dpr = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * dpr))
    canvas.width = Math.round(width * dpr);
  if (canvas.height !== Math.round(height * dpr))
    canvas.height = Math.round(height * dpr);
  const c = canvas.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, width + 1, height + 1);
  c.translate(width / 2, height / 2);
  const r = Math.min(height * 0.39, width * 0.235);
  const glow = c.createRadialGradient(0, 0, 3, 0, 0, r * 1.35);
  glow.addColorStop(0, "#1b555541");
  glow.addColorStop(0.63, "#38e2bb17");
  glow.addColorStop(1, "#38e2bb00");
  c.fillStyle = glow;
  c.fillRect(-width / 2, -height / 2, width, height);
  for (let i = 0; i < 38; i++) {
    const a = i / 37;
    c.strokeStyle =
      "hsla(" +
      (164 + a * 64) +
      ",88%,70%," +
      (0.38 + Math.sin(a * Math.PI) * 0.32) +
      ")";
    c.lineWidth = 0.87;
    c.beginPath();
    for (let j = 0; j < rings[i].length; j++) {
      const [cos, sin, base, offset] = rings[i][j];
      const size = r * (base + level * offset);
      const x = size * cos,
        y = size * sin;
      j ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.stroke();
  }
  c.fillStyle = "#98f9d9";
  for (let i = -3; i <= 3; i++) {
    const h =
      r *
      ([0.49, 0.27, 0.39, 0.145][Math.abs(i)] +
        level * (0.15 + 0.32 * Math.cos(i * 4)));
    c.beginPath();
    c.roundRect(i * r * 0.105 - r * 0.028, -h / 2, r * 0.056, h, 5);
    c.fill();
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
  item.node.textContent = item.text;
  if (near) feed.scrollTop = feed.scrollHeight;
}
export function indicators(flags) {
  const box = $("indicators");
  box.replaceChildren();
  for (const v of [
    flags.mic ? "Mic" : flags.micOpen ? "Muted" : "",
    flags.camera ? (flags.sending ? "Camera" : "Cam idle") : "",
    flags.screen ? (flags.sending ? "Screen" : "Screen idle") : "",
  ]) {
    if (v) {
      const span = document.createElement("span");
      span.textContent = t(v);
      box.append(span);
    }
  }
}
