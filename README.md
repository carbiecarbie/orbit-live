<div align="center">

<img src="docs/images/orbit.png" width="84" alt="">

# Orbit Live

**Talk to GPT-Live while you play, code, or study on Windows 11.**

**English** · [Português (Brasil)](README.pt-BR.md)

[**Download for Windows**](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Setup.exe) &nbsp; · &nbsp; [Portable ZIP](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Portable-x64.zip) &nbsp; · &nbsp; [Release notes](https://github.com/carbiecarbie/orbit-live/releases/latest)

<img src="docs/images/conversation.png" width="860" alt="A voice conversation about playing by ear, with live captions and estimated cost">

<sub>Sample conversation using the Learning profile.</sub>

</div>

Share just the window you’re stuck on and ask a question out loud. If the answer starts going in the wrong direction, interrupt and steer the conversation. You can add your webcam, switch windows, or go back to voice only without hanging up.

Orbit Live is an independent Windows app built on OpenAI’s [GPT-Live example](https://github.com/openai/openai-agents-js/tree/main/examples/live). You bring your own OpenAI API key. **API usage is billed separately from ChatGPT subscriptions.**

## Your first call

1. Run the installer, or extract the entire portable ZIP and open **Orbit Live.exe**. Both builds are unsigned and require Windows 11 x64.
2. Choose **Add API key** and enter a [project key](https://platform.openai.com/api-keys) with billing and GPT-Live access in the Windows dialog.
3. Open **Settings → Budget**. For a short trial, set the session cap to $1 and leave automatic stopping on. A zero cap means unlimited.
4. Pick a profile and click **Start session**. Confirm the microphone and start talking. **Camera** and **Share** are off until you choose them.

The interface starts in English. The default voice is Bossa and the conversation starts in Brazilian Portuguese. Change **Assistant → Conversation language** to English or simply ask Orbit to switch. The interface language has its own setting under **General**.

## When you want the whole screen for something else

<img align="right" src="docs/images/compact.png" width="340" alt="Compact window with microphone, camera, sharing, interrupt, pause and end controls">

Use the diagonal arrows to keep a small set of controls above a game or editor. You can also assign global shortcuts and tuck the window into the tray.

**Closing the window keeps the call running.** Use **End session** to stop capture, or right-click the tray icon and choose **Quit Orbit Live**.

<br clear="both">

## Make it yours

| [Assistant profiles](docs/images/profiles.png) | [Spending controls](docs/images/budget.png) |
| --- | --- |
| ![Voice, initiative and speech timing](docs/images/profiles.png) | ![Session and daily spending limits](docs/images/budget.png) |
| Start with Gaming, Programming, Learning or Casual. Set the voice, how readily Orbit responds, and which model handles harder questions. | Follow estimated costs during a call, set warning thresholds and review past sessions without saving transcripts. |

**Sharing two views.** Orbit places the camera in a corner of the shared screen and sends one video track. You can move, resize or mirror the inset. The preview shows the outgoing composition. Small text and quick gestures can be missed.

**What stays on your PC.** Windows protects your saved key. Orbit keeps preferences and cost history, but saves no recordings or conversation text. Selected media and instructions go to OpenAI under its [data controls](https://developers.openai.com/api/docs/guides/your-data).

## What a call costs

| Mode | Per minute | 10 minutes |
| --- | ---: | ---: |
| Voice | $0.05 | $0.50 |
| Voice with video | $0.07 | $0.70 |
| Standby | $0.02 | $0.20 |

In Economy mode, silence can put the call on standby. Speak to wake it. **Mute and local pause can still cost money.** Delegated reasoning costs extra. Local estimates can lag behind actual charges. See [OpenAI pricing](https://developers.openai.com/api/docs/pricing#live-session-duration) and the [cost breakdown](docs/guide.md#costs-and-limits).

## Learn more

[User guide and troubleshooting](docs/guide.md) · [Build from source](docs/guide.md#development) · [Test results](docs/verification.md) · [Report a bug](https://github.com/carbiecarbie/orbit-live/issues)

[MIT license](LICENSE) · [OpenAI example license](app/OPENAI-LICENSE.txt) · [Lucide icons](app/LUCIDE-LICENSE.txt)
