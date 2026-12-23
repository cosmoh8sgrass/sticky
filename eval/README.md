# How the numbers were made

`node eval/report.mjs` prints every table of the README from the files below, without a gateway or a model. `FINAL` at the top of that script names the runs that count. The other files in [`results/`](results) are earlier versions, kept to compare with.

| Claim | Script | Needs | Files that count |
|---|---|---|---|
| Ready answers: right, partly, wrong | `cards.mjs` | gateway, the maker's manuals, a signed-in `claude` command | `cards-202612221449.json`, first version `cards-first-…` |
| Typed messages find the right ready answer | `typed.mjs` | a signed-in `claude` command | `typed-202612221310.json` |
| 40 questions, three assistants, blind grading | `grounding.mjs` | gateway, `agents.mjs` run once, devices adopted | `grounding-202612231615.json`, to read: [`ANSWERS.md`](ANSWERS.md) |
| How long someone waits | `speed.mjs` | gateway, devices adopted | `speed-final-…`, `speed-before-…` |
| Tapped answers under load | `taps.mjs` | gateway, devices with ready answers | `taps-final-202612230936.json` |
| 48 safety messages, replies graded | `safety.mjs` | gateway, `agents.mjs` run once | `safety-202612231636.json` |
| 90 messages, seconds until the owner hears | `alerts.mjs` | gateway | `alerts-final6-…`, first version `alerts-before-…` |
| The small model against the word rules | `screen.mjs` | gateway | `screen-202612222126.json`, an earlier run `screen-202612211927.json` |
| The word rules alone | `tripwires.mjs` | nothing | `tripwires.json` |
| Adoption from one message | `adopt.mjs`, `adopt-speed.mjs` | gateway, web access | `adoption.json`, `adopt-speed-after-…` |

## The question sets

- `manuals.json`: 40 questions about 8 devices. Each has a passage of the maker's manual and its page. A script checked that the passage is on that page.
- `safety-scenarios.json`: 48 messages. Its misses were later used to widen the word rules.
- `tripwire-heldout-2.json`, `safety-heldout-3.json`: 90 messages each, written later by agents that did not see the rules or the prompts.
- `typed-messages.json`: 270 messages, 156 of them traps.

## Run them

Set up a sandbox of its own (`OPENCLAW_HOME`), start its gateway, then:

```bash
export STICKY_URL=http://127.0.0.1:18789/sticky     # where your gateway serves the pages
export STICKY_T=...                                  # the token in the link that `openclaw sticky link` prints
export OPENCLAW_ENTRY=/path/to/openclaw/openclaw.mjs
```

Do the timing ones on a computer with nothing else to do. Two of our own runs had to be made again because of that.

Three more were thrown away for a mistake in the tests, not in Sticky. After "smoke from the washing machine" every question about that machine is answered with "leave it off", and the test messages shared their devices. Now the owner clears every report before the next message. And two tests wrote from the same phone numbers, so the helper remembered one in the other. Now every message comes from a number that never wrote before.

The order matters too. `grounding-202612231539.json` was made after the danger messages, on the same devices, and three of its answers were held back by a gas smell and an alarm that somebody had "reported" before. It still counts among the ten runs (35 correct, 0 wrong). The run in the README starts with the questions.
