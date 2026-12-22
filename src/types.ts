import type { Words } from "./words.ts";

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
  notes: string[];
  manual?: { url?: string; title?: string; pages: number; chars: number; fetchedAt: string };
  profile?: { summary: string; quickFacts: string[]; errorCodes: ErrorCode[] };
  maintenance: MaintenanceTask[];
  /** Ready answers by language. Every language has the same cards with the same ids. */
  cards?: Record<string, Card[]>;
  /** The language of the person who mostly uses it, when the owner said so. */
  language?: string;
  addedAt: string;
};

export type Person = {
  /** channel:senderId, or the session key when the channel gives no sender id. */
  key: string;
  name?: string;
  /** Set while the name is only the one on their chat account, which may be a nickname or somebody else's phone. */
  nameFromApp?: boolean;
  /** What they write in, e.g. "hindi in latin letters". */
  language?: string;
  firstSeen: string;
  lastSeen: string;
};

export type Route = {
  channel?: string;
  to?: string;
  accountId?: string;
};

/** `yes` and `no` are what the two buttons do. `see` is the question what they see on the device. */
export type Asking = { yes?: string; no?: string; see?: true };

export type Binding = Route & {
  sessionKey: string;
  deviceId: string;
  personKey: string;
  at: string;
  /** The buttons under Sticky's last question, so that a typed "yes" can stand for a tap. */
  asking?: Asking;
  /** What went on through buttons since the helper's last turn. It was not there, so it is told. */
  tapped?: string[];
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
  problem: string;
  steps: string[];
  resolution?: string;
  escalation?: { reason: string; urgency: string; summary: string; at: string; delivered: boolean };
  /** What the owner last had passed on to the person about this case. */
  ownerReply?: { text: string; at: string };
  followUpAt?: string;
  followUpDone?: boolean;
};

export type AuditEvent = {
  at: string;
  kind: "tool_blocked" | "reply_replaced" | "tripwire" | "unbound_turned_away" | "escalation" | "scan" | "tap";
  sessionKey?: string;
  detail: string;
};

export type Owner = Route & {
  name: string;
  sessionKey?: string;
};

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
};

export type ManualPage = { page: number; text: string };
