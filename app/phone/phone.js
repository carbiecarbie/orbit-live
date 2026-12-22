for (const [id, en, pt] of [
  ["wide", "Landscape", "Deitar"],
  ["fit", "Fit", "Inteira"],
  ["fill", "Fill", "Preencher"],
  ["full", "Full screen", "Tela cheia"],
  ["leave", "Leave", "Sair"],
  ["title", "Connecting to your PC…", "Conectando ao PC…"],
  ["info", "Keep this page open.", "Mantenha esta página aberta."],
])
  $(id).textContent = tr(en, pt);
const ticket = fragment();
window.addEventListener("hashchange", () => {
  if (location.hash) location.reload();
});
let pc,
  key,
  done = false,
  active = false,
  timeout,
  hide;
const video = $("view");
const layout = setupLayout(video, () => {
  video.play().catch(() => {});
  actions();
});
function leave(
  msg = tr(
    "Scan a new QR code in Orbit Live.",
    "Escaneie o novo QR Code no computador.",
  ),
) {
  if (done) return;
  done = true;
  active = false;
  layout.clear();
  clearTimeout(timeout);
  pc?.close();
  video.srcObject = null;
  video.hidden = true;
  $("actions").hidden = true;
  $("digits").hidden = true;
  $("title").textContent = tr("Disconnected", "Sem conexão");
  $("info").textContent = msg;
  $("message").hidden = false;
  if (key)
    fetch("/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key }),
      keepalive: true,
    }).catch(() => {});
}
function actions() {
  if (!active) return;
  clearTimeout(hide);
  $("actions").hidden = false;
  hide = setTimeout(() => ($("actions").hidden = true), 3500);
}
async function connect() {
  if (!ticket) return leave();
  if (!window.RTCPeerConnection)
    return leave(
      tr(
        "Open the link in an up-to-date Chrome or Safari browser.",
        "Abra o código no Chrome ou Safari atualizado.",
      ),
    );
  pc = peer();
  const dc = pc.createDataChannel("pair");
  pc.addTransceiver("video", { direction: "recvonly" });
  dc.onmessage = ({ data }) => {
    if (done || !/^\d{3} \d{3}$/.test(data)) return;
    clearTimeout(timeout);
    $("title").textContent = tr("Compare with your PC", "Confira no PC");
    $("digits").textContent = data;
    $("digits").hidden = false;
    $("info").textContent = tr(
      "If the codes match, choose a window or screen in Orbit. In ChatGPT, share the browser before going full screen.",
      "Se os códigos forem iguais, escolha uma janela ou tela no Orbit. No ChatGPT, compartilhe o navegador antes de entrar em tela cheia.",
    );
  };
  dc.onclose = () =>
    leave(
      active
        ? tr(
            "Stop screen sharing in ChatGPT on this phone too.",
            "Pare o compartilhamento de tela também no ChatGPT deste celular.",
          )
        : undefined,
    );
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === "failed") leave();
  };
  pc.ontrack = (e) => {
    video.srcObject = new MediaStream([e.track]);
    video.onloadedmetadata = () => {
      if (!done && video.videoWidth) video.hidden = false;
    };
    video.play().catch(() => {
      $("info").textContent = tr(
        "Tap to start the video.",
        "Toque na tela para reproduzir o vídeo.",
      );
    });
  };
  video.onplaying = () => {
    if (done || !video.videoWidth) return;
    clearTimeout(timeout);
    active = true;
    $("message").hidden = true;
    video.hidden = false;
    layout.update();
    actions();
  };
  timeout = setTimeout(
    () =>
      leave(
        tr(
          "Check your Wi-Fi and scan a new code in Orbit.",
          "Confira a rede Wi-Fi e escaneie o novo código no PC.",
        ),
      ),
    52000,
  );
  const sdp = await gather(pc, await pc.createOffer());
  if (done) return;
  const attempt = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  $("info").textContent = tr(
    "Waiting for your PC…",
    "Aguardando resposta do computador…",
  );
  key = (await post("join", { key: ticket, sdp, attempt }, 2)).key;
  while (!done) {
    const { answer } = await post("answer", { key }, 2);
    if (answer) {
      $("info").textContent = tr(
        "Connecting over your local network…",
        "Abrindo o canal de vídeo na rede local…",
      );
      await pc.setRemoteDescription({ type: "answer", sdp: answer });
      break;
    }
    await pause(400);
  }
}
$("leave").onclick = () => leave();
$("message").onclick = () => video.play().catch(() => {});
video.addEventListener("pause", () => {
  if (active && !done && !document.hidden) {
    $("actions").hidden = false;
    video.play().catch(() => {});
  }
});
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !done && video.srcObject)
    video.play().catch(() => {});
});
window.addEventListener("pagehide", () => leave());
connect().catch((e) =>
  leave(
    e.message === "410"
      ? tr(
          "Code expired or already used. Scan a new one on your PC.",
          "QR Code expirado ou já utilizado. Escaneie o atual no PC.",
        )
      : key
        ? tr(
            "Video connection failed. Check your network and scan a new code.",
            "Não foi possível concluir a conexão de vídeo. Confira a rede e escaneie o novo código.",
          )
        : tr(
            "The PC did not respond. Check Wi-Fi and scan a new code.",
            "O PC não respondeu ao pareamento. Verifique o Wi-Fi e abra o QR Code atualizado.",
          ),
  ),
);
