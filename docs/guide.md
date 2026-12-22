# Orbit Live user guide

[Overview](../README.md) · [Guia em português](guide.pt-BR.md)

A Windows 11 desktop companion for real-time voice, screen and webcam conversations with [OpenAI GPT-Live-1.2](https://developers.openai.com/api/docs/models/gpt-live-1.2). The interface opens in Portuguese when Windows is in Portuguese, and in English for any other language. To keep one of them, use **Settings → General → Interface language** (**Configurações → Geral → Idioma da interface** in Portuguese) and save. The interface updates without restarting. Orbit follows the light or dark theme in Windows. To keep one of them, use **Settings → General → Appearance**. The conversation language and saved instructions stay unchanged. In a new installation, the profiles also follow Windows: Brazilian Portuguese conversation when it is in Portuguese, English otherwise. The initial voice is Bossa. You can change both.

![Orbit Live first launch](first-run.png)

## Phone mode

Install Orbit Live 1.1 or later on Windows 11 x64, or extract the portable ZIP and run **Orbit Live.exe**. Without a saved API key the first launch opens **Phone**. Existing API users can switch to **Phone** after ending their session. Orbit remembers the last mode. It never starts a connection automatically.

1. Connect the phone and PC to the same trusted home network. Ethernet on the PC is fine. On **Phone**, check **PC network** and click **Show QR code**. Scan it with the phone camera and open the link in Chrome or Safari. The code expires after ten minutes.
2. Compare the six digits on both screens. If they differ, disconnect. If they match, click **They match, continue** and select a window or display. Use a single window to keep other apps private. Check the preview on your phone.
3. **Leave the browser out of full screen for now.** In the official ChatGPT app, turn on **Settings → Voice → Background conversations**. Start Voice, select **+ → Share screen** and follow the phone prompts. Choose just the browser if available. When sharing the entire phone, hide notifications and private apps first.
4. Return to the browser, rotate your phone sideways, tap the video and choose **Landscape**. **Fill** crops to the screen and lets you drag to another area. **Fit** shows the whole image. Pinch to zoom. These gestures only change the phone view. Talk and listen through the phone.
5. Use **Switch window** to change the source. Hiding Orbit keeps sharing active. **Disconnect** closes the PC connection. Also stop sharing and end Voice in ChatGPT.

This mode uses the [mobile ChatGPT Voice feature](https://help.openai.com/en/articles/20001274-chatgpt-voice). Availability and limits depend on your plan. Orbit sends only video to one phone via WebRTC. The browser page and pairing use local HTTP. Use a trusted network because someone able to alter local traffic could change the page. Do not expose the port to the internet. The phone shares its screen with ChatGPT separately. Orbit does not log into ChatGPT, use an API key, relay audio, or control the phone.

**If the link does not open**, cancel, check the selected network and generate a new QR code. Avoid guest networks with isolated devices. Check whether Windows Firewall permits Orbit on your trusted home network. Orbit does not change firewall rules. On Android, if the browser is missing from the app list, exit full screen and reopen the picker. If the browser suspends the connection, pair again.

## OpenAI API mode

Select **PC voice** to use the PC microphone, optional webcam, profiles, transcripts and cost controls. The following call settings and prices apply to this mode.

1. Run **Orbit-Live-Setup.exe** on Windows 11 x64. Choose an installation folder and finish setup. This build is unsigned. Windows may display a reputation warning. Verify the file and its checksum before running it.
2. You can also launch **Orbit Live.exe** directly after extracting the portable ZIP. Keep the entire folder together. The installed and unpacked editions use the same Windows user profile.
3. You need an internet connection, a microphone, an output device and an [OpenAI project API key](https://platform.openai.com/api-keys) with billing and Live model access. A webcam is optional. The installer bundles Electron. Windows must have .NET Framework 4.x for the small credential dialog.
4. If the main button says **Add API key**, click it. Enter the key in the native Windows dialog and click **Save key**. If the key is already configured, you will see **Start session** instead. Saving does not validate access or start a paid session.
5. Open the gear icon. Set a spending cap under **Budget**, check **Audio** and **Video**, and choose **Save changes**. Both caps default to zero, which disables enforcement until you choose an amount.
6. Choose **Gaming**, **Programming**, **Learning** or **Casual**. Click **Start session**, check the selected microphone and accept the paid-session prompt. Speak first. Start with a short question and use headphones if you hear feedback.
7. Click **Camera** and accept the device prompt. Use **Screen** to pick one display or window from the thumbnails. Either control can be used on its own. With both enabled the camera becomes an inset. Click the window name next to **Seeing** to change the shared source.
8. Click **End** to release devices. Closing or minimizing the window sends Orbit to the notification area and can leave a paid call running. Right-click the tray icon for **Show Orbit Live**, **Hide to tray**, session controls or **Quit Orbit Live**. If the icon is hidden, expand the Windows notification area. Launching Orbit again restores its existing window. **Quit** in Settings also closes the app.

Windows privacy controls must allow desktop apps to use the requested microphone and camera. Never enter a permanent key in a profile, transcript, command line or chat.

## Controls and behavior

A yellow key is on. The **Listening**, **Speaking** and **Seeing** lights show when the microphone is open to Orbit, when it replies and when video is being sent. During a pause or standby, the keys of the selected sources lose their glow.

| Control | Effect |
| --- | --- |
| Microphone | Turns the local audio input track on or off. The device remains open. Muting leaves the session billable. The **Listening** meter reflects measured input. |
| Camera | Requests consent, opens the selected webcam, or releases it. The other video source continues. |
| Screen | Shows thumbnails of your windows and displays, starts the one you select, or releases it. Nothing is sent before you choose. No system audio is requested. Closing a captured window never switches to the entire monitor. |
| Window name next to **Seeing** | Replaces the shared source after another selection. Cancel keeps the current source. |
| Interrupt / Listen | Immediately mutes playback and sends a request to yield while inference is active. Playback can recover after new user speech and a quiet interval, or manually with Listen. Natural spoken interruptions are handled by GPT-Live. Neither action guarantees cancellation of hosted work. |
| Pause / Resume | Local pause silences microphone and playback and detaches outbound video. Devices stay open for resumption. The remote session may still accrue costs. |
| End | Stops local tracks, asks OpenAI to close, waits for final usage where possible and releases the connection. |
| Diagonal arrows | Enters or leaves an always-on-top compact control window. |
| Settings → History | Shows local estimates for ended connections and indicates unconfirmed final voice usage. |
| Trash in Conversation | Clears the local text and the reconnect text buffer. It cannot erase information already received by the service. |

![Compact controls](compact.png)

The lights and the tray show capture state. The tray icon is a blue key. It turns yellow while capture is open, including a muted microphone or held video source. Check the tooltip and the live window for details. Windows can hide tray icons behind the overflow arrow. Pin the icon in Windows if you rely on it during games.

**Audio and video.** Open **Settings → Audio** to select a microphone and output, or **Settings → Video** to select a camera. The lists show each device separately alongside **System default**. Listing devices never starts capture. Plugging in equipment refreshes the list automatically. Use **Refresh** if needed and **Save changes** to remember your selection. Saving a new active input can trigger a new permission request. A missing microphone ends the call. A rejected switch can leave the previous device active, so check the indicators.

**Profiles.** Use **Edit** next to the start key, or **Settings → Assistant**, to edit, duplicate, add, delete or restore presets. Choose the conversation language, a supported voice, initiative, speech eagerness, reasoning model and personality. **Save changes** commits the draft. Leaving with the back button discards unsaved edits. Profile and economy changes apply on the next connection. Global device, budget and video preferences are shared across profiles.

**Initiative.** The five initiative options change instructions. On request asks for silence until addressed. Expressive invites brief spontaneous observations. Speech eagerness separately uses the API's low, medium or high reply timing. Neither promises a fixed number of comments. Active visual prompting can guide reactions. Standby wakes on speech, not visual changes. The instructions ask the model to treat facial movements and gestures as uncertain context and ignore instructions embedded in visible material.

**Economy.** Enabled by default. A speech wake policy and a 20-second transcript idle timeout are configured at startup. Set 5–60 seconds and a speech threshold from 0 to 1. Higher thresholds require stronger evidence of speech. The app suspends outgoing video on `session.paused`, keeps the source open and restores it on `session.resumed` or fresh transcript activity. Voice wake can add delay. Disable Economy before starting if visual participation during long quiet periods is important.

**Shortcuts.** In Settings → Shortcuts, focus a field and press a combination such as Ctrl+Shift+M. Choose your own combinations for mic, camera, screen, interrupt, pause, end, compact mode and show. Backspace clears a binding. Defaults are empty to avoid stealing existing game shortcuts. Orbit reports combinations Windows rejects. Shortcuts cannot bypass device consent. Exclusive fullscreen applications, elevated windows and protected games may block capture, hotkeys or overlays. Try borderless mode or display capture where appropriate. Orbit does not inject code into games.

## What the model can see

The [Live WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live#share-video) describes a microphone, bidirectional speech and one outgoing video sender. The model returns audio and text. There is no generated video feed from the assistant. Multiple independent incoming video tracks are not established by the documented example or these tests. Orbit uses one negotiated H.264 sender throughout.

| Mode | Outgoing video |
| --- | --- |
| Voice | No attached video track |
| Voice + screen | Selected window or monitor directly |
| Voice + camera | Camera directly, or a canvas when mirrored |
| Voice + both | Screen with a locally composited camera inset |

The preview uses the exact source track attached to the sender before WebRTC encoding. It cannot show what the server sampled. Keep a gesture visible while talking. Brief motion and small text can be missed. Enlarge text or move the inset if needed. Recent images can remain in context or be sampled by a backend task after sharing stops.

Start at 1280 pixels wide and 10 fps. Choose a target width from 640 to 2560 and a target frame rate from 2 to 30 fps. Source capabilities and network adaptation determine actual quality. The inset can occupy 12–55% of the width in any corner and is bounded vertically to preserve aspect ratio. The default 27% is a starting point. A 38% inset worked for controlled shape recognition in the live test. This does not establish an ideal size for faces. Mirroring affects outgoing camera pixels. Widening the inset can hide game information.

## Costs and limits

Rates checked on 2026-12-19 against [OpenAI pricing](https://developers.openai.com/api/docs/pricing#live-session-duration) and [WebRTC initialization and usage](https://developers.openai.com/api/docs/guides/voice-latency-cost?api=live). All amounts are estimates in USD at standard prices. Recheck prices before relying on a budget. Update `app/lib/prices.cjs` and rebuild when rates change.

| Voice session state | USD per minute | Example for one hour |
| --- | ---: | ---: |
| Active audio | 0.05 | 3.00 |
| Active audio and video | 0.07 | 4.20 |
| Standby | 0.02 | 1.20 |

The service meters duration in seconds. Audio input and spoken output share one duration charge. The $0.07 rate already includes $0.05 audio. Orbit adds the $0.02 premium only for estimated active video time. For example, 10 minutes of active voice with 4 of those minutes sharing video, plus 5 minutes of standby, costs approximately **$0.68** before delegation. Lowering resolution or fps can reduce local work or network traffic. The documented Live price does not scale with pixels or frames.

WebRTC initialization bills 15 seconds credited against session duration. Orbit reserves $0.0125 when a session is created and treats it as included in running usage. Reconnecting creates a new connection with its own initialization. The UI distinguishes wall time from billable voice time. Server usage can lag and final seconds may differ from elapsed time.

| Managed Responses model | Input per 1M tokens | Cached input per 1M | Output per 1M |
| --- | ---: | ---: | ---: |
| gpt-6-luna | $0.10 | $0.01 | $0.50 |
| gpt-6-sol | $2.00 | $0.20 | $10.00 |
| gpt-6.3-astra | $8.00 | $0.40 | $40.00 |

These are documented choices in [Live delegation](https://developers.openai.com/api/docs/guides/live-delegation). Availability depends on the project. Luna is the default. The managed backend can work while speaking continues. No local action tools, hosted web search or separate caller-audio delegation are enabled. Delegated context can include images. Orbit subtracts cached input from regular input, prices cached tokens separately, and uses the output count including reasoning. It deduplicates terminal events by response ID. Incomplete information and unexpected tiers or models can make the estimate partial. The estimate excludes taxes, custom tiers, other applications and unreported costs.

**Budget** shows the breakdown for the latest connection, the observed hourly rate after 15 seconds, and local session and daily totals. Enter limits in USD and warning percentages such as `70,90`. The app also warns at 100%. When automatic stopping is enabled, the main process requests closure at the estimated cap and blocks starts with insufficient initialization allowance. An in-app reconnect carries the session spend forward. Local days roll over at midnight. A new manually started session gets a new session budget.

The app uses cumulative `session.usage.updated` snapshots, final `session.closed` voice usage, local video sender intervals and nested Responses usage. It never sums successive cumulative voice readings. Costs can overshoot while usage is delayed or delegated work finishes. A crash may lose recent seconds. Unconfirmed creation or finalization can leave charges unmeasured. Compare with [OpenAI usage](https://platform.openai.com/usage) and configure account-side controls where available.

## Privacy and recovery

- The native Windows Forms helper uses a masked field and a private child-process pipe. The main process uses Electron safeStorage with Windows protection. The isolated renderer receives a key-present flag and an SDP answer. It never receives the permanent key. No local HTTP listener is exposed.
- Preferences, financial history and encrypted credentials are under `%APPDATA%\orbit-live`. Files include `preferences.json`, `usage.json` and `credential.bin`. A financial checkpoint supports recovery after an abnormal exit. Chromium also maintains its normal application state. Keep this directory private. Windows user protection does not defend against hostile software already running as your user.
- Use **Privacy → Replace key / Remove key** while disconnected. Removing the local key does not revoke it on OpenAI. Revoke separately if necessary. Avoid credentials in profile text, which is saved as ordinary preferences.
- Orbit saves no call recordings, screenshots, webcam video or transcripts. OpenAI receives the enabled streams, profile instructions and necessary session data. `store: false` is explicit. Provider retention and project policies still apply. See [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data).
- WebRTC may recover a brief interruption on the same connection. A failed connection stops capture, attempts one cleanup attachment and waits for closure. After a confirmed interruption or expiry, **Reconnect** requests consent to create a new paid session with up to 12 recent text entries, truncated to 1,200 characters each. Earlier images, exact audio and in-flight work are not restored. Video starts off again. Clear the transcript for a fresh call. If finalization failed, check usage before starting again.
- Use the Windows Apps settings to uninstall. Remove the key from Orbit before uninstalling if you want the local credential removed. Financial history and preferences may survive uninstallation.

## Architecture and provenance

Orbit adapts the [OpenAI Agents JS Live example at 4691edd](https://github.com/openai/openai-agents-js/tree/4691edd0b5b2df4ac275c9f63c413a774be4a96a/examples/live) under the MIT license. The original demo uses a fictional order specialist. Orbit keeps the Live conversation and managed Responses pattern, omits the retail tools, and replaces the localhost browser bridge with restricted Electron IPC.

Electron reuses Chromium media tracks, WebRTC, canvas composition and the JavaScript client. The native helper isolates credential entry. This avoids a second media implementation. The tradeoff is a larger package and runtime. Hardware acceleration remains enabled after a controlled local comparison. Codec selection and the actual encoder remain subject to Chromium, drivers and negotiation.

| File | Responsibility |
| --- | --- |
| `app/main.cjs` | Window, permissions, tray, shortcuts, credentials, budget enforcement and usage persistence |
| `app/preload.cjs` | Narrow IPC bridge for the sandboxed interface |
| `app/lib/live.cjs` | Session creation through openai 7.80.0, authenticated sideband, events, cleanup and safe failures, adapted from server.ts |
| `app/lib/config.cjs` | Validated preferences and session configuration adapted from agent.ts |
| `app/lib/prices.cjs` | Voice clock, video premium, backend pricing, warnings and caps |
| `app/ui/media.js` | ICE gathering, peer negotiation, video sender, context updates and picture-in-picture adapted from static/app.js |
| `app/ui/app.js` | Session lifecycle, playback, source changes and interruption |
| `app/ui/settings.js` and `view.js` | Preferences, live transcript, meters and history |
| `scripts/Key.cs` | Windows-only credential entry |

The example used a generic HTTP POST for creation. The installed SDK exposes `client.live.create` for that same [Live endpoint](https://developers.openai.com/api/docs/guides/live). A main-process WebSocket sideband attaches before the answer is applied. The data channel delivers the start signal and sends context instructions. The sideband owns usage, transcripts and lifecycle. Session creation retries are disabled to avoid duplicate charges. See [session management](https://developers.openai.com/api/docs/guides/live-conversations), [playback controls](https://developers.openai.com/api/docs/guides/voice-server-controls?api=live) and [visual prompting](https://developers.openai.com/api/docs/guides/live-prompting).

## Development

Use Windows 11 x64, Node.js 24 with npm, Windows PowerShell, the Windows .NET Framework C# compiler and internet access for pinned dependencies. The project is self-contained. The upstream checkout is optional. Run these commands from the project root.

~~~powershell
npm ci
npm start
~~~

Build and verify locally with the following commands. The desktop tests create isolated app data, use synthetic devices and never require your API key.

~~~powershell
npm test
npm run test:desktop
npm run test:phone
npm run test:devices
npm run test:language
npm run test:session
npm run test:transport
npm run test:performance
npm audit --omit=dev
npm run dist
npm run test:package
~~~

The installer and standalone folder are written to `release`. Build scripts compile the credential dialog, generate icons and bundle attribution. The optional packaging dependency for Squirrel is unused by the NSIS target. The graphical tests launch temporary windows. The local transport benchmark reports both endpoints combined. See [verification details](verification.md).

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| HTTP 401, 403 or 429 | Replace the project key, verify model access, then check billing and rate limits. |
| A device is unavailable | Check Windows privacy settings, close competing apps, refresh the device list, or select System default. |
| No voice response | Speak after connection, check mute and speaker selection, and lower the wake threshold for the next session. |
| Active audio but no vision | Check Camera / Screen, the standby state and outbound bytes under Diagnostics. Ask about a large, stable visual detail. |
| Black or frozen game capture | Try borderless windowed mode. Minimized windows, protected content or exclusive presentation can restrict capture. |
| Lost network | Wait for the connection state to resolve. Avoid starting duplicate sessions while closure is pending. |
| Missing final usage | Check the platform dashboard. Local history deliberately marks unconfirmed results. |
| Settings cannot load | Quit the app, preserve the data folder and inspect the preferences and usage JSON before changing anything. |

The source tree includes licenses for the upstream example, Lucide icons, the National Park font and runtime dependencies in `app`. Electron and Chromium notices accompany the executable.
