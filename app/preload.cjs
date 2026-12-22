const { contextBridge, ipcRenderer } = require("electron");
const actions = [
  "load",
  "phone",
  "save",
  "credential",
  "permission",
  "sources",
  "choose",
  "start",
  "end",
  "flags",
  "window",
  "history",
];
const api = Object.fromEntries(
  actions.map((k) => [
    k,
    (...args) => ipcRenderer.invoke("orbit:" + k, ...args),
  ]),
);
api.listen = (fn) => {
  ipcRenderer.on("orbit:event", (_, type, data) => fn(type, data));
};
contextBridge.exposeInMainWorld("orbit", api);
