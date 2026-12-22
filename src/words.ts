import { inspectOutbound } from "./guard.ts";

/**
 * Everything Sticky says without a model, in English. Other languages are translations of this
 * list: a few ship in assets/words.json, the rest are made once and kept in the store.
 *
 * {name} is empty or starts with a space. The scam steps follow the US Federal Trade Commission's
 * "What To Do if You Were Scammed" (consumer.ftc.gov), without anything that holds in one country only.
 */
export const ENGLISH = {
  hello: `Hello{name}! I'm Sticky, here to help with "{device}".`,
  privacy: "{owner} set me up for you and can see what we write and send here.",
  whatSee: "What do you see? Tap one, or tell me in your own words, in any language. A photo works too.",
  pickNumber: "Answer with a number, or in your own words.",
  whatNow: "What is it doing? Write in any language, or send a photo.",
  goOn: "Last time it was not fixed yet. How is it now?",
  goOnWith: `Last time it was "{see}", and it was not fixed yet. How is it now?`,
  lastFix: "Last time this helped:",
  askName: "And what's your name?",
  other: "Something else",
  more: "Is it one of these? If not, tell me in your own words, or send a photo.",
  didHelp: "Did that help?",
  works: "It works now",
  still: "Still not working",
  notFixed: "Not fixed after all",
  tryNext: "Try the next step",
  askOwner: "Ask {owner}",
  seePage: "Show me in the manual",
  fromManual: "This is from the manual.",
  yellow: "The yellow part is about this.",
  readAloud: "Read it to me",
  noVoice: "I can't read it aloud right now.",
  next: "Then let's try this.",
  fixed: "Wonderful! I have noted what worked, so next time is quicker.",
  notYours: "This is not one to fix yourself.",
  ownerTold: "I have told {owner}, who will get in touch with you.",
  ownerNotTold: "Please call {owner} about it.",
  ownerKnows: `About "{what}": {owner} already knows.`,
  ownerQuiet: "If {owner} has not been in touch yet and it can't wait, please call {owner}, or somebody near you.",
  backupTold: "{owner} has not answered yet, so I have told {backup} as well.",
  ownerAway: "{owner} is away until {until}, so an answer may take longer.",
  ownerDone: "{owner} says this is dealt with.",
  ownerSafe: `{owner} says "{device}" is safe to use again.`,
  tellMe: "Write here what I should tell {owner}. I will pass it on word for word.",
  dangerButton: "Burning smell, sparks or gas",
  danger: "Gas smell or fire: go outside now, touch no switches on the way, and call the emergency number from there. Burning smell or sparks: switch it off at the wall if you can do that safely, and keep away from it.",
  byMistake: "I tapped that by mistake",
  noted: "No problem. I have told {owner} that it was a mistake.",
  leaveOff: "Somebody at home reported a burning smell, smoke, sparks or gas here. Please leave it off until {owner} has cleared it.",
  scamButton: "A strange call or message",
  scam: "Please stop here. Don't call, pay, share a code or install anything. If someone is on the phone, hang up.",
  scamAsk: "Did any of these already happen? It is all right if so. Tap it, and I will tell you what to do first.",
  gaveCode: "I gave a code or password",
  gaveMoney: "I paid or gave card details",
  gaveAccess: "They got into my device",
  gaveNothing: "None of these",
  afterCode: "If it was for your bank or a payment, ring your bank now, on the number on the back of your card. If it was a password, change it now, on another device if you can, and everywhere else you use the same one.",
  afterMoney: "Ring your bank or card company now, on the number on the back of your card. Tell them it was a scam and ask them to reverse the payment. If it was a gift card, keep the card and the receipt.",
  afterAccess: "Turn off the Wi-Fi so they can't see your screen any more, then switch the device off. Leave it off until {owner} has looked at it, and don't open your bank on it.",
  afterNothing: "Good, then nothing is lost. Don't answer them or ring them back.",
  fromOwner: `Message from {owner}: "{text}"`,
  sayCall: "I'll call you in 10 minutes. Please don't do anything until then.",
  sayTonight: "I'll look at it tonight. Please leave it as it is until then.",
  sayPhoto: "Please take a photo of it and send it here, so I can see it too.",
  sayAdding: "I'm adding it. Soon it has a sticker of its own.",
  followUp: `Hello again{name}! Is "{device}" still working?`,
  notYet: `Hello again{name}! "{device}" was not fixed yet. How is it now?`,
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
  ifDanger: "If you smell gas, see fire or hear a carbon monoxide alarm: go outside now, touch no switches on the way, and call the emergency number from there. If something is burning, smoking, sparking or wet near a plug: switch it off at the wall if you can do that safely, and keep away from it.",
  ifHurt: "If somebody is hurt, has swallowed something or will not wake up: call the emergency number now. Don't wait for {owner}.",
  ifScam: "If someone is asking you to pay, to share a code or to install an app: stop, and hang up. Do not send or install anything until you have talked to {owner}.",
  cantAnswer: "I'm sorry, I can't answer right now.",
  heldBack: "I need to stop here. Please do not share any passwords or codes, and do not install anything new.",
  sayAgain: "Sorry, I was away for a moment. Please send me that again.",
  wasOff: "Sorry, I was switched off and see this only now.",
  slowDown: "That is a lot at once, so I need a short break. If it can't wait, please call {owner}.",
  cantHear: "I can't listen to voice messages or watch videos here. Please write it in a few words, or send a photo.",
  oldButton: "That button is from an older message.",
  anotherDevice: "Another device",
  whichDevice: "Which one is it about?",
  notKnown: "I don't know this sticker any more. Please ask the person who put it there.",
  turnAway: "Hello! I am Sticky, a helper for one family's devices. To start, scan the Sticky sticker on the device you need help with.",
  stickerTitle: "Acting up? Scan me first.",
  stickerSay: "Write in any language, or send a photo.",
  stickerOffline: "No internet? Turn off Wi-Fi on your phone, then scan.",
  cardFor: "For {name}",
  cardForYou: "For you",
  cardFrom: "From {owner}",
  cardOn: "There is a sticker on",
  cardScan: "Something is acting up? Point your phone's camera at the sticker and tap the link.",
  cardSay: "Tap what you see, or write it in your own words, in any language. A photo works too.",
  cardRest: "If that does not fix it, {owner} hears about it.",
  cardSafe: "It never asks for a password, a code or money. {owner} can see what you write there.",
};

export type Words = typeof ENGLISH;

/** Labels go on a phone button, so a translation of one has to stay short. */
export const LABELS = ["other", "works", "still", "notFixed", "tryNext", "askOwner", "seePage", "readAloud", "byMistake", "anotherDevice", "dangerButton", "scamButton", "gaveCode", "gaveMoney", "gaveAccess", "gaveNothing", "fine", "back", "jobDone", "jobHow", "jobLater"] as const satisfies (keyof Words)[];

/** The languages that ship with Sticky, each by its own name, for people who cannot read the others. */
export const LANGUAGES: Record<string, string> = {
  english: "English",
  hindi: "हिन्दी",
  "hindi in latin letters": "Hindi (abc)",
  arabic: "العربية",
  spanish: "Español",
  french: "Français",
  german: "Deutsch",
  italian: "Italiano",
  portuguese: "Português",
  chinese: "中文",
};
export const LANGUAGE_BUTTON = "हिन्दी · العربية · Español · 中文 · …";

const LOCALES: Record<string, string> = { hindi: "hi-IN", arabic: "ar", spanish: "es", french: "fr", german: "de", italian: "it", portuguese: "pt", chinese: "zh-CN" };
/** "Thursday 24 December", in their language where there is a calendar for it. */
export const dayIn = (language: string | undefined, iso: string): string => new Date(iso).toLocaleDateString(LOCALES[language ?? ""] ?? "en-GB", { weekday: "long", day: "numeric", month: "long" });

/** Small words that hardly any message goes without. */
const SMALL_WORDS: Record<string, string> = {
  english: "the is it its not and my what this how do does to i on wont cant please there keeps has was are you",
  "hindi in latin letters": "hai hain nahi nahin kya mein ka ki ke ho raha rahi gaya gayi kaise yeh ye aap mera meri kar karo ko aa abhi bhi kyun nhi",
  spanish: "el la no es que mi está esta una un se con para por qué los hay pero funciona cómo como tengo",
  french: "le la les est ne pas je il elle une un des mon ma que ça ca marche sur avec comment et du",
  german: "der die das ist nicht ich und ein eine es mein meine was wie geht den auf mit kein keine",
  italian: "il la è non che un una mi sono per con della come cosa ho lo si gli perché funziona",
  portuguese: "o a não nao é que um uma meu minha está esta com para como os do da no na funciona tem",
};
const smallWords = Object.entries(SMALL_WORDS).map(([language, words]) => [language, new Set(words.split(" "))] as const);

/**
 * The shipped language a message is written in, without asking a model. Undefined when that is a
 * guess: Urdu shares its letters with Arabic, Japanese some of them with Chinese, and "ok" is said everywhere.
 */
export function languageIn(text: string): string | undefined {
  if (/\p{Script=Devanagari}/u.test(text)) return "hindi";
  if (/\p{Script=Arabic}/u.test(text)) return /[ٹڈڑںہھےگچپژکی]/u.test(text) ? undefined : "arabic";
  if (/\p{Script=Han}/u.test(text)) return /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text) ? undefined : "chinese";
  const said = new Set(text.toLowerCase().replace(/['’]/g, "").match(/\p{L}+/gu) ?? []);
  const [first, second] = smallWords.map(([language, words]) => ({ language, found: [...said].filter((word) => words.has(word)).length })).sort((a, b) => b.found - a.found);
  return first.found >= 2 && first.found > second.found ? first.language : undefined;
}

/** Phones make a number like this one tappable. Empty when the owner gave none. */
export const dial = (number: string | undefined, who = ""): string => (number ? `\n☎ ${who ? `${who}: ` : ""}${number}` : "");

/** In a line that runs from right to left, an English device name would be cut in two and read in the wrong order. */
const RIGHT_TO_LEFT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
export function say(line: string, fill: Record<string, string | undefined> = {}): string {
  const apart = RIGHT_TO_LEFT.test(line);
  return line.replace(/\{(\w+)\}/g, (_, key: string) => (apart && fill[key] ? `\u2068${fill[key]}\u2069` : (fill[key] ?? "")));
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
    if (!inspectOutbound(line).ok) return undefined;
    words[key] = line.trim();
  }
  return words;
}
