// The icon is a key from the panel: the O of Orbit with a light circling it.
// Blue and raised at rest, yellow and pressed while something is captured.
const blue = ["#6aa3dd", "#2e669c"],
  yellow = ["#ffb720", "#bf7f00"],
  ink = "#0b1928",
  cream = "#f6f3ea";
// Small sizes are drawn on whole pixels, because scaling the large drawing
// down blurs them. The list follows the scales Windows 11 uses.
const drawings = {
  // side: key height, gap: space around the light, at rest and pressed
  16: {
    edge: 0,
    side: 2,
    held: 1,
    r: 2.5,
    x: 8,
    y: 7,
    ring: 5,
    line: 2,
    at: 3,
    light: 2,
    gap: [1, 1.5],
  },
  20: {
    edge: 0,
    side: 2,
    held: 1,
    r: 3,
    x: 10,
    y: 9,
    ring: 6,
    line: 2.5,
    at: 3.5,
    light: 2.5,
    gap: [1, 1.5],
  },
  24: {
    edge: 0,
    side: 2,
    held: 1,
    r: 3.5,
    x: 12,
    y: 11,
    ring: 7,
    line: 3,
    at: 4,
    light: 3,
    gap: [1, 1.5],
  },
  28: {
    edge: 0,
    side: 4,
    held: 2,
    r: 4,
    x: 14,
    y: 12,
    ring: 8,
    line: 3,
    at: 5,
    light: 3,
    gap: [1.25, 1.5],
  },
  30: {
    edge: 0,
    side: 4,
    held: 2,
    r: 4.5,
    x: 15,
    y: 13,
    ring: 9,
    line: 3.5,
    at: 5.5,
    light: 3.5,
    gap: [1.25, 1.5],
  },
  36: {
    edge: 0,
    side: 4,
    held: 2,
    r: 5,
    x: 18,
    y: 16,
    ring: 11,
    line: 4,
    at: 6.5,
    light: 4.5,
    gap: [1.5, 1.75],
  },
  256: {
    edge: 6,
    side: 26,
    held: 10,
    r: 36,
    x: 128,
    y: 115,
    ring: 78,
    line: 30,
    at: 45,
    light: 28,
    gap: [11, 12],
  },
};
// Multiples of a small drawing stay sharp.
const doubled = { 32: 16, 40: 20, 48: 24, 60: 30, 64: 16, 72: 36, 96: 24 };
const sizes = Object.keys({ ...drawings, ...doubled }).map(Number);
function draw(size, state = "app") {
  const unit = doubled[size] || size,
    d = drawings[unit],
    live = state === "live",
    [face, side] = live ? yellow : blue,
    drop = live ? d.side - d.held : 0,
    wide = unit - d.edge * 2,
    top = d.edge + drop,
    y = d.y + drop,
    light = live ? ink : state === "idle" ? cream : yellow[0],
    lx = d.x + d.at,
    ly = y - d.at;
  const key = (height, color) =>
    `<rect x="${d.edge}" y="${top}" width="${wide}" height="${height}" rx="${d.r}" fill="${color}"/>`;
  const dot = (r, color) =>
    `<circle cx="${lx}" cy="${ly}" r="${r}" fill="${color}"/>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${unit} ${unit}" width="${size}" height="${size}">` +
    key(wide - drop, side) +
    key(wide - d.side, face) +
    `<circle cx="${d.x}" cy="${y}" r="${d.ring - d.line / 2}" fill="none" stroke="${ink}" stroke-width="${d.line}"/>` +
    dot(d.light + d.gap[live ? 1 : 0], face) +
    dot(d.light, light) +
    "</svg>"
  );
}
module.exports = { draw, sizes };
