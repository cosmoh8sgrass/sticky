import type { Words } from "./words.ts";
import type { Before } from "./setup.ts";

export type ErrorCode = {
  code: string;
  meaning: string;
  fix: string;
  page?: number;
};

export type MaintenanceTask = {
  id: string;
  task: string;
  everyDays: number;
  lastDone?: string;
  nextDue: string;
  page?: number;
  /** Who gets the reminder: the person who uses the device, or the owner. */
  remind: "person" | "owner";
  lastRemindedAt?: string;
  /** The task in other languages, by language. */
  says?: Record<string, string>;
};

/** A ready answer: something people see on the device, and what the manual says to do. */
export type Card = {
  id: string;
  /** The button. */
  see: string;
  /** What the display shows, when it is a code. */
  code?: string;
  means: string;
  /** One action each, in order. Empty when it is one for the owner. */
  steps: string[];
  page?: number;
};

export type Device = {
  id: string;
  /** Sticker code. It is also the key that lets a stranger's chat reach the helper. */
  code: string;
  nickname: string;
  kind: string;
  make?: string;
  model?: string;
  location?: string;
  forPerson?: string;
  purchasedOn?: string;
  warrantyUntil?: string;
  /** The end of the warranty that the owner has heard about. */
  warrantyTold?: string;
  /** Problems that keep coming back, by ready answer, and when the owner heard of it. */
  repeats?: Record<string, string>;
  notes: string[];
  manual?: { url?: string; title?: string; pages: number; chars: number; fetchedAt: string; /** False when it had no pages of its own and was cut into pieces. */ paged?: boolean };
  profile?: { summary: string; quickFacts: string[]; errorCodes: ErrorCode[] };
  maintenance: MaintenanceTask[];
  /** Ready answers by language. Every language has the same cards with the same ids. */
  cards?: Record<string, Card[]>;
  /** The highest card number ever used here. A button that is still in somebody's chat must never come to mean another problem. */
  lastCard?: number;
  /** The chat that scanned it last. Upkeep reminders go there. */
  lastScan?: { sessionKey: string; at: string };
  /** The language of the person who mostly uses it, when the owner said so. */
  language?: string;
  /** Sold or thrown away. Its sticker is no longer known, and its history stays. */
  retiredAt?: string;
  /** Ready answers the owner took out, by what is on their button, so that they are not written again. */
  hidden?: string[];
  /** The last try at writing the ready answers, when it did not work. */
  cardsFailedAt?: string;
  /** A manual the owner has to fetch, because the maker's site refuses programs. */
  manualWanted?: string;
  addedAt: string;
};

export type Person = {
  /** channel:senderId, or the session key when the channel gives no sender id. */
  key: string;
  name?: string;
  /** Set while the name is only the one on their chat account, which may be a nickname or somebody else's phone. */
  nameFromApp?: boolean;
  /** Somebody else who said their name on this phone, and when. */
  speaking?: { name: string; at: string };
  /** What they write in, e.g. "hindi in latin letters". */
  language?: string;
  /** Another language in their last message. One pasted English text does not make them an English speaker, two messages do. */
  nextLanguage?: string;
  /** The devices they have scanned, latest first. */
  devices?: string[];
  /** They use their ears: they had something read aloud, or sent a voice note. */
  listens?: true;
  /** They have been told who can read this chat. */
  toldWhoReads?: true;
  /** The owner shut this chat out. */
  blocked?: true;
  firstSeen: string;
  lastSeen: string;
};

export type Route = {
  channel?: string;
  to?: string;
  accountId?: string;
};

/** `yes` and `no` are what the two buttons do. `see` is the question what they see on the device. */
export type Asking = { yes?: string; no?: string; see?: true; /** What they write next is for the owner, word for word. Since when. */ tell?: string; /** What each number does, where the choices are a numbered list. */ choices?: string[] };

/** A message whose buttons need it again: to read it aloud, or to show the place in the manual it rests on. */
export type Kept = { id: number; text?: string; source?: { deviceId: string; page: number; quote: string; /** The note the words are from, when they are not the manual's own. */ note?: Omit<Card, "id"> } };

export type Binding = Route & {
  sessionKey: string;
  deviceId: string;
  personKey: string;
  at: string;
  /** The buttons under Sticky's last question, so that a typed "yes" can stand for a tap. */
  asking?: Asking;
  /** What went on through buttons since the helper's last turn. It was not there, so it is told. */
  tapped?: string[];
  /** The last photos, voice notes or videos from this chat. `shown` once the owner has them. */
  media?: { files: string[]; at: string; shown?: true };
  /** Newest last. */
  kept?: Kept[];
  /** When their latest message was written, if it came while Sticky was off. */
  writtenAt?: string;
  /** A message nobody has answered yet. A restart of the gateway would lose it. */
  waiting?: { said: string; at: string };
};

export type CaseStatus = "open" | "resolved" | "escalated";

export type Case = {
  id: string;
  deviceId: string;
  personKey: string;
  sessionKey: string;
  openedAt: string;
  updatedAt: string;
  status: CaseStatus;
  /** The ready answer this case is about, when it began with a tap. */
  card?: string;
  /** They have been asked whether they gave a scammer anything. */
  scamAsked?: boolean;
  /** What they say a scammer got: "code", "money", "access". */
  gave?: string[];
  problem: string;
  steps: string[];
  /** Photos they sent about it, newest last. Files that OpenClaw keeps, and clears away in its own time. */
  photos?: string[];
  resolution?: string;
  escalation?: { reason: string; urgency: string; summary: string; at: string; delivered: boolean; /** The owner was asked a second time. */ chased?: boolean; /** The word rules or the safety check found this, and the helper has not called about it. */ unconfirmed?: true };
  /** What the owner last had passed on to the person about this case. `line` names one of Sticky's own lines, which it can say in any language. */
  ownerReply?: { text: string; at: string; line?: "sayCall" | "sayTonight" | "sayPhoto" | "sayAdding" };
  followUpAt?: string;
  followUpDone?: boolean;
};

export type AuditEvent = {
  at: string;
  kind: "tool_blocked" | "reply_replaced" | "tripwire" | "unbound_turned_away" | "escalation" | "photo" | "scan" | "tap";
  sessionKey?: string;
  detail: string;
  /** The same thing from the same chat on one day is one entry. */
  times?: number;
};

export type Owner = Route & {
  name: string;
  sessionKey?: string;
  /** Who gets the calls that can't wait when the owner does not answer. The key of a person who has scanned a sticker. */
  backup?: string;
  /** The owner said they cannot answer until then. */
  awayUntil?: string;
};

/** An alert that did not go through. It is tried again. */
export type Undelivered = { at: string; text: string; tries: number; caseId?: string; aboutSession?: string; buttons?: { text: string; tap: string }[][] };

export type Db = {
  version: 1;
  owner?: Owner;
  devices: Record<string, Device>;
  people: Record<string, Person>;
  bindings: Record<string, Binding>;
  cases: Case[];
  audit: AuditEvent[];
  /** Sticky's own lines in languages that do not ship with it. */
  words?: Record<string, Words>;
  /** The number of the newest case. Cases are deleted, so counting them would give a number twice. */
  lastCase?: number;
  undelivered?: Undelivered[];
  /** Work for a model that failed, and when. It is not tried again for a day. */
  failed?: Record<string, string>;
  /** How many safety checks in a row got no answer. */
  checksMissed?: number;
  /** What the links to the dashboard carry. */
  httpToken?: string;
  /** Hashes of the helper's rules as Sticky wrote them, to tell its own old version from somebody's edits. */
  helperFiles?: Record<string, string>;
  /** What setup found and `sticky remove` puts back. */
  before?: Before;
};

export type ManualPage = { page: number; text: string; /** Where it is in the PDF, when that is not the number printed on it. */ sheet?: number };
