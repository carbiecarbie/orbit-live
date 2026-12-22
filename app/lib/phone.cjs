// One temporary LAN viewer. The desktop talks to this object only over Orbit IPC.
const http = require("node:http");
const os = require("node:os");
const fs = require("node:fs");
const path = require("node:path");
const { randomBytes } = require("node:crypto");
const qr = require("qrcode-generator");
const token = () => randomBytes(24).toString("base64url");
const ipNumber = (ip) =>
  ip.split(".").reduce((v, n) => (v << 8) | Number(n), 0);

function networks(interfaces = os.networkInterfaces()) {
  return Object.entries(interfaces)
    .flatMap(([name, list]) =>
      list
        .filter(
          (x) =>
            !x.internal &&
            x.family === "IPv4" &&
            x.netmask &&
            ipNumber(x.netmask) !== 0 &&
            /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
        )
        .map(({ address, netmask }) => ({ name, address, netmask })),
    )
    .sort((a, b) => rank(a.name) - rank(b.name));
}
function rank(name) {
  return /virtual|vEthernet|VMware|WSL|VPN|docker|hyper-v|tailscale|wireguard|zerotier/i.test(
    name,
  )
    ? 1
    : 0;
}
const files = {
  "/": "phone.html",
  "/style.css": "style.css",
  "/rtc.js": "rtc.js",
  "/zoom.js": "zoom.js",
  "/phone.js": "phone.js",
};
const types = { html: "text/html", css: "text/css", js: "text/javascript" };

function viewer(nic, locale, notify) {
  const { address, netmask } = nic;
  const mask = ipNumber(netmask);
  let origin,
    closed = false,
    approved = false,
    ticket = token(),
    offer,
    guest,
    attempt,
    answer,
    timeout;
  const expires = Date.now() + 600000;
  function deadline(ms) {
    clearTimeout(timeout);
    timeout = setTimeout(() => finish("expired"), ms);
  }
  function finish(reason) {
    if (closed) return;
    closed = true;
    clearTimeout(timeout);
    server.close();
    server.closeAllConnections();
    if (reason) notify(reason);
  }
  const server = http.createServer(async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; media-src blob:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), display-capture=()",
    );
    function send(code, data = {}) {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(data));
    }
    try {
      if (
        closed ||
        "http://" + req.headers.host !== origin ||
        (ipNumber(req.socket.remoteAddress) & mask) !==
          (ipNumber(address) & mask)
      )
        return send(403);
      if (req.method === "GET" && Object.hasOwn(files, req.url)) {
        const file = files[req.url];
        const body = fs.readFileSync(
          path.join(__dirname, "../phone", file),
          "utf8",
        );
        res.setHeader(
          "Content-Type",
          types[file.split(".")[1]] + "; charset=utf-8",
        );
        return res.end(
          file === "phone.html"
            ? body.replace("@LANG@", locale === "pt-BR" ? "pt-BR" : "en")
            : body,
        );
      }
      if (req.url === "/favicon.ico") return send(204);
      if (
        req.method !== "POST" ||
        req.headers.origin !== origin ||
        req.headers["content-type"] !== "application/json"
      )
        return send(403);
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 65000) return send(413);
      }
      if (closed) return send(410);
      const data = JSON.parse(body);
      if (req.url === "/join") {
        if (!ticket || ticket !== data.key || Date.now() >= expires)
          return send(410);
        if (offer) {
          if (data.attempt === attempt && data.sdp === offer)
            return send(200, { key: guest });
          return send(410);
        }
        if (
          typeof data.attempt !== "string" ||
          !/^[a-f0-9]{32}$/.test(data.attempt) ||
          typeof data.sdp !== "string" ||
          !data.sdp.startsWith("v=0") ||
          data.sdp.match(/^m=\S+/gm)?.join(" ") !== "m=video m=application" ||
          !/^a=recvonly\r?$/m.test(data.sdp) ||
          /^a=(sendrecv|sendonly)\r?$/m.test(data.sdp)
        )
          return send(400);
        attempt = data.attempt;
        offer = data.sdp;
        guest = token();
        deadline(55000);
        send(200, { key: guest });
        notify("offer", offer);
        return;
      }
      if (!guest || guest !== data.key) return send(410);
      if (req.url === "/answer") {
        ticket = null;
        return send(200, { answer });
      }
      if (req.url === "/leave") {
        send(200);
        finish("left");
        return;
      }
      send(404);
    } catch {
      if (!res.headersSent) send(400);
    }
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 8000;
  server.maxConnections = 16;
  return {
    open: () =>
      new Promise((resolve, reject) => {
        server.once("error", (err) => {
          reject(err);
          finish("error");
        });
        server.listen(0, address, () => {
          if (closed) {
            server.close();
            reject(Error("Closed"));
            return;
          }
          origin = "http://" + address + ":" + server.address().port;
          const code = qr(0, "M");
          code.addData(origin + "/#" + ticket);
          code.make();
          deadline(expires - Date.now());
          resolve({
            qr:
              "data:image/svg+xml;base64," +
              Buffer.from(code.createSvgTag(8, 32)).toString("base64"),
            expires,
          });
        });
      }),
    answer(sdp) {
      if (
        closed ||
        !offer ||
        answer ||
        typeof sdp !== "string" ||
        !sdp.startsWith("v=0") ||
        sdp.length > 65000
      )
        return false;
      answer = sdp;
      deadline(150000);
      return true;
    },
    approve() {
      if (closed || !answer || approved) return false;
      approved = true;
      clearTimeout(timeout);
      ticket = null;
      return true;
    },
    get approved() {
      return approved && !closed;
    },
    close() {
      finish();
    },
  };
}
module.exports = { networks, viewer };
