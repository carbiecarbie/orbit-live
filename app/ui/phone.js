import { $, icon, toast } from "./view.js";
import { isPt } from "./locale.js";
import { gatherIce, source, stopStream } from "./media.js";

const api = window.orbit;
const tr = (en, pt) => (isPt() ? pt : en);
function button(id, symbol, name) {
  const b = $(id);
  b.innerHTML = icon(symbol);
  b.append(document.createTextNode(name));
}

export function phoneMode({ pick, render, restore }) {
  let session,
    drawn,
    reason = "",
    request = 0;
  async function addresses() {
    const n = $("network"),
      prev = n.value;
    const list = await api.phone("networks");
    n.replaceChildren(
      ...(Array.isArray(list) ? list : []).map(
        (x) => new Option(x.name + "  ·  " + x.address, x.address),
      ),
    );
    if ([...n.options].some((o) => o.value === prev)) n.value = prev;
  }
  addresses().catch(() => {});
  function paint() {
    const s = session,
      sharing = !!s?.stream,
      paired = !!s?.pin,
      approved = !!s?.approved,
      scan = !!s?.qr;
    const msg = {
      error: tr(
        "Check the network and try again.",
        "Confira a rede e tente de novo.",
      ),
      expired: tr(
        "Each code lasts 10 minutes. Show a new one to continue.",
        "Cada código vale por 10 minutos. Mostre outro para continuar.",
      ),
      left: tr(
        "Sharing stopped. Keep the browser open on your phone and connect again.",
        "A transmissão parou. Deixe o navegador aberto no celular e conecte de novo.",
      ),
      end: tr(
        "Stop screen sharing in ChatGPT too.",
        "Pare o compartilhamento também no ChatGPT.",
      ),
      network: tr(
        "Connect this PC to your home network and retry.",
        "Conecte o PC à rede de casa e tente de novo.",
      ),
      closed: tr(
        "Sharing stopped. Connect again to show another window.",
        "A transmissão parou. Conecte de novo para mostrar outra janela.",
      ),
    }[reason];
    const badge = sharing
      ? tr("Sending", "Enviando") + " " + s.source
      : approved
        ? tr("Nothing sent yet", "Nada enviado ainda")
        : paired
          ? tr("Compare the numbers", "Compare os números")
          : scan
            ? tr("Waiting for phone", "Aguardando o celular")
            : s
              ? tr("Connecting…", "Conectando…")
              : msg
                ? tr("Nothing is being sent", "Nada está sendo enviado")
                : tr("Ready to connect", "Pronto para conectar");
    $("linkBadge").textContent = badge;
    const step = sharing
      ? "share"
      : approved
        ? "ready"
        : paired
          ? "pair"
          : scan
            ? "scan"
            : s
              ? "wait"
              : msg
                ? "trouble"
                : "idle";
    $("linkCard").dataset.step = step;
    $("linkBadge").classList.toggle("on", sharing);
    $("devicesArt").hidden = step !== "idle";
    $("linkQr").hidden = !scan;
    $("linkPin").hidden = !paired || approved;
    $("linkPin").textContent = s?.pin || "";
    $("linkPreview").hidden = !sharing;
    $("linkTitle").textContent = sharing
      ? tr("Your phone can see this", "Imagem enviada ao celular")
      : approved
        ? tr("Phone confirmed", "Celular confirmado")
        : paired
          ? tr(
              "Does your phone show this same number?",
              "O celular mostra este mesmo número?",
            )
          : scan
            ? tr("Scan with your camera", "Escaneie com a câmera")
            : s
              ? tr("Connecting your phone…", "Conectando seu celular…")
              : ({
                  expired: tr("The code expired", "O código expirou"),
                  left: tr("Your phone disconnected", "O celular desconectou"),
                  end: tr("Disconnected", "Desconectado"),
                  network: tr("No network found", "Nenhuma rede encontrada"),
                  closed: tr("That window closed", "A janela foi fechada"),
                  error: tr("Couldn’t connect", "Não foi possível conectar"),
                }[reason] ??
                tr(
                  "Your PC screen in ChatGPT on your phone",
                  "A tela do PC no ChatGPT do seu celular",
                ));
    $("linkInfo").textContent = sharing
      ? tr(
          "Hiding Orbit keeps sharing active. Disconnect to stop.",
          "Ocultar o Orbit mantém a transmissão. Desconecte para parar.",
        )
      : approved
        ? tr(
            "Choose the window it will show.",
            "Escolha a janela que ele vai mostrar.",
          )
        : paired
          ? tr(
              "Only continue if you see the same code on your phone. Nothing is shared yet.",
              "Só continue se o código for igual ao do celular. Nenhuma imagem foi enviada ainda.",
            )
          : scan
            ? tr(
                "Open the link in Chrome or Safari. The code expires in 10 minutes.",
                "Abra o link no Chrome ou Safari. O código vale por 10 minutos.",
              )
            : s
              ? tr(
                  "Keep the browser open on your phone.",
                  "Deixe o navegador aberto no celular.",
                )
              : msg ||
                tr(
                  "ChatGPT can only see your phone’s own screen. Orbit brings the PC to it, with no API key. Your plan must include screen sharing in Voice.",
                  "O ChatGPT só vê a tela do próprio celular. O Orbit leva a do PC até lá, sem chave de API. Seu plano precisa incluir compartilhamento de tela na voz.",
                );
    $("linkMain").disabled = !!s && (s.busy || (!paired && !scan));
    $("linkStop").hidden = !s;
    $("linkStop").disabled = !!s && !s.id;
    button(
      "linkMain",
      sharing
        ? "refresh-cw"
        : paired
          ? "monitor-up"
          : scan
            ? "refresh-cw"
            : "qr-code",
      sharing
        ? tr("Switch window", "Trocar janela")
        : approved
          ? tr("Choose window", "Escolher janela")
          : paired
            ? tr("They match, continue", "É igual, continuar")
            : scan
              ? tr("New QR code", "Novo QR Code")
              : s
                ? tr("Connecting…", "Conectando…")
                : tr("Show QR code", "Mostrar QR Code"),
    );
    button(
      "linkStop",
      "x",
      sharing
        ? tr("Disconnect", "Desconectar")
        : paired && !approved
          ? tr("They don’t match", "Não é igual")
          : tr("Cancel", "Cancelar"),
    );
    $("linkMain").classList.toggle("go", !sharing && !scan);
    $("linkStop").classList.toggle("stop", sharing);
    $("guideTitle").hidden = !sharing;
    $("guideTitle").textContent = tr(
      "Now open ChatGPT",
      "Agora abra o ChatGPT",
    );
    const steps = sharing
      ? [
          [
            tr("Turn on background voice", "Ative a voz em segundo plano"),
            tr(
              "In ChatGPT: Settings → Voice → Background conversations.",
              "No ChatGPT: Configurações → Voz → Conversas em segundo plano.",
            ),
          ],
          [
            tr("Start a voice chat", "Inicie uma conversa por voz"),
            tr("Leave the browser open.", "Deixe o navegador aberto."),
          ],
          [
            tr("Share the screen", "Compartilhe a tela"),
            tr(
              "Tap + → Share screen. On Android, pick only the browser, before it goes full screen. If you share the whole phone, hide notifications.",
              "Toque em + → Compartilhar tela. No Android, escolha só o navegador, antes de pôr em tela cheia. Se for o celular inteiro, oculte as notificações.",
            ),
          ],
          [
            tr("Return to the browser", "Volte ao navegador"),
            tr(
              "Turn the phone sideways, tap the video, then Landscape. Ask ChatGPT what it sees.",
              "Vire o celular de lado, toque no vídeo e em Deitar. Pergunte ao ChatGPT o que ele vê.",
            ),
          ],
        ]
      : [
          [
            tr("Network", "Rede"),
            tr(
              "Connect your phone to your home Wi-Fi. The PC can use a cable on the same router.",
              "Use o Wi-Fi de casa no celular. O PC pode estar no cabo, no mesmo roteador.",
            ),
          ],
          [
            tr("Code", "Código"),
            paired
              ? tr(
                  "Continue only if the numbers match. Nothing has been sent yet.",
                  "Só continue se os números forem iguais. Nenhuma imagem foi enviada ainda.",
                )
              : scan
                ? tr(
                    "Scan it with your phone’s camera and open the link in Chrome or Safari. It lasts 10 minutes.",
                    "Escaneie com a câmera do celular e abra o link no Chrome ou Safari. Vale por 10 minutos.",
                  )
                : tr(
                    "Scan it with your phone’s camera and compare the numbers.",
                    "Escaneie com a câmera do celular e compare os números.",
                  ),
          ],
          [
            tr("Window", "Janela"),
            approved
              ? tr(
                  "Only the window you choose is sent.",
                  "Só a janela que você escolher é enviada.",
                )
              : tr(
                  "Choose what your phone will show.",
                  "Escolha o que o celular vai mostrar.",
                ),
          ],
          [
            "ChatGPT",
            tr(
              "On your phone, start Voice and share the screen.",
              "No celular, inicie a voz e compartilhe a tela.",
            ),
          ],
        ];
    const now = sharing ? -1 : approved ? 2 : s || reason === "expired" ? 1 : 0;
    const signature = JSON.stringify([steps, now]);
    if (signature !== drawn) {
      drawn = signature;
      $("steps").className = sharing ? "how" : "";
      $("steps").replaceChildren(
        ...steps.map(([title, detail], i) => {
          const li = document.createElement("li"),
            b = document.createElement("b"),
            p = document.createElement("p");
          b.textContent = title;
          p.textContent = detail;
          li.append(b, p);
          li.classList.toggle("current", i === now);
          li.classList.toggle("done", i < now);
          return li;
        }),
      );
    }
    $("network").hidden = sharing || paired || scan;
    $("network").disabled = !!s;
    $("networkLabel").textContent = sharing
      ? tr("Voice stays on your phone", "A voz fica no celular")
      : paired && !approved
        ? tr("Only approve your own phone", "Confirme apenas seu celular")
        : scan || approved
          ? $("network").selectedOptions[0]?.textContent
          : tr("PC network", "Rede do PC");
    $("networkHint").textContent = sharing
      ? tr(
          "Hiding Orbit keeps sharing active. When you finish, stop it in ChatGPT and in Orbit.",
          "Ocultar o Orbit mantém a transmissão. Ao terminar, encerre no ChatGPT e no Orbit.",
        )
      : scan
        ? tr(
            "Can’t connect? Check Windows Firewall or cancel to choose another network.",
            "Não conectou? Confira o firewall do Windows ou cancele para escolher outra rede.",
          )
        : tr(
            "Use a trusted network. Orbit sends video only, with no remote control.",
            "Use uma rede de confiança. O Orbit envia só vídeo, sem controle remoto.",
          );
  }
  function stop(why = "end") {
    const s = session;
    if (!s) return;
    reason = why;
    session = null;
    request++;
    clearTimeout(s.disconnect);
    if ($("picker").open) $("picker").close();
    $("linkQr").removeAttribute("src");
    $("linkPreview").srcObject = null;
    stopStream(s.stream);
    s.pc?.close();
    const end = s.id ? api.phone("close", s.id) : Promise.resolve();
    render();
    restore();
    return end;
  }
  async function begin() {
    if (session) return;
    const s = (session = { busy: true });
    const myRequest = ++request;
    reason = "";
    render();
    try {
      await addresses();
      if (myRequest !== request) return;
      if (!$("network").value) return stop("network");
      const data = await api.phone("open", $("network").value);
      if (session !== s) {
        if (data?.id) await api.phone("close", data.id);
        return;
      }
      if (!data?.id) return stop("error");
      s.id = data.id;
      s.qr = data.qr;
      s.busy = false;
      // An older notice would cover part of the code.
      $("message").hidden = true;
      $("linkQr").src = data.qr;
      render();
    } catch {
      if (session === s) stop("error");
    }
  }
  async function event(data) {
    const s = session;
    if (!s || s.id !== data.id) return;
    if (data.kind !== "offer") return stop(data.kind);
    s.qr = null;
    s.busy = true;
    $("linkQr").removeAttribute("src");
    render();
    const fail = () => {
      if (s === session) stop("left");
    };
    try {
      const pc = (s.pc = new RTCPeerConnection({
        iceServers: [],
        bundlePolicy: "max-bundle",
      }));
      pc.onconnectionstatechange = () => {
        if (s !== session) return;
        clearTimeout(s.disconnect);
        if (pc.connectionState === "failed") fail();
        else if (pc.connectionState === "disconnected")
          s.disconnect = setTimeout(fail, 20000);
      };
      pc.ondatachannel = ({ channel }) => {
        if (s !== session || s.channel || channel.label !== "pair") {
          channel.close();
          return;
        }
        s.channel = channel;
        channel.onclose = fail;
        const opened = () => {
          if (s !== session || s.pin) return;
          const n = String(
            100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000),
          );
          s.pin = n.slice(0, 3) + " " + n.slice(3);
          channel.send(s.pin);
          s.busy = false;
          render();
        };
        channel.onopen = opened;
        if (channel.readyState === "open") opened();
      };
      await pc.setRemoteDescription({ type: "offer", sdp: data.sdp });
      const tr = pc.getTransceivers()[0];
      tr.direction = "sendonly";
      s.sender = tr.sender;
      await pc.setLocalDescription(await pc.createAnswer());
      await gatherIce(pc);
      if (session !== s) return;
      if ((await api.phone("answer", s.id, pc.localDescription.sdp)) !== true)
        fail();
    } catch {
      if (session === s) stop("error");
    }
  }
  async function choose(s) {
    if (s.busy || !s.pin || s.channel?.readyState !== "open") return;
    s.busy = true;
    render();
    let next;
    try {
      if (!s.approved) {
        if ((await api.phone("approve", s.id)) !== true) {
          if (s === session) stop("error");
          return;
        }
        s.approved = true;
      }
      if (s !== session) return;
      render();
      const choice = await pick();
      if (
        !choice ||
        s !== session ||
        (await api.choose(choice.id)) !== true ||
        s !== session
      )
        return;
      next = await source("screen", { width: 1920, fps: 15 });
      if (s !== session) return;
      const track = next.getVideoTracks()[0];
      track.contentHint = "detail";
      await s.sender.replaceTrack(track);
      if (s !== session) return;
      stopStream(s.stream);
      s.stream = next;
      s.source = choice.name;
      $("linkPreview").srcObject = next;
      track.onended = () => {
        if (s === session && s.stream === next) stop("closed");
      };
      if (track.readyState === "ended") track.onended();
    } catch {
      if (s === session)
        toast(
          tr(
            "Could not share. Choose a different window.",
            "Não foi possível compartilhar. Escolha outra janela.",
          ),
        );
    } finally {
      if (next && s.stream !== next) stopStream(next);
      if (s === session) {
        s.busy = false;
        render();
      }
    }
  }
  $("linkMain").onclick = async () => {
    if (!session) return begin();
    if (session.qr) {
      await stop("");
      return begin();
    }
    return choose(session);
  };
  $("linkStop").onclick = () => stop(session?.stream ? "end" : "");
  return {
    paint,
    begin,
    stop,
    event,
    get id() {
      return session?.id;
    },
    get active() {
      return !!session;
    },
    get sharing() {
      return !!session?.stream;
    },
  };
}
