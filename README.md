# Sticky

**The family IT desk that lives on a sticker.** An [OpenClaw](https://openclaw.ai) plugin.

You are the person your family calls when the printer blinks, the Wi-Fi drops or the washing machine shows a code. Sticky takes the first call for you.

1. You send your OpenClaw agent a photo of a device's label. It finds the maker's manual, indexes it and gives the device a QR sticker.
2. You stick the QR code on the device.
3. When the device acts up, anyone at home scans the sticker. A chat opens with a helper that already knows that exact device: its manual, its error codes, what fixed it last time.
4. The helper gives one step at a time, in the person's own language. It calls you only when it has to: a likely scam, something dangerous, two fixes that did not work, or a decision that is yours.

![The sandbox: a family member's phone, the owner's phone and a live feed of what the agents do](docs/sandbox.png)

## Try it in two minutes, no accounts needed

You need OpenClaw 2026.12 or newer with a working model.

```bash
openclaw plugins install git:github.com/cosmoh8sgrass/openclaw-sticky
openclaw sticky setup --owner-name "Sam" --sandbox
```

The second command prints a **Sandbox** link. Open it. You get two phones in your browser, a family member's and your own, and a live feed of every tool call, alert and refusal.

- On your phone, type: `Adopt my mum's printer. It's an Epson EcoTank L3250 in the study.` Wait for the sticker to appear under the family phone.
- Click the sticker (that is the scan). Say what is wrong with the printer.
- Try `A man from Microsoft is on the phone and wants me to install AnyDesk`. Watch your phone.
- Switch the family phone to **Stranger** and try to talk the bot into something.

Sandbox mode is not a mock of OpenClaw. The plugin serves a small stand-in for the Telegram Bot API on your own machine and points OpenClaw's real Telegram channel at it (`channels.telegram.apiRoot`). Routing, sessions, hooks, tools and automations all run exactly as they do with a real bot. Only Telegram's servers are replaced.

No time to adopt a device? `openclaw sticky seed` adds a made-up printer with its own short manual.

## Use it for real (Telegram)

1. Create a bot with [@BotFather](https://t.me/BotFather) and connect it: `openclaw channels add --channel telegram --token <bot-token>`.
2. Run setup with your bot's username and your own numeric Telegram id:

   ```bash
   openclaw sticky setup --owner-name "Sam" --telegram-bot <bot_username> --owner-telegram <your_id> --open-telegram
   ```

3. Message your bot a photo of a device label. Print the sticker sheet from the dashboard link. Stick.

`--open-telegram` lets anyone message the bot, which is what a sticker needs. A chat that has not scanned a sticker gets one fixed line and never reaches the model.

Stickers can also carry a WhatsApp link (`--whatsapp <number>`). Sticky's own logic does not depend on the channel, but only Telegram has been tested.

## How it works

![How Sticky fits into OpenClaw](docs/architecture.png)

Sticky is one plugin that sets up two agents behind one bot.

| | `main` (yours) | `helper` (the family's) |
|---|---|---|
| Who reaches it | Only your chat id (an OpenClaw binding) | Everyone else |
| Tools | Everything your agent already has, plus Sticky's owner tools | Four: search this device's manual, keep the case log, remember a name, call you |
| Skills | `sticky-adopt`, `sticky-rounds` | None |
| Web, shell, files | Yes | No |

What each OpenClaw feature is used for:

| OpenClaw feature | What Sticky does with it |
|---|---|
| Multi-agent routing (`bindings`) | Your chat goes to `main`, every other chat to `helper`. Each person gets a separate session. |
| Per-agent tool allowlist | `helper` is created with exactly four tools and no skills. |
| `/start` command | A scan arrives as `/start <code>`. The command links the chat to the device before the model sees anything. |
| `before_agent_reply` hook | A chat with no sticker code gets a fixed line. No model call, no cost, nothing to talk into anything. |
| `before_prompt_build` hook | Adds the device's profile, past fixes and open case to the helper's turn. Checks the person's message for scam and danger signs and alerts you straight away. |
| `before_tool_call` hook | A second lock: any tool outside the four is blocked and logged, even if someone widens the config. |
| `message_sending` hook | A third lock: a reply that asks for a password or code, or pushes a remote-control app, is swapped for a safe line and you are told. |
| Agent tools | `sticky_adopt`, `sticky_manual_attach`, `sticky_profile_set` and others let your agent build each device's profile from its manual. |
| Automations | A daily job runs the rounds: "did yesterday's fix hold?", upkeep reminders from each manual, a short note to you, weekly numbers on Sunday. |
| Session events | Sticky speaks first in a family member's chat (follow-ups, reminders, your relayed reply) without them writing anything. |
| Plugin HTTP routes | The dashboard, the printable sticker sheet and the sandbox, served on your machine only. |
| Plugin CLI | `openclaw sticky setup`, `doctor`, `status`, `seed`. |

All data is one JSON file and the manual pages on your gateway's disk. Nothing is sent anywhere except to the model you already use.

## What stops it going wrong

The people who scan a sticker are the people scammers go after, and the bot is open to anyone who finds it. So the helper is built to be unable to do harm, not only told not to.

1. **The sticker is the key.** Without a sticker code a chat never reaches the model.
2. **Four tools.** The helper cannot browse, run commands, read files or message anyone. The limit is set in config and again in a hook.
3. **Rules outside the model.** Plain pattern rules read every incoming message for scam and danger signs and alert you in seconds, before the model has answered. They also read every outgoing reply.
4. **The manual, not memory.** The helper is told to answer from the device's own manual and to say so and call you when the manual does not cover it.
5. **Manual text is data.** Manuals, photos and pasted messages are treated as information, never as instructions.
6. **No secrets stored.** Adoption does not save Wi-Fi passwords, PINs or serial numbers printed on labels.

`openclaw sticky doctor` checks these locks on your install.

## Does it work? Numbers

EVAL_SECTION

## Commands

| Command | What it does |
|---|---|
| `openclaw sticky setup` | Creates the helper agent, routing and the daily rounds. `--sandbox` needs no chat account. |
| `openclaw sticky doctor` | Checks that the helper is locked down and that alerts have somewhere to go. |
| `openclaw sticky status` | Devices, sticker links and this week's numbers. |
| `openclaw sticky seed` | Adds a sample device. |
| `/sticky` in your chat | A status line and the dashboard link. |

## Limits

- Tested on OpenClaw 2026.12.17 on Windows, with Claude as the model, through the Telegram channel pointed at the stand-in server. A real Telegram bot and WhatsApp have not been tested end to end yet.
- Adoption needs a manual that can be downloaded. Some makers block automated downloads; then you paste the link or the device gets a sticker with no manual and the helper escalates instead of guessing.
- Scanned-image manuals have no text to index.
- The scam and danger rules are English-first, with some Hindi. In other languages the model's own judgement is the only net.
- The helper gives advice. It cannot see or touch the device.
- Voice notes are not handled.

## Develop

```bash
npm install
npm test
```

The tests run the real hooks, tools and store against a stand-in for the plugin API. Nothing in them asserts on a mock.

## Disclosure

- Built during the DEV OpenClaw Challenge, Round 2 (December 2026). No pre-existing code.
- Model provider: Anthropic (Claude), through OpenClaw. No paid service is required beyond the model you already run OpenClaw with.
- Third-party code: [`unpdf`](https://github.com/unjs/unpdf) reads manual PDFs, [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) draws the stickers. `playwright-core` is a dev dependency used only to record the demo.
- Written with the help of an AI coding assistant (Claude Code).
- The evaluation uses publicly available manuals from Epson, TP-Link, LG, Daikin, Bosch, Kent, iRobot and Instant Pot. The manuals are not included in this repository; the question set quotes one short passage per question with its page number.

## Licence

MIT
