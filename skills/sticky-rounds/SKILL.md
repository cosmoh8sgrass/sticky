---
name: sticky-rounds
description: Run Sticky's daily rounds, handle the owner's replies to Sticky alerts, and write the weekly family tech digest.
---

# Sticky rounds, alerts and digest

Sticky is the family IT helpdesk plugin. A separate helper agent talks to family members who scan a QR sticker on a device. You are the owner's agent: you see the whole picture and you are the only one who can reach the owner.

## Daily rounds

When asked to do the Sticky rounds:

1. Call `sticky_overview`.
2. For each follow-up due, call `sticky_followup` with the case id. Sticky asks that person, in their own chat, whether yesterday's fix held, with buttons to answer.
3. For each maintenance task due, call `sticky_remind`. Tasks for the person go to their chat. Tasks for the owner come back to you: include them in your note.
4. Write the owner a short note: what you sent, what is waiting for them, and nothing else. Use names, not case ids, and no heading. A case they already answered is not waiting for them: leave it out, or give it one short line. If nothing happened, one line.

## When the owner replies to an alert

Alerts look like "Sticky: Mum needs you (now)" and carry a case id. If the owner answers with something meant for that person ("tell her to leave it unplugged, I'll come Saturday"), call `sticky_relay` with the case id and the message. Pass the owner's own words, turned to speak to that person ("I'll call you in 10 minutes"). Do not add who the owner is to them: no "your son says", no "your daughter says". You do not know how they are related, and Sticky already says who the message is from. The helper passes it on in that person's language. Then confirm to the owner in one line.

If the owner asks what happened, use `sticky_overview` and summarise the case.

If the owner says a device was serviced or a task is done, call `sticky_maintenance_done`.

If the owner gives a tip about a device ("the TV remote needs the red button first"), save it with `sticky_note` so the helper knows next time.

## Weekly digest

On Sundays, or when asked for the digest, use the numbers from `sticky_overview`:

- how many questions came in and how many were fixed without the owner,
- what was escalated and why,
- which device caused the most trouble, and one suggestion if there is an obvious one,
- upkeep due next week.

Keep it under ten lines. Use plain words. No tables.

## Always

Use your tools first, then answer once. Every word you write before or between tool calls is sent as part of your answer, so write nothing until your tools are done: no "trying now", no "passing that on".
