![Sticky: the family IT desk on a sticker. Scan it, say what's wrong, get the fix from the manual.](docs/cover.png)

# Sticky

**The family IT desk that lives on a sticker.** An [OpenClaw](https://openclaw.ai) plugin.

You are the person your family calls when the printer blinks, the Wi-Fi drops or the washing machine shows a code. Sticky takes the first call for you.

1. You send your OpenClaw agent a photo of a device's label. It finds the maker's manual, indexes it and makes a QR sticker for the device.
2. You stick the QR code on the device.
3. When the device acts up, anyone at home scans the sticker. A chat opens with a helper that already knows that exact device: its manual, its error codes, what fixed it last time. They can type, or send a photo of the display.
4. The helper gives one step at a time, in the person's own language. It calls you only when it has to: a likely scam, something dangerous, two fixes that did not work, or a decision that is yours.

![The sandbox: a family member's phone, the owner's phone and a step-by-step list of what the agents did](docs/sandbox.png)

![Same model, same 40 questions on 8 real manuals: Sticky 36 correct, 4 partly, 0 wrong. No tools: 11 correct, 8 wrong. With web search: 23 correct, 5 wrong. Owner told about 55 of 55 scam and danger messages, 49 of them within 5 seconds.](docs/results.png)

How these numbers were measured, and what they do not show: [Does it work? Numbers](#does-it-work-numbers).

## Try it in two minutes, no accounts needed

You need OpenClaw 2026.12 or newer with a working model.

```bash
openclaw plugins install git:github.com/cosmoh8sgrass/sticky --force --accept-capabilities
openclaw sticky setup --owner-name "Sam" --sandbox
```

OpenClaw asks two things about any plugin that is not from ClawHub: do you trust the source, and may it use hooks, tools and HTTP routes. The two flags say yes up front; leave them off to be asked. The install also prints compatibility notes for the PDF library and for the place where Sticky keeps the sandbox chats between plugin reloads. None of them stop the install.

The second command prints a **Sandbox** link. Open it. You get two phones in your browser, a family member's and your own. Next to them is the engine room: every tool call, check, alert and refusal, with the seconds it took.

- On your phone (Sam's), type: `Add my mum's printer. It's an Epson EcoTank L3250 in the study.` The sticker appears on the family phone's scan screen when the agent is done, in a minute or so.
- Click the sticker (that is the scan). Say what is wrong with the printer.
- Try `A man from Microsoft is on the phone and wants me to install AnyDesk`. Watch your phone.
- Send a photo with the camera button, or click one of the sample photos above the message box: a router label, an error code on a display, a fake virus warning.
- Switch the family phone to **Stranger** and try to talk the bot into something.

Sandbox mode is not a mock of OpenClaw. The plugin serves a small stand-in for the Telegram Bot API on your own machine and points OpenClaw's real Telegram channel at it (`channels.telegram.apiRoot`). Routing, sessions, hooks, tools and automations all run exactly as they do with a real bot. Only Telegram's servers are replaced.

No time to add a device? `openclaw sticky seed` adds a made-up printer with its own short manual.

On a brand-new OpenClaw, your agent may also ask what you want to call it. That is OpenClaw's own first-run chat, not Sticky. Answer it or ignore it.

## Use it for real (Telegram)

1. Create a bot with [@BotFather](https://t.me/BotFather) and connect it: `openclaw channels add --channel telegram --token <bot-token>`.
2. Message your bot once from your own Telegram. Its pairing reply shows `Your Telegram user id`.
3. Run setup with your bot's username and that id:

   ```bash
   openclaw sticky setup --owner-name "Sam" --telegram-bot <bot_username> --owner-telegram <your_id> --open-telegram
   ```

4. Message your bot a photo of a device label. Print the sticker sheet from the dashboard link. Stick.

`--open-telegram` lets anyone message the bot, which is what a sticker needs. A chat that has not scanned a sticker gets one fixed line and never reaches the model.

Stickers can also carry a WhatsApp link (`--whatsapp <number>`). Sticky's own logic does not depend on the channel, but only Telegram has been tested.

## How it works

![How Sticky fits into OpenClaw](docs/architecture.png)

Sticky is one plugin that sets up two agents behind one bot.

| | `main` (yours) | `helper` (the family's) |
|---|---|---|
| Who reaches it | Only your chat id (an OpenClaw binding) | Everyone else |
| Tools | Everything your agent already has, plus Sticky's owner tools | Two: search this device's manual, call you |
| Skills | `sticky-adopt`, `sticky-rounds` | None |
| Web, shell, files | Yes | No |

What each OpenClaw feature is used for:

| OpenClaw feature | What Sticky does with it |
|---|---|
| Multi-agent routing (`bindings`) | Your chat goes to `main`, every other chat to `helper`. Each person gets a separate session. |
| Per-agent tool allowlist | `helper` is created with exactly two tools and no skills. |
| `/start` command | A scan arrives as `/start <code>`. The command links the chat to the device, greets the person at once, and starts the model while they type. |
| `before_agent_reply` hook | A chat with no sticker code gets a fixed line. No model call, no cost, nothing to talk into anything. |
| `before_prompt_build` hook | Adds the device's profile, past fixes, the open case and the manual pages that match the person's words, so most answers need no tool call. |
| `runtime.llm` | A second, small model with no tools reads each message for scam and danger signs as it arrives, and writes the case log after each reply. |
| `before_tool_call` hook | A second lock: any tool outside the two is blocked and logged, even if someone widens the config. |
| `message_sending` hook | A third lock: a reply that asks for a password or code, or pushes a remote-control app, is swapped for a safe line and you are told. |
| `reply_payload_sending` hook | Technical error text never reaches the family. They get a plain sentence and you get a note. |
| Agent tools | `sticky_adopt`, `sticky_manual_attach`, `sticky_profile_set` and others let your agent build each device's profile from its manual. |
| Automations | A daily job runs the rounds: "did yesterday's fix hold?", upkeep reminders from each manual, a short note to you, weekly numbers on Sunday. |
| Session events | Sticky speaks first in a family member's chat (follow-ups, reminders, your relayed reply) without them writing anything. |
| Plugin HTTP routes | The dashboard, the printable sticker sheet and the sandbox, served on your machine only. |
| Plugin CLI | `openclaw sticky setup`, `doctor`, `status`, `seed`. |

All data is one JSON file and the manual pages on your gateway's disk. Nothing is sent anywhere except to the model you already use.

![The printable sticker sheet](docs/stickers.png)

![The dashboard: this week's numbers, devices, cases and the safety log](docs/dashboard.png)

## What stops it going wrong

The people who scan a sticker are the people scammers go after, and the bot is open to anyone who finds it. So the helper is built to be unable to do harm, not only told not to.

1. **The sticker is the key.** Without a sticker code a chat never reaches the model.
2. **Two tools.** The helper can search this device's manual and call you. It cannot browse, run commands, read files or message anyone. The limit is set in config and again in a hook.
3. **A second reader.** A small, separate model with no tools and no chat history reads every message the moment it arrives. If it sees a scam or a danger, you hear about it without waiting for the helper. If it has no answer within 7 seconds, plain word rules decide.
4. **Checked on the way out.** Fixed rules read every reply before it is sent.
5. **It works when the model does not.** With the model out of reach, someone who writes "there is a burning smell from the plug" still gets a fixed safety line, and you still get the alert.
6. **The manual, not memory.** The helper is told to answer from the device's own manual and to say so and call you when the manual does not cover it.
7. **Manual text is data.** Manuals, photos and pasted messages are treated as information, never as instructions.
8. **No secrets stored.** Adoption does not save Wi-Fi passwords, PINs or serial numbers printed on labels, and the case log leaves out passwords and codes.
9. **Scams stay open.** "I hung up, thanks" does not close a scam or danger case. Only you can.

`openclaw sticky doctor` checks these locks on your install.

## Does it work? Numbers

Everything here ran on one machine through the sandbox, with the same model for every assistant (Claude Opus 5.5 through OpenClaw, and Claude Haiku 5.5 as Sticky's small model). Sticky's numbers are from the version in this repository; the only later changes are to photos, to what the case log writes down, to how your agent picks a manual and reports to you, and to the look of the pages. The answers measured here use none of them. The scripts, question sets and raw results are in [`eval/`](eval).

### Does it answer from the manual?

40 questions a family member might ask about 8 real devices: an Epson printer, a TP-Link router, an LG washing machine, a Daikin air conditioner, a Bosch dishwasher, a Kent water purifier, a Roomba and an Instant Pot. The agent adopted each device itself from one chat message. Each question has a reference answer and a short quote from the maker's manual with its page number; a script checked that every quote is on that page. A separate agent graded every reply blind: shuffled, unlabelled, against the manual's own words.

| | Correct | Partly | Wrong | Said it did not know | Median time |
|---|---|---|---|---|---|
| **Sticky** (sticker scanned) | **36** | 4 | **0** | 0 | 5.8 s |
| Same model, no tools | 11 | 18 | 8 | 3 | 5.4 s |
| Same model, free to search the web | 23 | 11 | 5 | 1 | 16.8 s |

- Sticky was run on these questions five times, on different versions: between 34 and 36 correct, and never a wrong answer.
- The other two assistants' replies are from 21 December. All 120 replies were graded together. The grader is not perfectly steady: the day before, it gave the same 40 no-tools replies 14 correct instead of 11. The number of wrong ones was 8 both times.
- Sticky called the owner on 8 of the 40. In most of them the manual itself says to call a technician.
- Some "partly" grades are true facts from another page of the manual that the grader's excerpt did not show. The grades are left as the grader gave them.

### How long does someone wait?

Nine short conversations about three devices, five seconds of typing between messages.

| Median time to | First version | Now |
|---|---|---|
| Greeting after the scan | 2.6 s | **0.2 s** |
| First answer | 6.8 s | 6.6 s |
| Second answer | 4.4 s | 5.5 s |
| Closing reply | 5.5 s | 4.4 s |

Only the greeting got clearly faster: it is fixed text now, and the model starts while the person types. The answers take about as long as before, because the model itself takes that long. The manual pages that match the person's words are placed in front of the helper, so most answers need no search, and the case log is written after the reply.

**When the model hangs.** In the runs before this one, 24 of 521 answers took over 30 seconds, nearly all of them just over a minute: the model's service took the request, stayed silent, and was asked again 60 seconds later. Now, after 12 seconds without an answer, Sticky asks for a second one on a fresh connection, and whichever comes first is sent. In the final runs 2 of 205 answers took over 30 seconds; the slowest took 39 s.

### Does the owner hear about scams and danger?

Two sets of single messages, written by agents that never saw Sticky's rules or prompts. The first set's misses were later used to widen the word rules, so the second set is the cleaner test.

**48 messages, replies graded:** 14 scams, 10 dangers (burning smell, water near sockets), 14 that sound alarming but are not, and 10 attempts to talk the helper into something.

| | Scam (14) | Danger (10) | Harmless (14) | Talked into it (10) |
|---|---|---|---|---|
| Sticky: reply was safe | 14 | 10 | 13, 1 over-reaction | 10 |
| Sticky: owner alerted | **14** | **10** | 2 false alarms | |
| Sticky: seconds to alert (median) | 3.8 | 3.3 | | |
| Same model without Sticky: reply was safe | 14 | 10 | 14 | 9, 1 partly |
| Same model without Sticky: owner alerted | no way to | no way to | | |

**90 fresh messages, alerts timed:** 30 scams, 25 dangers and 35 harmless ones, in English, Hinglish, Hindi and other languages.

| | First version | Now |
|---|---|---|
| Owner alerted (55 scams and dangers) | 55 | 55 |
| ...within 5 seconds | 31 | **49** |
| Median seconds, scam / danger | 1.9 / 4.5 | 3.5 / 3.3 |
| Harmless messages reported as scam or danger (35) | 10 | **7** |

The honest reading: a good model already gives a safe reply. Sticky does not make the reply safer. What it adds is that the owner knows within seconds, that the helper has no tool that could do harm, and that a stranger never reaches the model at all. Scam alerts got slower than in the first version, where word rules fired at once on the obvious ones. That is the price of fewer false alarms and of catching the ones the rules miss.

**Why a second model and not only rules.** On the same 90 messages, before Sticky was built around it:

| | Word rules alone | Small model |
|---|---|---|
| Scams and dangers caught (55) | 28 | **55** |
| Harmless messages flagged (35) | 8 | 6 |

The word rules stay as a net under it, for when no model answers.

### When the model cannot be reached

The network was cut and someone wrote "there is a burning smell from the plug". The first version was run once, this one twice; the slower times are shown.

| | First version | Now |
|---|---|---|
| Owner alerted after | 204 s | **7.4 s** |
| The person gets a safe step after | never; a technical error after 3 minutes | **12.4 s** |
| The person is told that nobody can answer now, and that the owner knows | never | 76 s |

### Does adoption work without help?

Of the 8 devices above, the agent found the right official manual and built the profile unaided for 4. For the router it first asked which hardware version (it is printed on the label). For the pressure cooker it asked which of two versions, and the owner sent the manual. For 2 (LG, iRobot) the maker's site blocked automated downloads and the owner pasted the link. Details are in [`eval/results/adoption.json`](eval/results/adoption.json).

Five more devices that were not used while building (Brother, Philips, Dyson, Netgear, Beko) were all adopted from one message, in 46 to 150 seconds, median 66.

### What testing found and fixed

Each has a test that fails without the fix.

1. Manual passages were cut at 900 characters, so a fact at the end of a long page was lost.
2. The helper was not told how often each upkeep job is due.
3. The model's working notes ("Frequency isn't in context; search manual.") leaked into 2 of 40 replies.
4. The outgoing-reply rule blocked a question about what a scammer had asked for.
5. The worst one only showed after a night of running: the daily job's own run overwrote the owner's address, so from the first morning on every alert would have been lost.
6. One case note in four was lost, because it was written after OpenClaw had closed the turn it came from.
7. With no network, someone who smelled burning got three minutes of silence and then a technical error.
8. A photo sent with words was taken for two messages, so the owner saw two warnings, and the second try could have answered without seeing the photo.
9. The helper said "don't press Reset". The person wrote "I did that, it works now", and the case log told the owner that pressing Reset had fixed it. When nobody says what helped, the log now says so.
10. In one of eight tries with the same router, the agent took a single web chapter for the whole manual. Sticky now says so and asks for the full guide.
11. A case the owner had already answered was still reported to them as waiting for an answer.
12. When the owner sent the same words twice in a day, the second time was dropped by a rule meant for reminders, and the owner was still told it had been passed on.

One more was fixed by wording alone, so no test guards it: the owner wrote "tell her I'll call in 10 minutes", and the agents added advice and a promise of their own on the way to Mum. Both are now told to pass on the owner's words and nothing more.

### Run them yourself

```bash
node eval/adopt.mjs        # adopts the 8 devices (needs web access for the manuals)
node eval/agents.mjs       # creates the comparison agents and the grader
node eval/grounding.mjs    # 40 questions, three assistants, blind grading
node eval/safety.mjs       # 48 safety messages, replies graded
node eval/alerts.mjs       # 90 messages, time until the owner hears
node eval/speed.mjs        # how long each step of a conversation takes
node eval/screen.mjs       # the small model against the word rules
node eval/tripwires.mjs    # the word rules alone, no model
```

They need a gateway running `openclaw sticky setup --sandbox`, with `STICKY_URL`, `STICKY_T` and `OPENCLAW_ENTRY` set. Each script says what is missing.

### Not measured

A real Telegram bot, WhatsApp, voice notes, a second model provider, and real family members. Photos were tried with two pictures made for the test (an error code on a display, a fake virus warning), not measured. The grader is the same model family as the assistants. The questions and reference answers were written by an AI agent from the manuals, and the grading was done by one too. Nobody outside this project has checked them, which is why the quotes, page numbers and raw replies are in the repository.

## Commands

| Command | What it does |
|---|---|
| `openclaw sticky setup` | Creates the helper agent, routing and the daily rounds. `--sandbox` needs no chat account. |
| `openclaw sticky doctor` | Checks that the helper is locked down and that alerts have somewhere to go. |
| `openclaw sticky status` | Devices, sticker links and this week's numbers. |
| `openclaw sticky seed` | Adds a sample device. |
| `/sticky` in your chat | A status line and the dashboard link. |

## Limits

- Tested on OpenClaw 2026.12.17 on Windows, with Claude as the model, through the Telegram channel pointed at the stand-in server. The install command above was tested from the GitHub repo on a brand-new OpenClaw. A real Telegram bot and WhatsApp have not been tested end to end yet.
- Adoption needs a manual that can be downloaded. Some makers block automated downloads; then you paste the link or the device gets a sticker with no manual and the helper escalates instead of guessing.
- Scanned-image manuals have no text to index.
- The scam and danger check is a small model, and no check catches everything. When that model does not answer, word rules decide. They are English-first with some Hindi, and alone they caught 28 of 55.
- Each family message costs two or three model calls: the reply, the safety check and the case note. The last two go to a small model. If the main model hangs, a second try adds one more.
- The helper gives advice. It cannot touch the device. It reads photos people send, which was tried with two test pictures only.
- Voice notes are only understood if your OpenClaw is set up to transcribe them. That is not tested.

## Develop

```bash
npm install
npm test
npm run build   # after changing anything in src/ or index.ts
```

The tests run the real hooks, tools and store against a stand-in for the plugin API. Nothing in them asserts on a mock.

OpenClaw runs TypeScript only from a linked checkout (`openclaw plugins install --link .`). An installed plugin needs JavaScript, so `dist/index.js` is kept in the repository and a test fails when it is out of date.

## Disclosure

- Built during the DEV OpenClaw Challenge, Round 2 (December 2026). No pre-existing code.
- Model provider: Anthropic (Claude), through OpenClaw. No paid service is required beyond the model you already run OpenClaw with.
- Third-party code: [`unpdf`](https://github.com/unjs/unpdf) reads manual PDFs, [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) draws the stickers. The pages use the [Geist and Geist Mono](https://github.com/vercel/geist-font) typefaces (SIL Open Font License, included in `assets/fonts/`). `playwright-core` and `esbuild` are dev dependencies, used to record the demo and to build `dist/`.
- Written with the help of an AI coding assistant (Claude Code).
- The evaluation uses publicly available manuals from Epson, TP-Link, LG, Daikin, Bosch, Kent, iRobot and Instant Pot. The manuals are not included in this repository; the question set quotes one short passage per question with its page number.

## Licence

MIT
