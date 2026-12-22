const tr = (en, pt) => (document.documentElement.lang === "pt-BR" ? pt : en);
const $ = (id) => document.getElementById(id);
async function post(path, body, retries = 0) {
  let response;
  try {
    response = await fetch("/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5500),
    });
    if (response.ok) return await response.json();
  } catch (e) {
    if (!retries) throw e;
    await pause(650);
    return post(path, body, retries - 1);
  }
  throw Error(String(response.status));
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function gather(pc, description) {
  await pc.setLocalDescription(description);
  for (let i = 0; i < 50 && pc.iceGatheringState !== "complete"; i++)
    await pause(100);
  return pc.localDescription.sdp;
}
function peer() {
  return new RTCPeerConnection({ iceServers: [], bundlePolicy: "max-bundle" });
}
function fragment() {
  const key = location.hash.slice(1);
  history.replaceState(null, "", location.pathname);
  return key;
}
