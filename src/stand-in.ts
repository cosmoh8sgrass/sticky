/**
 * Answers in the helper's place when the helper's own turn hangs.
 *
 * 24 of 521 answers in the evaluation runs took more than 30 seconds, nearly all of them just over a
 * minute: the model's service took the request, stayed silent, and was asked again 60 seconds later.
 * A second request on a fresh connection, made after a few seconds, is nearly always answered first.
 */
import fs from "node:fs";
import { askModel } from "./ask-model.ts";

export type Exchange = { said: string; reply: string };
export type StandInQuestion = { owner: string; context: string; talk: Exchange[]; said: string };
export type StandIn = (question: StandInQuestion) => Promise<string | undefined>;

export function standInPrompt(helperRules: string, owner: string): string {
  return `${helperRules.trim()}

## This one reply

You are writing this one reply without your tools. You cannot search the manual or call the owner now, and Sticky will not do it for you. Do not mention that.

- Answer only from \`<sticky_context>\`. If the answer is not there, write NOT SURE as the first two words, in capitals and in English. After them, say in their language that you are not sure, and ask them to call ${owner}.
- If this is one for the owner (see "When to call the owner"), give the one safe thing to do and ask them to call ${owner} themselves. Say that ${owner} has been told only if \`<sticky_context>\` shows an escalated case.
- Write the message to the person, or the READY line of a ready answer that fits, and nothing else.`;
}

export function standInInput({ context, talk, said }: StandInQuestion): string {
  const before = talk.flatMap((exchange) => [`They wrote: ${exchange.said}`, `You answered: ${exchange.reply}`]);
  return [context, before.length ? `The chat so far:\n${before.join("\n")}` : "This is their first message. You have greeted them already.", `Their new message:\n<<<\n${said}\n>>>`].join("\n\n");
}

const NOT_SURE = /^[\s*_"]*NOT SURE\b[\s*_":.,–-]*/;
/** Takes the mark off an answer that is only "I am not sure". */
export function readDoubt(reply: string): { text: string; unsure: boolean } {
  return { text: reply.replace(NOT_SURE, ""), unsure: NOT_SURE.test(reply) };
}

const readReply = (text: string): string | undefined => {
  const reply = text.trim();
  return reply && !/^\W*NO_REPLY\W*$/i.test(reply) ? reply : undefined;
};

export function createStandIn(api: any): StandIn {
  // The same rules the helper agent was set up with.
  const helperRules = fs.readFileSync(new URL("../templates/helper/AGENTS.md", import.meta.url), "utf8");
  return (question) =>
    askModel(api, { name: "stand-in", size: "main", systemPrompt: standInPrompt(helperRules, question.owner), input: standInInput(question), read: readReply, triesMs: [20_000, 25_000] });
}
