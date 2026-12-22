// View-only transforms. The browser never sends gestures or input to the PC.
function setupLayout(video, tap) {
  let mode = "wide",
    offsetX = 0,
    offsetY = 0,
    scale = 1,
    angle = 0,
    hintTimer,
    firstView = true;
  let boundX = 0,
    boundY = 0,
    dragging = false,
    start,
    distance;
  const fingers = new Map();
  const limit = (value, max) => Math.min(max, Math.max(-max, value));
  const spacing = () => {
    const [a, b] = fingers.values();
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const fullscreen = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  function hint(text) {
    clearTimeout(hintTimer);
    $("hint").textContent = text;
    $("hint").hidden = !text;
    hintTimer = setTimeout(() => ($("hint").hidden = true), 3500);
  }
  function origin() {
    scale = 1;
    offsetX = offsetY = 0;
  }
  function update() {
    if (!video.videoWidth || video.hidden) return;
    const w = window.innerWidth,
      h = window.innerHeight;
    const sw = video.videoWidth,
      sh = video.videoHeight;
    const prev = angle;
    angle = mode === "wide" && h > w && sw > sh ? 90 : 0;
    if (prev !== angle) {
      origin();
      hint(
        angle
          ? tr(
              "Turn your phone sideways to see the whole window",
              "Vire o celular para ver a janela inteira",
            )
          : "",
      );
    }
    if (firstView) {
      firstView = false;
      hint(
        tr(
          "Share the browser in ChatGPT first. Then tap Landscape.",
          "Primeiro compartilhe o navegador no ChatGPT. Depois toque em Deitar.",
        ),
      );
    }
    const naturalW = angle ? sh : sw,
      naturalH = angle ? sw : sh;
    const size =
      scale *
      (mode === "fill" ? Math.max : Math.min)(w / naturalW, h / naturalH);
    boundX = Math.max(0, (naturalW * size - w) / 2);
    boundY = Math.max(0, (naturalH * size - h) / 2);
    offsetX = limit(offsetX, boundX);
    offsetY = limit(offsetY, boundY);
    video.style.width = sw * size + "px";
    video.style.height = sh * size + "px";
    video.style.transform =
      "translate(-50%, -50%) translate(" +
      offsetX +
      "px," +
      offsetY +
      "px) rotate(" +
      angle +
      "deg)";
    for (const id of ["fit", "fill", "wide"])
      $(id).setAttribute("aria-pressed", String(mode === id));
    $("full").textContent = fullscreen()
      ? tr("Exit full screen", "Sair da tela cheia")
      : tr("Full screen", "Tela cheia");
  }
  function release() {
    try {
      screen.orientation?.unlock?.();
    } catch {}
  }
  async function expand() {
    const root = document.documentElement;
    try {
      if (!fullscreen()) {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen)
          await root.webkitRequestFullscreen();
      }
    } catch {}
    update();
  }
  for (const name of ["fit", "fill", "wide"])
    $(name).onclick = async () => {
      mode = name;
      origin();
      hint("");
      update();
      $("actions").hidden = true;
      if (name === "wide") {
        await expand();
        if (mode !== "wide") return;
        try {
          await screen.orientation?.lock?.("landscape");
        } catch {}
        update();
        if (angle)
          hint(
            tr(
              "Turn your phone sideways to see the whole window",
              "Vire o celular para ver a janela inteira",
            ),
          );
      } else {
        release();
        if (name === "fill")
          hint(
            tr(
              "Drag to see more of the window",
              "Deslize para ver o restante da janela",
            ),
          );
      }
    };
  $("full").onclick = async () => {
    try {
      if (fullscreen()) {
        release();
        if (document.exitFullscreen) await document.exitFullscreen();
        else document.webkitExitFullscreen?.();
      } else if (
        document.documentElement.requestFullscreen ||
        document.documentElement.webkitRequestFullscreen
      )
        await expand();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else
        hint(
          tr(
            "Full screen is unavailable in this browser",
            "Este navegador não oferece tela cheia",
          ),
        );
    } catch {
      hint(
        tr(
          "Full screen unavailable in this browser",
          "Tela cheia indisponível neste navegador",
        ),
      );
    }
    $("actions").hidden = true;
    update();
  };
  // The parent covers the black bars too, so a tap anywhere opens the controls.
  const surface = $("surface");
  surface.onpointerdown = (e) => {
    if (e.button !== 0 || video.hidden) return;
    surface.setPointerCapture(e.pointerId);
    const p = { x: e.clientX, y: e.clientY };
    fingers.set(e.pointerId, p);
    if (fingers.size === 1) {
      start = p;
      dragging = false;
    }
    if (fingers.size === 2) {
      distance = spacing();
      dragging = true;
    }
  };
  surface.onpointermove = (e) => {
    const old = fingers.get(e.pointerId);
    if (!old) return;
    if (!dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 5)
      return;
    dragging = true;
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    $("actions").hidden = true;
    hint("");
    if (fingers.size === 1) {
      offsetX += e.clientX - old.x;
      offsetY += e.clientY - old.y;
    } else if (fingers.size === 2) {
      const n = spacing();
      if (distance > 0 && n > 0) {
        const before = scale;
        scale = Math.max(1, Math.min(5, (scale * n) / distance));
        offsetX *= scale / before;
        offsetY *= scale / before;
      }
      distance = n;
    }
    update();
  };
  surface.onpointerup = (e) => {
    if (!fingers.delete(e.pointerId) || dragging || fingers.size) return;
    if ($("actions").hidden) tap();
    else $("actions").hidden = true;
  };
  surface.onpointercancel = (e) => {
    fingers.delete(e.pointerId);
    dragging = true;
  };
  window.addEventListener("resize", update);
  video.addEventListener("resize", update);
  document.addEventListener("fullscreenchange", update);
  document.addEventListener("webkitfullscreenchange", update);
  return {
    update,
    clear() {
      release();
      hint("");
      fingers.clear();
    },
  };
}
