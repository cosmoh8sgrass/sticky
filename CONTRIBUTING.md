# Contributing

Thank you for looking. The most useful things, in this order:

1. **A wrong answer.** Say the device, its model, what the button or your message said, what Sticky answered, and the page of the manual that says otherwise. That is worth more than code.
2. **A grade you do not agree with** in [`eval/ANSWERS.md`](eval/ANSWERS.md).
3. **Better wording in your language.** Every fixed line stands in [`assets/words.json`](assets/words.json), English in [`src/words.ts`](src/words.ts). They were translated by a model and read by nobody who grew up with the language, except for English.
4. **A try with a real channel**: a real Telegram bot, WhatsApp, voice notes. See *Not measured* in the README.

## Run it from a checkout

```bash
npm install
openclaw plugins install --link .
openclaw sticky setup --owner-name "Sam" --sandbox
```

Please use an OpenClaw home of its own for this (`OPENCLAW_HOME`), not the one you live with.

## Change something

```bash
npm test          # half a minute, no gateway and no model
npm run build     # after any change in src/ or index.ts: an installed plugin runs dist/index.js
```

- A fix comes with a test that fails without it. The tests use a chat the way a person does: scan, tap, write (`test/rig.ts`). Please do not assert on a mock.
- A change to what people read needs all nine languages in `assets/words.json`. A test says which line is missing.
- A change to a prompt needs numbers, before and after. [`eval/README.md`](eval/README.md) says which script measures what.
- Comments say why, not what.

## What will not be merged

More tools for the family's helper. It has two on purpose.
