const { app, BrowserWindow } = require("electron");
app.whenReady().then(async () => {
  const w = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true },
  });
  await w.loadURL("data:text/html,Orbit");
  console.log(
    await w.webContents.executeJavaScript(
      `(async()=>{const p=new RTCPeerConnection();p.addTransceiver('audio');p.addTransceiver('video',{direction:'sendonly'});p.createDataChannel('oai-events');const s=(await p.createOffer()).sdp;p.close();return JSON.stringify({codecs:[...new Set(RTCRtpSender.getCapabilities('video').codecs.map(c=>c.mimeType))],h264:/H264/i.test(s),audio:/m=audio/.test(s),video:/m=video/.test(s),data:/m=application/.test(s)})})()`,
    ),
  );
  console.log(app.getGPUFeatureStatus());
  app.quit();
});
