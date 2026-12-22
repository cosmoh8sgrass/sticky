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
  addedAt: string;
};

export type Person = {
  /** channel:senderId, or the session key when the channel gives no sender id. */
  key: string;
  name?: string;
  firstSeen: string;
  lastSeen: string;
};

export type Route = {
  channel?: string;
  to?: string;
  accountId?: string;
};

export type Binding = Route & {
  sessionKey: string;
  deviceId: string;
  personKey: string;
  at: string;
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
  kind: "tool_blocked" | "reply_replaced" | "tripwire" | "unbound_turned_away" | "escalation" | "scan";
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
};

export type ManualPage = { page: number; text: string };
