<div align="center">

<img src="docs/images/orbit.png" width="84" alt="">

# Orbit Live

**Show ChatGPT a Windows app from your phone, or talk directly on your PC with the OpenAI API.**

**English** · [Português (Brasil)](README.pt-BR.md)

[**Download for Windows**](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Setup.exe) &nbsp; · &nbsp; [Portable ZIP](https://github.com/carbiecarbie/orbit-live/releases/latest/download/Orbit-Live-Portable-x64.zip) &nbsp; · &nbsp; [Release notes](https://github.com/carbiecarbie/orbit-live/releases/latest)

<img src="docs/images/conversation.png" width="860" alt="A voice conversation about a code error, with the shared window, live captions and estimated cost">

<sub>PC voice with the Programming profile. Orbit follows the light or dark theme in Windows.</sub>

</div>

Orbit Live is an independent Windows app based on [OpenAI’s GPT-Live example](https://github.com/openai/openai-agents-js/tree/main/examples/live). Choose **Phone** for ChatGPT on your phone or **PC voice** for a desktop session with the OpenAI API. Orbit remembers your choice. Both options are in the same download.

## Phone · no API key

![Connect a phone in Orbit Live](docs/first-run.png)

1. Run Orbit on Windows 11 x64. Use your home Wi-Fi on the phone. Your PC can use Ethernet on the same router.
2. In **Phone**, click **Show QR code**. Scan with your phone camera and open the link in Chrome or Safari.
3. Compare the six digits. Only if they match, click **They match, continue** and select a window or display.
4. In the ChatGPT mobile app, enable **Settings → Voice → Background conversations**, start Voice and choose **+ → Share screen**. On Android, select the browser **before** going full screen.
5. Return to the browser, turn the phone sideways and tap the video, then **Landscape**. Talk and listen on your phone. To finish, stop sharing in ChatGPT and select **Disconnect** in Orbit.

Use a trusted network. Orbit sends video only. Your [ChatGPT plan must support mobile screen sharing](https://help.openai.com/en/articles/20001274-chatgpt-voice) and its usage limits apply. The phone connects through its browser, with no extra viewer app. [Connection help and privacy](docs/guide.md#phone-mode)

## OpenAI API · voice on your PC

**API usage is billed separately from ChatGPT subscriptions.** Select **PC voice** for profiles, camera, microphone, captions and cost controls on your PC.

1. Run the installer, or extract the entire portable ZIP and open **Orbit Live.exe**. Both builds are unsigned and require Windows 11 x64.
2. Choose **Add API key** and enter a [project key](https://platform.openai.com/api-keys) with billing and GPT-Live access in the Windows dialog.
3. Open **Settings → Budget**. For a short trial, set the session cap to $1 and leave automatic stopping on. A zero cap means unlimited.
4. Pick a profile and click **Start session**. Confirm the microphone and start talking. **Camera** and **Screen** are off until you choose them.

The interface starts in Portuguese when Windows is in Portuguese, and in English otherwise. The default voice is Bossa and new installations follow the same rule for the conversation. Change it in **Assistant → Conversation language** or simply ask Orbit to switch. The interface language has its own setting under **General**.

## When you want the whole screen for something else

<img align="right" src="docs/images/compact.png" width="340" alt="Compact window with microphone, camera, sharing, interrupt, pause and end controls">

Use the diagonal arrows to keep a small set of controls above a game or editor. You can also assign global shortcuts and tuck the window into the tray.

**Closing the window keeps the call running.** Use **End** to stop capture, or right-click the tray icon and choose **Quit Orbit Live**.

<br clear="both">

## Make it yours

| [Assistant profiles](docs/images/profiles.png) | [Spending controls](docs/images/budget.png) |
| --- | --- |
| ![Voice, initiative and speech timing](docs/images/profiles.png) | ![Session and daily spending limits](docs/images/budget.png) |
| Start with Gaming, Programming, Learning or Casual. Set the voice, how readily Orbit responds, and which model handles harder questions. | Follow estimated costs during a call, set warning thresholds and review past sessions without saving transcripts. |

**Sharing two views.** Orbit places the camera in a corner of the shared screen and sends one video track. You can move, resize or mirror the inset. The preview shows the outgoing composition. Small text and quick gestures can be missed.

**What stays on your PC.** Windows protects your saved key. Orbit keeps preferences and cost history, but saves no recordings or conversation text. Selected media and instructions go to OpenAI under its [data controls](https://developers.openai.com/api/docs/guides/your-data).

## API call costs

| Mode | Per minute | 10 minutes |
| --- | ---: | ---: |
| Voice | $0.05 | $0.50 |
| Voice with video | $0.07 | $0.70 |
| Standby | $0.02 | $0.20 |

In Economy mode, silence can put the call on standby. Speak to wake it. **Mute and local pause can still cost money.** Delegated reasoning costs extra. Local estimates can lag behind actual charges. See [OpenAI pricing](https://developers.openai.com/api/docs/pricing#live-session-duration) and the [cost breakdown](docs/guide.md#costs-and-limits).

## Learn more

[User guide and troubleshooting](docs/guide.md) · [Build from source](docs/guide.md#development) · [Test results](docs/verification.md) · [Report a bug](https://github.com/carbiecarbie/orbit-live/issues)

[MIT license](LICENSE) · [OpenAI example license](app/OPENAI-LICENSE.txt) · [Lucide icons](app/LUCIDE-LICENSE.txt) · [National Park font](app/NATIONAL-PARK-LICENSE.txt)
