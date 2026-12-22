const { test } = require("node:test");
const assert = require("node:assert/strict");
const jsQR = require("jsqr");
const sharp = require("sharp");
const { viewer, networks } = require("../app/lib/phone.cjs");

test("LAN chooser prioritizes private physical IPv4 and excludes public and loopback addresses", () => {
  const entry = (address) => [
    { address, netmask: "255.255.255.0", family: "IPv4", internal: false },
  ];
  const list = networks({
    "vEthernet (WSL)": entry("172.29.0.1"),
    WiFi: entry("192.168.1.5"),
    WAN: entry("198.51.100.1"),
    local: entry("127.0.0.1"),
    vpn: entry("100.64.0.1"),
    off: entry("169.254.2.1"),
  });
  assert.deepEqual(
    list.map((x) => x.name),
    ["WiFi", "vEthernet (WSL)"],
  );
  assert.deepEqual(networks({}), []);
});

async function create(t) {
  const events = [];
  const server = viewer(
    { address: "127.0.0.1", netmask: "255.0.0.0" },
    "en",
    (kind) => events.push(kind),
  );
  t.after(() => server.close());
  const { qr } = await server.open();
  const { data, info } = await sharp(Buffer.from(qr.split(",")[1], "base64"))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const url = new URL(
    jsQR(new Uint8ClampedArray(data), info.width, info.height).data,
  );
  const post = (route, payload, origin = url.origin) =>
    fetch(url.origin + "/" + route, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: origin },
      body: JSON.stringify(payload),
    });
  const body = {
    key: url.hash.slice(1),
    attempt: "0123456789abcdef".repeat(2),
    sdp: "v=0\r\nm=video 9 UDP/TLS/RTP/SAVPF 96\r\na=recvonly\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n",
  };
  return { server, url, body, events, post };
}

test("viewer rejects untrusted origin, invalid pairing and extra media before any offer", async (t) => {
  const { server, url, post, body, events } = await create(t);
  const page = await fetch(url);
  assert.equal(page.headers.get("cache-control"), "no-store");
  assert(!(await page.text()).includes(body.key));
  assert.equal(
    (await post("join", body, "https://example.invalid")).status,
    403,
  );
  assert.equal((await post("join", { ...body, key: "wrong" })).status, 410);
  for (const sdp of [
    body.sdp + "m=audio 9 RTP/AVP 0\r\n",
    body.sdp.replace("recvonly", "sendrecv"),
    "",
    null,
  ]) {
    assert.equal((await post("join", { ...body, sdp })).status, 400);
  }
  assert.equal(server.approve(), false);
  assert.deepEqual(events, []);
});

test("viewer retries only the same attempt, consumes QR, requires approval and closes on leave", async (t) => {
  const { server, url, post, body, events } = await create(t);
  const guest = await (await post("join", body)).json();
  assert(guest.key && guest.key !== body.key);
  assert.deepEqual(await (await post("join", body)).json(), guest);
  assert.equal(
    (await post("join", { ...body, attempt: "a".repeat(32) })).status,
    410,
  );
  assert.equal((await post("answer", body)).status, 410);
  assert.equal(server.approve(), false);
  assert.deepEqual(await (await post("answer", guest)).json(), {});
  assert.equal((await post("join", body)).status, 410);
  assert(server.answer("v=0"));
  assert.equal(server.approved, false);
  assert.deepEqual(await (await post("answer", guest)).json(), {
    answer: "v=0",
  });
  assert(server.approve());
  assert.equal(server.approved, true);
  assert.equal((await post("leave", body)).status, 410);
  await post("leave", guest).catch(() => {});
  assert.equal(server.approved, false);
  assert.deepEqual(events, ["offer", "left"]);
  await assert.rejects(fetch(url.origin));
});
