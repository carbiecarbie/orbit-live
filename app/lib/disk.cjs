const fs = require("node:fs");
const path = require("node:path");
function write(file, data) {
  const tmp = file + ".tmp";
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(tmp, data, { flush: true });
  fs.renameSync(tmp, file);
}
function read(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
module.exports = { write, read };
