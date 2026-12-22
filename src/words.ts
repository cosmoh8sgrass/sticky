/**
 * Everything Sticky says without a model, in English. Other languages are translations of this
 * list: a few ship in assets/words.json, the rest are made once and kept in the store.
 *
 * {name} is empty or starts with a space. The scam steps follow the US Federal Trade Commission's
 * "What To Do if You Were Scammed" (consumer.ftc.gov), without anything that holds in one country only.
 */
export const ENGLISH = {
  hello: `Hello{name}! I'm Sticky, here to help with "{device}".`,
  whatSee: "What do you see? Tap one, or tell me in your own words, in any language. A photo works too.",
  whatNow: "What is it doing? Write in any language, or send a photo.",
  goOn: "Last time it was not fixed yet. How is it now?",
  askName: "And what's your name?",
  other: "Something else",
  more: "Is it one of these? If not, tell me in your own words, or send a photo.",
  didHelp: "Did that help?",
  works: "It works now",
  still: "Still not working",
  askOwner: "Ask {owner}",
  next: "Then let's try this.",
  fixed: "Wonderful! I have noted what worked, so next time is quicker.",
  notYours: "This is not one to fix yourself.",
  ownerTold: "I have told {owner}, who will get in touch with you.",
  ownerNotTold: "Please call {owner} about it.",
  dangerButton: "Burning smell or sparks",
  danger: "Switch it off at the wall if you can do that safely, and keep away from it. If there is fire or a gas smell, go outside and call the emergency number.",
  scamButton: "A strange call or message",
  scam: "Please stop here. Don't call, pay, share a code or install anything. If someone is on the phone, hang up.",
  scamAsk: "Did any of these already happen? It is all right if so. Tap it, and I will tell you what to do first.",
  gaveCode: "I gave a code or password",
  gaveMoney: "I paid or gave card details",
  gaveAccess: "They got into my device",
  gaveNothing: "None of these",
  afterCode: "Change that password now, on another device if you can, and everywhere else you use the same one. If it was for your bank, ring the bank on the number on the back of your card.",
  afterMoney: "Ring your bank or card company now, on the number on the back of your card. Tell them it was a scam and ask them to reverse the payment. If it was a gift card, keep the card and the receipt.",
  afterAccess: "Turn off the Wi-Fi so they can't see your screen any more, then switch the device off. Leave it off until {owner} has looked at it, and don't open your bank on it.",
  afterNothing: "Good, then nothing is lost. Don't answer them or ring them back.",
  fromOwner: `Message from {owner}: "{text}"`,
  sayCall: "I'll call you in 10 minutes. Please don't do anything until then.",
  sayTonight: "I'll look at it tonight. Please leave it as it is until then.",
  followUp: `Hello again{name}! Yesterday we fixed "{device}". Is it still working?`,
  fine: "Yes, all good",
  back: "No, it's back",
  glad: "Good to hear!",
  sorry: "I'm sorry to hear that.",
  upkeep: `Hello{name}! "{device}" is due for a small job: {task}`,
  jobDone: "Done",
  jobHow: "Show me how",
  jobLater: "Ask me tomorrow",
  jobThanks: "Thank you! The next time is in {days} days.",
  jobAgain: "All right, I'll ask again tomorrow.",
  oneMoment: "One moment please, I am still looking into it.",
  untilThen: "I am still looking into it. Until then: {text}",
  ifDanger: "If something is burning, smoking, sparking or wet near a plug: switch it off at the wall if you can do that safely, and keep away from it. If there is fire or a gas smell, go outside and call the emergency number.",
  ifScam: "If someone is asking you to pay, to share a code or to install an app: stop, and hang up. Do not send or install anything until you have talked to {owner}.",
  cantAnswer: "I'm sorry, I can't answer right now.",
  heldBack: "I need to stop here. Please do not share any passwords or codes, and do not install anything new. I have told {owner}, who will get in touch with you.",
};

export type Words = typeof ENGLISH;

/** Labels go on a phone button, so a translation of one has to stay short. */
export const LABELS = ["other", "works", "still", "askOwner", "dangerButton", "scamButton", "gaveCode", "gaveMoney", "gaveAccess", "gaveNothing", "fine", "back", "jobDone", "jobHow", "jobLater"] as const satisfies (keyof Words)[];

export function say(line: string, fill: Record<string, string | undefined> = {}): string {
  return line.replace(/\{(\w+)\}/g, (_, key: string) => fill[key] ?? "");
}

const slots = (line: string): string => [...new Set(line.match(/\{\w+\}/g) ?? [])].sort().join();

/** A translation is used only when every line is there and no slot was lost or made up. */
export function readWords(value: any): Words | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const words = {} as Words;
  for (const [key, english] of Object.entries(ENGLISH) as [keyof Words, string][]) {
    const line = value[key];
    if (typeof line !== "string" || !line.trim() || slots(line) !== slots(english)) return undefined;
    if ((LABELS as readonly string[]).includes(key) && line.trim().length > 44) return undefined;
    words[key] = line.trim();
  }
  return words;
}
