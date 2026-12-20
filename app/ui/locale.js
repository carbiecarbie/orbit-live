let dict = {},
  locale = "en";
export const isPt = () => locale === "pt-BR";
export const t = (s) => (isPt() && Object.hasOwn(dict, s) ? dict[s] : s);
const originals = [];
export function initLanguage(state) {
  dict = state.translations;
  const nodes = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode,
      source = node.data.trim().replace(/\s+/g, " ");
    if (Object.hasOwn(dict, source))
      originals.push(() => (node.data = t(source)));
  }
  for (const el of document.querySelectorAll("[title]")) {
    const s = el.title;
    originals.push(() => (el.title = t(s)));
  }
  setLanguage(state.prefs.locale);
}
export function setLanguage(value) {
  locale = value;
  document.documentElement.lang = value;
  originals.forEach((fn) => fn());
  document
    .querySelectorAll("#feed b.user")
    .forEach((el) => (el.textContent = t("You")));
}
export function translateFields(root) {
  if (!isPt()) return;
  const nodes = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (nodes.nextNode()) {
    const node = nodes.currentNode;
    if (
      node.parentElement.closest(
        "textarea,#f-mic option:not([value='']),#f-camera option:not([value='']),#f-speaker option:not([value='']),#f-voice,#f-locale,#f-selected",
      )
    )
      continue;
    const s = node.data.trim();
    if (s) node.data = t(s);
  }
  for (const el of root.querySelectorAll("[placeholder]"))
    el.placeholder = t(el.placeholder);
}
export function notice(s) {
  if (!isPt()) return s;
  return t(s)
    .replace("Session ended (", "Sessão encerrada (")
    .replace("Live command failed (", "Erro no comando do Live (")
    .replace("Daily budget reached", "Orçamento diário atingiu")
    .replace("Session budget reached", "Orçamento da sessão atingiu")
    .replace(
      "Shortcut in use or unavailable:",
      "Atalho em uso ou indisponível:",
    )
    .replace("Unavailable shortcuts:", "Atalhos indisponíveis:")
    .replace("camera capture stopped.", "Captura da câmera encerrada.")
    .replace("screen capture stopped.", "Captura da tela encerrada.")
    .replace(
      "Replace the API key in Privacy.",
      "Substitua a chave em Privacidade.",
    )
    .replace(
      "Check project access to GPT-Live.",
      "Confira o acesso ao GPT-Live.",
    )
    .replace(
      "Check model availability.",
      "Confira a disponibilidade do modelo.",
    )
    .replace(
      "Check quota and rate limits.",
      "Confira a cota e os limites de uso.",
    )
    .replace("Try again later.", "Tente novamente mais tarde.")
    .replace(
      "Check the Live model, voice, backend and SDP.",
      "Confira o modelo, a voz, a delegação e o SDP.",
    );
}
