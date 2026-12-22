# Verification record

## Phone mode · 1.1.0

On 2026-12-21, the Windows app paired with a separate Edge browser in a mobile viewport over a private IPv4 address. The test decoded the displayed QR, checked one-time pairing and matching digits, rejected one connection and retried a lost response. No display capture began before source selection. The receiver displayed two successive colors from a generated Windows window and received no audio track. The test also exercised rotation, panning, compact mode, disconnection, persistence, API isolation and closing the local listener. No API usage was recorded. The API regression test used a simulated service.

**Manual test on Android.** On 2026-12-21, the tester confirmed that Phone mode worked on a physical Android phone with Orbit Live 1.1.0. This confirms the integrated Windows app on that setup. iPhone compatibility and Windows Firewall prompts on other PCs remain unverified.

## Earlier API tests

Tested on 2026-12-19 UTC on Windows 11 build 26300, Ryzen 7 5800X3D (16 logical processors), RTX 5080. The project uses Electron 45.8.2, OpenAI JS 7.80.0 and ws 8.23.4. The reference checkout is [OpenAI Agents JS 4691edd](https://github.com/openai/openai-agents-js/tree/4691edd0b5b2df4ac275c9f63c413a774be4a96a/examples/live). No personal microphone, camera or desktop content was used during these tests.

## Authenticated tests

Two WebRTC calls used Windows speech synthesis and generated images. The test client imported the shipping session, signaling and media modules. It replaced physical inputs with a synthesized audio track and two canvases and kept playback inaudible. It used the English Marin voice, a speech wake policy, 7-second idle timeout and Luna delegation. The application defaults are Bossa, Brazilian Portuguese and 20 seconds.

| Observation | First call | Second call after correction |
| --- | --- | --- |
| Session start and transcript fragments | Received in both directions | Received in both directions |
| Local elapsed time from session creation | 42.16 s | 36.43 s |
| Final usage from Live | 36 s active, 1 s standby | 30 s active, 1 s standby |
| Video | Zero bytes | H.264, 106,452 outbound bytes by last sample |
| Returned audio | 195,640 bytes at last sample | 145,531 bytes and nonzero decoded amplitude |
| Backend usage | 3 completed tasks, 2,662 input and 300 output tokens | No delegation |
| Estimated total | $0.030750 | $0.035333 |
| Closure | Confirmed | Confirmed |

**Failure and fix.** The first version assumed speech wake would always deliver a session.resumed event before a frame should be sent. Speech and captions arrived without that initial sideband event. The sender stayed detached. The assistant reported that it could not see a frame. The app now starts with video eligible after session.started, suspends on an observed session.paused and accepts fresh transcript activity as additional evidence of a wake. An offline test reproduces an absent initial event and a wake without a resume notification. The second probe also instructed the assistant to answer simple visual questions directly.

**Independent visual check.** The synthetic voice asked for the number and the color and shape in the smaller box. It never supplied the expected numbers, colors or shapes. The transmitted composition used a 38% lower-right inset at 1280 × 720, targeting 10 fps. The model correctly reported 87 and a red circle, then 34 and a green square after a change in both sources. A measured decoded audio peak was approximately 0.322. The service signaled standby and outbound fps fell to zero. No human listened to the synthetic call. The expected values were checked against the returned transcript.

Live reported the usage totals. Video duration is inferred and dollar amounts are estimates. The authenticated tests used a separate harness. The public test suite runs offline.

## Local coverage

- 15 Node tests exercise schema bounds, session payloads and history, cached-token accounting, initialization, daily rollover, budgets, transcript deduplication, missing wake notifications, cleanup and redacted startup errors.
- The Windows native credential test checked the masked field and pipe with a dummy value. The real registration used OS-protected storage. A separate process successfully decrypted it without the renderer receiving it.
- Desktop tests in development and the unpacked app cover launch without a key, sandbox boundaries, denied microphone capture before consent, profiles, settings pages, budget persistence, the tray and compact always-on-top behavior.
- The session harness uses fake Chromium mic and camera sources and a generated blue window selected via Electron's Windows display capture handler. A local peer and controlled sideband events exercise mute, independent sharing, standby, resume, local pause, interrupt, live captions, end, release, ledger persistence and automatic shutdown on a delegated-cost event.
- A local H.264 peer checks decoded pixels in the main area and inset before and after mirroring and with preview hidden. The sender stays attached across source changes. Suspension produced zero added video bytes over the measurement window. A separate stability pass toggled composition 60 times and verified incoming audio bytes and stopped tracks at teardown.

## Performance comparison

Use `npm run test:performance`. Each variant runs the same 1280 × 720 synthetic sources and local peer at a 10 fps target in a hidden window. Each phase lasts 6.5 seconds. Electron process CPU readings and working sets are summed every 500 ms and averaged after dropping the first observation in each phase. This includes the sender, receiver and GPU process where present. Shared working sets can count shared memory more than once. Phase order and warmed caches affect later measurements.

| Phase | Default CPU | Default working set | Software CPU | Software working set |
| --- | ---: | ---: | ---: | ---: |
| Loaded harness, no call | 0.57% | 314 MiB | 0.05% | 284 MiB |
| Voice | 0.26% | 414 MiB | 0.29% | 367 MiB |
| Screen | 0.75% | 465 MiB | 0.89% | 417 MiB |
| Screen and inset | 1.25% | 529 MiB | 1.49% | 729 MiB |
| Mirrored inset | 1.21% | 538 MiB | 1.59% | 931 MiB |
| Hidden preview | 1.17% | 547 MiB | 1.37% | 944 MiB |
| Suspended video | 0.63% | 547 MiB | 0.62% | 946 MiB |
| Resumed composition | 1.17% | 559 MiB | 1.45% | 942 MiB |
| Camera only | 0.64% | 567 MiB | 0.70% | 915 MiB |

The default path encoded 65 composite frames and the software variant encoded 66 in the same phase. Default acceleration stays enabled because the composed phases used less CPU and working set with comparable frame delivery. Electron reported video encoding enabled. The exact hardware encoder was not exposed. These short measurements do not establish memory stability over hours.

## Remaining verification limits

- Physical echo cancellation, actual headphone output, hot-plug behavior across hardware, real facial expressions, naturally timed interruptions and spontaneous commentary need human trials. No real game, anticheat, multi-monitor capture or exclusive fullscreen session was tested.
- CPU and memory measurements cover the synthetic harness. No actual game frame times, VRAM attribution, hardware encoder utilization, external packet-loss test, full-day run or long-term memory trend was measured.
- Reconnect and failure paths were exercised with controlled events. Recovery does not guarantee preservation of a hosted task, an earlier video frame or exact conversational timing. Only Luna and Marin were exercised remotely.
- The production dependency audit reported zero findings. The full development audit reported 10 moderate entries stemming from a legacy glob dependency in packaging tools. They are excluded from the runtime bundle. Reassess when upgrading the packager. The local executable and installer have no Authenticode certificate.
- Verify model access, pricing and retention at deployment using [Live](https://developers.openai.com/api/docs/guides/live), [WebRTC](https://developers.openai.com/api/docs/guides/voice-webrtc?api=live), [GPT-Live-1.2](https://developers.openai.com/api/docs/models/gpt-live-1.2) and [pricing](https://developers.openai.com/api/docs/pricing#live-session-duration).

## 1.0.1 device selection regression

With 1.0.0, the microphone list showed only System default before capture permission, while the output selector was populated. Version 1.0.1 makes input names and IDs available to the local settings page and requires a separate one-time grant for capture. A camera shortcut and the saved camera identifier now use their own form values.

Run `npm run test:devices` for two simulated microphone inputs, exact-device capture, denial before and after one grant, refresh, a synthetic device-change event, and persistence across restart. On a machine with at least one input and output, `node tests/devices.mjs --inventory` exercises hardware discovery with capture blocked and isolated preferences. Add `--packaged` to test the executable. These tests did not record from a physical microphone.
