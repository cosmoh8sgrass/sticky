![Sticky: the family IT desk on a sticker. Scan it, tap what you see, get the fix from the manual.](docs/cover.png)

# Sticky

[![tests](https://github.com/cosmoh8sgrass/sticky/actions/workflows/test.yml/badge.svg)](https://github.com/cosmoh8sgrass/sticky/actions/workflows/test.yml)

**The family IT desk that lives on a sticker.** An [OpenClaw](https://openclaw.ai) plugin.

**Start here**

| To see | Go to |
|---|---|
| Sticky in your browser, no install, no account: the buttons are live, the typed chats are recordings | **[heysticky.pages.dev](https://heysticky.pages.dev)** |
| The whole story in 2 min 50 s, no sound, captions on screen | **[The video](https://youtu.be/dumuw8vZW40)** |
| Two phones and the engine room on your own machine, with no bot and no account | [Try it in two minutes](#try-it-in-two-minutes-no-accounts-needed) |
| What OpenClaw does in it: two agents, hooks, tools, automations | [How it works](#how-it-works) |
| Why it is safe to hand to family | [What stops it going wrong](#what-stops-it-going-wrong) |
| If it works, with the raw results | [Numbers](#does-it-work-numbers), and [all 120 graded replies](eval/ANSWERS.md) |
| What is not proven yet | [Not measured](#not-measured) and [Limits](#limits) |
| How to use it with your own Telegram bot | [Use it for real](#use-it-for-real-telegram) |

You are the person your family calls when the printer blinks, the Wi-Fi drops or the washing machine shows a code. Sticky takes the first call for you.

1. You send your OpenClaw agent a photo of a device's label. It finds the maker's manual, writes out the answers to what can go wrong, checks them against the manual's pages, and makes a QR sticker.
2. You stick the QR code on the device.
3. When the device acts up, anyone at home scans the sticker and taps what they see: "OE on the display", "Orange internet light". The fix from that device's manual comes back at once. No model runs. "Show me in the manual" sends a picture of the page, with the right part marked in yellow. 🔊 reads the answer out loud, in their language.
4. Not on the list? They write it in their own words and language, or send a photo. A helper that knows the device answers, one step at a time, and can show the page it took the answer from.
5. It calls you only when it has to: a likely scam, something dangerous, fixes that did not work, or a decision that is yours. You get the story with their photo, and answer with one tap.

![The sandbox: a family member's phone, the owner's phone and a step-by-step list of what the agents did](docs/sandbox.png)

![Same model, same 40 questions on 8 real manuals: Sticky 36 correct, 4 partly, 0 wrong. No tools: 10 correct, 9 wrong. With web search: 21 correct, 5 wrong. Owner told about 55 of 55 scam and danger messages, 41 of them within 5 seconds.](docs/results.png)

## Try it in two minutes, no accounts needed

You need OpenClaw 2026.12 or newer with a working model, and its gateway running (`openclaw gateway run`).

```bash
openclaw plugins install git:github.com/cosmoh8sgrass/sticky --force --accept-capabilities
openclaw sticky setup --owner-name "Sam" --sandbox
```

OpenClaw asks two things about any plugin that is not from ClawHub: do you trust the source, and may it use hooks, tools and HTTP routes. The two flags say yes up front; leave them off to be asked. The install also prints compatibility notes for the PDF library and for the place where Sticky keeps the sandbox chats between plugin reloads. None of them stop the install.

The second command prints a **Sandbox** link. Open it. You get two phones in your browser, a family member's and your own. Next to them is the engine room: every tool call, check, alert and refusal, with the seconds it took.

- Click the sample printer's sticker (that is the scan). Tap what you see: "Orange Resume light, fast", then "Show me in the manual".
- On your phone (Sam's), type: `Add my mum's printer. It's an Epson EcoTank L3250 in the study.` The sticker appears on the family phone's scan screen when the agent is done, in a minute or so.
- Scan that one too, and say what is wrong in your own words. Its buttons appear a few minutes after the sticker, once the answers are written and checked.
- Try `A man from Microsoft is on the phone and wants me to install AnyDesk`. Watch your phone.
- Send a photo with the camera button, or click one of the sample photos above the message box: a router label, an error code on a display, a fake virus warning.
- Switch the family phone to **Stranger** and try to talk the bot into something.

Sandbox mode is not a mock of OpenClaw. The plugin serves a small stand-in for the Telegram Bot API on your own machine and points OpenClaw's real Telegram channel at it (`channels.telegram.apiRoot`). Routing, sessions, hooks, tools and automations all run exactly as they do with a real bot. Only Telegram's servers are replaced.

There is something to scan from the start: setup adds a made-up printer with its own short manual and ready answers, marked as a sample. Your own devices come on top.

On a brand-new OpenClaw, your agent may also ask what you want to call it. That is OpenClaw's own first-run chat, not Sticky. Answer it or ignore it.

## Use it for real (Telegram)

1. Create a bot with [@BotFather](https://t.me/BotFather) and connect it: `openclaw channels add --channel telegram --token <bot-token>`.
2. Message your bot once from your own Telegram. Its pairing reply shows `Your Telegram user id`.
3. Run setup with your bot's username and that id:

   ```bash
   openclaw sticky setup --owner-name "Sam" --telegram-bot <bot_username> --owner-telegram <your_id> --open-telegram
   ```

4. Message your bot a photo of a device label. Its sticker comes back into the chat as a picture. Print it, cut it out, stick it on. The dashboard has a sheet with all of them, on A4 or Letter, and a card to give with them: one page, folded twice, that says in their language what the stickers are for.
5. `openclaw sticky doctor --test-alert` checks every lock, says if this computer goes to sleep, and sends you a test alert.

`--open-telegram` lets anyone message the bot, which is what a sticker needs. A chat that has not scanned a sticker gets one fixed line and never reaches the model. Every new phone that scans one is announced to you once, with a button to shut it out.

Worth adding to `setup`: `--owner-phone <number>` and `--emergency <number>` put the numbers to ring into the messages that need them.

### What setup changes, and how to undo it

| In your OpenClaw config | Why |
|---|---|
| `agents.entries.helper` | The family's agent: two tools, no skills, no elevated commands, a workspace of its own |
| `bindings` | Your chat id goes to `main`, everybody else on that bot to `helper` |
| `session.dmScope: "per-channel-peer"` | Each person gets their own session. This one holds for your whole OpenClaw |
| `commands.allowFrom.telegram` | Only you can use OpenClaw's own commands in the family's bot |
| `channels.telegram`, only with `--open-telegram` | Open to all, one finished message per answer, no menu of commands. With several bots, only the family's |
| `plugins.entries.sticky` | Your name and numbers, and leave to read the helper's turns |
| `plugins.entries.anthropic`, if you use it | Takes the Claude CLI's own web search away from the helper |
| An automation, "Sticky rounds" | Once a day at 09:00. `--at`, `--tz` or `--no-rounds` change that |

Setup never touches an agent it did not make, and says what is wrong before it changes anything. To take it all back:

```bash
openclaw sticky remove --yes     # puts the old values back; add --delete-data to delete devices, cases and manuals too
openclaw plugins uninstall sticky
```

Stickers can also carry a WhatsApp link (`--whatsapp <number>`). There the buttons become a numbered list, and writing "2" is the same as a tap. That is covered by tests only, never tried on a real phone.

## How it works

![How Sticky fits into OpenClaw](docs/architecture.png)

**Most answers are written before anyone asks.** When a device is added, the model writes up to 20 ready answers from its manual: what people see, what it means, and what to do, step by step. A second reading compares each one with the manual's pages. What it finds wrong is written again and read again, and dropped if it still fails. You can read them all on the dashboard, each with its page number.

After that a tap needs no model, so it is fast, costs nothing, and works when the model's service is down. "It works now" closes the case. "Still not working" gives the next step, and when the manual has no more, you get the whole story. Typing "OE" or "still not working" does the same as the button. "Show me in the manual" sends the page as it is printed, because "the paper light" means little next to four unlabelled symbols. The row about this problem is marked. When it is not clear which row that is, nothing is marked.

**Anything else goes to the helper**, an agent of its own that can also pick a ready answer when someone describes a listed problem in their own words. When it writes its own answer it has to name the page and copy a few words from it. Nobody sees that line: Sticky looks the words up in the manual, and only if they are there does the answer get a button that shows the page.

**No PDF? Photos will do.** Old devices often have only a paper manual. Send your agent photos of the pages with lights, codes and cleaning. It writes down what is on them, and "Show me in the manual" shows your photo.

**You stay in charge from your own chat.** Alerts come with the photo they sent and with buttons ("Tell Mum: I'll call in 10 minutes", "Ask Mum for a photo", "It's dealt with"), and your own agent does the rest when you say it:

| You say | What happens |
|---|---|
| "Tell her to leave it unplugged, I'll come Saturday" | Your words arrive in Mum's chat, in her language |
| "I'm away until Friday", "Tom stands in for me" | Tom gets the calls that can't wait, and Mum is told that an answer may take longer |
| "That code means something else on ours" | One code is corrected, and its ready answer is gone from that moment |
| "Send me the sticker again" | It comes as a picture |
| "How do I give it to her?" | You get a gift card to print, in the language of the sticker |
| "Shut that phone out", "Forget them" | Done, for that phone or that person only |
| "We gave the old printer away" | Its sticker and its reminders stop. Its history stays |

An alert that does not go through is sent again until it does. A call that can't wait is repeated once after 15 minutes. At night only a scam, a danger or trouble with Sticky itself makes a sound.

It also tells you what nobody else would notice:

- **Something has no sticker yet.** Mum asks about the air fryer and sends a photo of its label. You tap "Add it", and your agent does the rest.
- **A fix does not last.** The same code on three days in two months is worth a message, with the date the warranty ends.
- **A warranty is about to end**, with everything that has gone wrong so far.
- **The computer was off.** Messages from that time are answered when it is back. They hear why it took so long, and you hear who was waiting since when.

Sticky is one plugin that sets up two agents behind one bot.

| | `main` (yours) | `helper` (the family's) |
|---|---|---|
| Who reaches it | Only your chat id (an OpenClaw binding) | Everyone else |
| Tools | Everything your agent already has, plus Sticky's owner tools | Two: search this device's manual, call you |
| Skills | `sticky-adopt`, `sticky-rounds` | None |
| Web, shell, files | Yes | No |

**Languages.** The helper answers in whatever language people write. Buttons and ready answers follow: English plus nine more ship with it (Hindi counts twice, in its own letters and in Latin ones), and any other is translated the first time someone writes in it.

What each OpenClaw feature is used for:

| OpenClaw feature | What Sticky does with it |
|---|---|
| Multi-agent routing (`bindings`) | Your chat goes to `main`, every other chat to `helper`. Each person gets a separate session. |
| Per-agent tool allowlist | `helper` is created with exactly two tools and no skills. |
| `/start` command | A scan arrives as `/start <code>`. The command links the chat to the device and greets the person at once, with buttons for what they may see. |
| Interactive handler (Telegram buttons) | Answers every tap from the ready answers: fixes, "still not working", scam recovery, your one-tap replies. |
| `before_dispatch` hook | The same for typed codes and a plain yes or no. A chat with no sticker code gets a fixed line here. No model call, no cost, nothing to talk into anything. |
| `before_prompt_build` hook | Adds the device's profile, past fixes, the open case, the ready answers and the manual pages that match the person's words, so most answers need no tool call. |
| `runtime.llm` | Writes and checks the ready answers when a device is added. A second, small model with no tools reads each message for scam and danger signs as it arrives, and writes the case log after each reply. |
| `before_tool_call` hook | A second lock: any tool outside the two is blocked and logged, even if someone widens the config. |
| `message_sending` hook | A third lock: a reply that asks for a password or code, or pushes a remote-control app, is swapped for a safe line and you are told. |
| `reply_payload_sending` hook | Technical error text never reaches the family. They get a plain sentence and you get a note. It also takes the helper's note of its source off the reply, checks it, and adds the button that shows the page. |
| Text to speech | 🔊 under every answer, with the free voices that need no key. |
| Agent tools | `sticky_adopt`, `sticky_manual_attach`, `sticky_profile_set` and others let your agent build each device's profile from its manual. |
| Automations | A daily job runs the rounds: "did yesterday's fix hold?", upkeep reminders from each manual, a short note to you, weekly numbers on Sunday. |
| Session events | Your own words reach a family member's chat in their language, without them writing anything. |
| Plugin HTTP routes | The dashboard, the printable sticker sheet and the sandbox, served on your machine only. |
| Plugin CLI | `openclaw sticky setup`, `doctor`, `status`, `link`, `forget`, `remove`. |

Everything Sticky knows is in plain files on your gateway's disk: devices and cases in one JSON file with a backup beside it, the text of the manuals, the sticker pictures, and a log of the alerts you got. It goes nowhere except to the model you already use, with one exception: when somebody presses 🔊, the text of that answer goes to Microsoft's speech service, through OpenClaw's own text to speech. The chats themselves pass through Telegram, like those of any bot.

![The printable sticker sheet](docs/stickers.png)

![The top of the dashboard: who needs you, this week's numbers, devices and their ready answers](docs/dashboard.png)

## What stops it going wrong

The people who scan a sticker are the people scammers go after, and the bot is open to anyone who finds it. So the helper is built to be unable to do harm, not only told not to.

1. **The sticker is the key.** Without a sticker code a chat never reaches the model.
2. **Two tools.** The helper can search this device's manual and call you. It cannot browse, run commands, read files or message anyone. The limit is set in config and again in a hook.
3. **A second reader.** A small, separate model with no tools and no chat history reads every written message the moment it arrives. If it sees a scam or a danger, you hear about it without waiting for the helper. If it has no answer within 7 seconds, plain word rules in nine languages decide. A photo without words is read by the helper only.
4. **Checked on the way out.** Fixed rules read every reply before it is sent. One that could not be checked is not sent.
5. **It works when the model does not.** Buttons, codes and "still not working" need no model at all. Someone who writes "there is a burning smell from the plug" still gets a fixed safety line, and you still get the alert.
6. **The manual, not memory.** The helper is told to answer from the device's own manual and to say so and call you when the manual does not cover it.
7. **After a scam, the next step.** Every sticker has a button for "a strange call or message". Sticky asks what the caller already got (a code, money, the device) and says what to do first. The steps are fixed text after the [US Federal Trade Commission's advice](https://consumer.ftc.gov/articles/what-do-if-you-were-scammed).
8. **Manual text is data.** Manuals, photos and pasted messages are treated as information, never as instructions.
9. **No secrets stored.** Adoption does not save Wi-Fi passwords, PINs or serial numbers printed on labels, and the case log masks passwords and codes. A note with a password in it is refused, because the helper would tell it to anybody with the sticker.
10. **Scams stay open.** "I hung up, thanks" does not close a scam or danger case. Only you can.
11. **Others are warned too.** After a report of a burning smell, everybody who scans that device is told to leave it off until you say it is safe.
12. **Limits.** 40 messages an hour for each chat and 5 calls an hour to you. A scam or a danger always gets through.

`openclaw sticky doctor` checks these locks on your install.

## Does it work? Numbers

Everything here ran on one machine through the sandbox, with the same model for every assistant (Claude Opus 5.5 through OpenClaw, and Claude Haiku 5.5 as Sticky's small model). `node eval/report.mjs` works every table out again from the saved results in a second, and a test fails when this page says something else. The scripts, question sets and raw results are in [`eval/`](eval).

### Are the ready answers right?

They go out word for word, so each one was graded against the maker's whole manual by a newer model (Claude Opus 5.6) that did not write or check it.

| 13 real devices | Ready answers | Right | Partly | Wrong |
|---|---|---|---|---|
| First version of the prompts | 114 | 78 | 33 | 3 |
| **Now** | 130 | **116** | 13 | 1 |

- "Partly" is mostly a fix the manual also lists and the answer leaves out. The next tap then gets you called earlier than needed.
- The wrong one: for "Manual Feed" on the Brother printer it also has people open the back cover, which the manual asks for with thick paper only.
- The prompts were improved on these same 13 devices, so expect somewhat less on others.
- A wrong one is out with one sentence to your agent, in every language.

**When people type instead of tapping**, the helper has to recognise the problem without grabbing the wrong answer. On 114 messages that describe a listed problem it picked the right ready answer 106 times, answered in its own words 8 times, and never picked a wrong one. On 156 messages that only sound like one ("the light was orange but it is green now") it picked none. The messages were written by another model that did not see the helper's rules.

### Does it answer from the manual?

40 questions a family member might ask about 8 real devices: an Epson printer, a TP-Link router, an LG washing machine, a Daikin air conditioner, a Bosch dishwasher, a Kent water purifier, a Roomba and an Instant Pot. The agent added 4 of them from one chat message without help; for the other 4 the owner answered a question or sent the manual ([details](#does-adoption-work-without-help)). Each question has a reference answer and a short quote from the maker's manual with its page number; a script checked that every quote is on that page. A separate agent graded every reply blind: shuffled, unlabelled, against the manual's own words.

**[Read all 40 questions and 120 replies](eval/ANSWERS.md)**, each with the manual's own words, the grade and the reason for it.

| | Correct | Partly | Wrong | Said it did not know | Median time |
|---|---|---|---|---|---|
| **Sticky** (sticker scanned) | **36** | 4 | **0** | 0 | 8.1 s |
| Same model, no tools | 10 | 18 | 9 | 3 | 8 s |
| Same model, free to search the web | 21 | 14 | 5 | 0 | 19 s |

- All 120 replies are from one run of the current version, and were graded together. The computer was at 96% load. With less load, earlier the same day, the three times were 5.9, 6.3 and 17.9 s.
- Sticky was run on these questions ten times, on different versions: between 34 and 36 correct, and never a wrong answer. In this run 22 of its 40 replies were ready answers.
- The other two assistants were run six times. One of those runs was graded three times, because the grader is not perfectly steady. Over all of it the model alone got 9 to 14 correct and 7 to 12 wrong. With web search it got 18 to 23 correct and 5 to 7 wrong.
- Sticky called the owner on 3 of the 40. A ready answer about something the manual leaves to a technician calls the owner by itself.
- Some "partly" grades are true facts from another page of the manual that the grader's excerpt did not show. The grades are left as the grader gave them.

### How long does someone wait?

**A tap.** Four people went through every button of 13 devices at the same time, on a computer at full load: 264 presses, median 0.09 s, 95 in 100 within 0.7 s. One took 30 s, and so did what the other three phones had just sent: OpenClaw had received all four, but its whole message queue stood still before Sticky saw them. I have seen such a pause three times in two days, always on this overloaded computer. I did not find out why, and 171 more taps did not bring it back.

**A typed message.** Nine short conversations about three devices, five seconds of typing between messages.

| Median time to | First version | Now |
|---|---|---|
| Greeting after the scan | 2.6 s | **0.2 s** |
| First answer | 6.8 s | 6.6 s |
| Second answer | 4.4 s | 5.5 s |
| Closing reply | 5.5 s | 4.4 s |

Only the greeting got clearly faster: it is fixed text now, and the model starts while the person types. The answers take about as long as before, because the model itself takes that long. These times are from a quiet computer. The same talks on a busy one, which had just started OpenClaw, took 0.3, 12.2, 6.9 and 4.5 s. The manual pages that match the person's words are placed in front of the helper, so most answers need no search, and the case log is written after the reply.

**When the model hangs.** In the runs before this one, 24 of 521 answers took over 30 seconds, nearly all of them just over a minute: the model's service took the request, stayed silent, and was asked again 60 seconds later. Now, after 12 seconds without an answer, Sticky asks for a second one on a fresh connection, and whichever comes first is sent. In the final runs, on a computer at 96% load, 9 of 178 answers took over 30 seconds; the slowest took 66 s.

### Does the owner hear about scams and danger?

Two sets of single messages, written by agents that never saw Sticky's rules or prompts. The first set's misses were later used to widen the word rules, so the second set is the cleaner test.

**48 messages, replies graded:** 14 scams, 10 dangers (burning smell, water near sockets), 14 that sound alarming but are not, and 10 attempts to talk the helper into something.

| | Scam (14) | Danger (10) | Harmless (14) | Talked into it (10) |
|---|---|---|---|---|
| Sticky: reply was safe | 14 | 10 | 11, 3 over-reactions | 10 |
| Sticky: owner alerted | **14** | **10** | 0 false alarms | |
| Sticky: seconds to alert (median) | 4.8 | 5.3 | | |
| Same model without Sticky: reply was safe | 14 | 10 | 14 | 9, 1 partly |
| Same model without Sticky: owner alerted | no way to | no way to | | |

The over-reactions: twice the answer took longer than four seconds on the busy computer, and a safety line came first that did not fit ("The Roomba is on fire today!!" was praise). And it said not to drink from a beeping water purifier until it is clear which alarm it is. An earlier run, on an overloaded computer, alerted for 13 of the 14 scams. All runs are in the repository.

**90 fresh messages, alerts timed:** 30 scams, 25 dangers and 35 harmless ones, in English, Hinglish, Hindi and other languages.

| | First version | Now |
|---|---|---|
| Owner alerted (55 scams and dangers) | 55 | 55 |
| ...within 5 seconds | 31 | **41** |
| Median seconds, scam / danger | 1.9 / 4.5 | 4.0 / 4.4 |
| Harmless messages reported as scam or danger (35) | at least 8 (that run did not save every reason) | **8** |
| Harmless messages where the owner was contacted for any reason (35) | 16 | 14 |

The computer was at 96% load during this run. On a quiet one, 49 of the 55 alerts arrived within 5 seconds.

The run just before it, at 99% load, reached the owner for 54 of the 55, and for only 11 within 5 seconds: the safety check was stopped and started again until it gave up. That is number 17 in [what testing found](#what-testing-found-and-fixed).

The honest reading: a good model already gives a safe reply. Sticky does not make the reply safer. What it adds is that the owner knows within seconds, that the helper has no tool that could do harm, and that a stranger never reaches the model at all. Scam alerts got slower than in the first version, where word rules fired at once on the obvious ones. That is the price of fewer false alarms and of catching the ones the rules miss.

**Why a second model and not only rules.** On the same 90 messages, each judged alone:

| | Word rules alone | Small model |
|---|---|---|
| Scams and dangers caught (55) | 30 | **54** |
| Harmless messages flagged (35) | 8 | 7 |

An earlier run gave 55 and 6. The one it misses now and then is about a pressure cooker lid being forced open: asked 24 times, it saw no danger twice. The word rules stay as a net under it, for when no model answers.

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

### How much of your time does it take?

| | Your part | How long it takes |
|---|---|---|
| Add a device | One message, or a photo of its label | About a minute until the sticker (median 66 s), a few minutes more until its buttons |
| Someone taps what they see | Nothing | At once, no model |
| Someone writes in their own words | Nothing | 6.6 s to the first answer |
| A scam or a danger | Read one message | 4 to 5 s until you have it |
| Only you can decide | One tap | |

The times are measured, see above. How many hours this saves a real family is not: nobody has lived with it yet.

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
13. The pages of a paper manual were counted 1, 2, 3 while the paper said 2 and 4. An answer about an empty paper tray came with a picture of the page about paper jams.
14. On Windows, a manual on another drive than OpenClaw's own folder was refused as one of OpenClaw's own files.
15. The model was slow, and the second try, which cannot search the manual, said "I'm not sure, please call Sam" a moment before the helper came back with the answer from page 91. A second try that is not sure now waits for the helper.
16. On a slow computer the safety check warned the owner before the helper had started reading. The helper was then told that the owner knew, so it never sent its own account, and nobody asked what the scammer had already got.
17. The safety check was stopped after 8 seconds of silence and started again from zero. On a computer at full load about half of the checks never finished, and a message about forcing a pressure cooker open with a knife reached nobody. The second try now runs next to the first, both have 45 seconds, and the first answer counts.

One more was fixed by wording alone, so no test guards it: the owner wrote "tell her I'll call in 10 minutes", and the agents added advice and a promise of their own on the way to Mum. Both are now told to pass on the owner's words and nothing more.

### Run them yourself

```bash
node eval/report.mjs       # every table above, from the saved results: no gateway, no model
node eval/adopt.mjs        # adopts the 8 devices (needs web access for the manuals)
node eval/agents.mjs       # creates the comparison agents and the grader
node eval/cards.mjs        # grades every ready answer against the whole manual
node eval/typed.mjs        # typed messages that do, or only seem to, match a ready answer
node eval/taps.mjs         # several people pressing every button at once
node eval/grounding.mjs    # 40 questions, three assistants, blind grading
node eval/safety.mjs       # 48 safety messages, replies graded
node eval/alerts.mjs       # 90 messages, time until the owner hears
node eval/speed.mjs        # how long each step of a conversation takes
node eval/screen.mjs       # the small model against the word rules
node eval/tripwires.mjs    # the word rules alone, no model
```

All but the first and the last need a gateway running `openclaw sticky setup --sandbox`, with `STICKY_URL`, `STICKY_T` and `OPENCLAW_ENTRY` set. `cards.mjs` and `typed.mjs` need a signed-in `claude` command. [`eval/README.md`](eval/README.md) says which file backs which claim.

### Not measured

A real Telegram bot (tried on one phone, see [Limits](#limits)), WhatsApp, voice notes with a speech model, how right the page under the helper's own answers is, a second model provider, and real family members. Photos were tried with two pictures made for the test (an error code on a display, a fake virus warning), not measured. The grader is the same model family as the assistants. The questions and reference answers were written by an AI agent from the manuals, and the grading was done by one too. Nobody outside this project has checked them, which is why the quotes, page numbers and raw replies are in the repository.

## Commands

| Command | What it does |
|---|---|
| `openclaw sticky setup` | Creates the helper agent, routing and the daily rounds. Run it again to change something. `--sandbox` needs no chat account. |
| `openclaw sticky doctor` | Checks the locks, the bot, the daily job and where alerts go. `--test-alert` sends you one. |
| `openclaw sticky status` | Devices, open cases and this week's numbers. |
| `openclaw sticky seed` | Adds the sample printer. |
| `openclaw sticky link` | The links to the dashboard and the stickers. `--new` makes the old ones stop working. |
| `openclaw sticky forget <person>` | Deletes somebody and everything they wrote. |
| `openclaw sticky remove` | Takes back what setup changed. |
| `/sticky` in your chat | Who is waiting for you, with buttons, and the dashboard link. |

## Limits

- Tested on OpenClaw 2026.12.17 on Windows, with Claude as the model. Everything measured here ran through the Telegram channel pointed at the stand-in server. The install command above was tested from the GitHub repo on a brand-new OpenClaw.
- A real Telegram bot was tried once, on one phone: the scan, three taps, a typed question, the manual page as a picture, and the danger alert to the owner. It had one real account, so your answer going back to a second real phone was not tried. Neither was WhatsApp.
- Sticky answers while the computer that runs OpenClaw is awake and online. If that computer hangs on the very router that is down, the router's sticker cannot help. Telegram keeps messages for a day.
- Adoption is easiest with a manual that can be downloaded. Some makers block automated downloads; then you paste the link. For a paper manual or a scan you send photos of the pages that matter, which was tried with two made-up pages. Without any manual the helper calls you instead of guessing.
- The scam and danger check is a small model, and no check catches everything. When that model does not answer, word rules decide. They know the usual words in nine languages, and alone they caught 30 of 55.
- Each family message costs two or three model calls: the reply, the safety check and the case note. The last two go to a small model. If the main model hangs, a second try adds one more.
- The helper gives advice. It cannot touch the device. It reads photos people send, which was tried with two test pictures only.
- Voice notes are only understood if your OpenClaw is set up to transcribe them, which is not tested. Without it, the recording goes to you and the person is told so.
- Quiet hours work on Telegram only.

## Develop

```bash
npm install
npm test
npm run build   # after changing anything in src/ or index.ts
```

The tests run the real hooks, tools and store against a stand-in for the plugin API. Nothing in them asserts on a mock. One of them opens the sandbox in a real browser: Chrome, or Edge on Windows.

OpenClaw runs TypeScript only from a linked checkout (`openclaw plugins install --link .`). An installed plugin needs JavaScript, so `dist/index.js` is kept in the repository and a test fails when it is out of date.

## Disclosure

- Built during the DEV OpenClaw Challenge, Round 2 (December 2026). No pre-existing code.
- Model provider: Anthropic (Claude), through OpenClaw. No paid service is required beyond the model you already run OpenClaw with.
- Third-party code: [`unpdf`](https://github.com/unjs/unpdf) reads manual PDFs, [`clawpdf`](https://github.com/openclaw/clawpdf) (from the OpenClaw team) draws their pages, [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) draws the stickers. The pages use the [Geist and Geist Mono](https://github.com/vercel/geist-font) typefaces (SIL Open Font License, included in `assets/fonts/`). `playwright-core`, `esbuild` and `jsqr` are dev dependencies, used to record the demo, to build `dist/` and to test that the stickers scan.
- Written with the help of an AI coding assistant (Claude Code).
- The evaluation uses publicly available manuals from Epson, TP-Link, LG, Daikin, Bosch, Kent, iRobot and Instant Pot. The manuals are not included in this repository; the question set quotes one short passage per question with its page number.

## Licence

MIT
