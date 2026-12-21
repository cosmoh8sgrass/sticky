/** A short in-memory feed of what Sticky just did, for the dashboard and the Try-it page. */
export type ActivityEvent = {
  id: number;
  at: number;
  kind: "tool" | "tripwire" | "scan" | "turned_away" | "blocked" | "replaced" | "escalation" | "alert" | "nudge";
  agent?: string;
  /** Session the event belongs to, when it has one. */
  session?: string;
  title: string;
  detail?: string;
};

// Parked on globalThis so the feed survives a plugin reload.
const FEED_KEY = Symbol.for("openclaw.sticky.activity");

export class Activity {
  private readonly feed: { events: ActivityEvent[]; nextId: number };

  constructor() {
    const holder = globalThis as any;
    holder[FEED_KEY] ??= { events: [], nextId: 1 };
    this.feed = holder[FEED_KEY];
  }

  add(event: Omit<ActivityEvent, "id" | "at">): void {
    this.feed.events.push({ id: this.feed.nextId++, at: Date.now(), ...event });
    if (this.feed.events.length > 300) this.feed.events.splice(0, this.feed.events.length - 300);
  }

  recent(limit = 60): ActivityEvent[] {
    return this.feed.events.slice(-limit);
  }
}

/** One line that says what a tool call was for, without dumping its arguments. */
/** Cuts long text at a word and marks the cut, so a log line never ends mid-word. */
export function clip(text: string, max: number): string {
  const flat = String(text).trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const atWord = cut.lastIndexOf(" ");
  return `${(atWord > max * 0.6 ? cut.slice(0, atWord) : cut).replace(/[\s.,;:]+$/, "")}…`;
}

export function describeToolCall(name: string, params: any): string {
  const p = params ?? {};
  const short = (value: unknown, max = 90) => {
    const text = String(value ?? "").replace(/\s+/g, " ").trim();
    return text.length > max ? `${text.slice(0, max - 1)}…` : text;
  };
  switch (name) {
    case "sticky_manual_search":
      return `looked in the manual for "${short(p.query)}"`;
    case "sticky_case":
      return p.upkeep_done ? `recorded upkeep done (${short(p.upkeep_done, 12)})` : p.resolution ? `closed the case: ${short(p.resolution)}` : p.step ? `logged a step: ${short(p.step)}` : p.problem ? `opened a case: ${short(p.problem)}` : "updated the case log";
    case "sticky_escalate":
      return `called the owner (${short(p.reason, 20)}, ${short(p.urgency, 12)}): ${short(p.summary)}`;
    case "sticky_remember_name":
      return `remembered their name: ${short(p.name, 40)}`;
    case "sticky_adopt":
      return `adopted a device: ${short(p.nickname ?? [p.make, p.model].filter(Boolean).join(" "), 60)}`;
    case "sticky_manual_attach":
      return `fetched the manual from ${short(p.url ?? p.file_path ?? "pasted text", 70)}`;
    case "sticky_manual_read":
      return `read manual page${p.to_page && p.to_page !== p.from_page ? `s ${p.from_page}-${p.to_page}` : ` ${p.from_page}`}`;
    case "sticky_profile_set":
      return `saved the device profile (${Array.isArray(p.error_codes) ? p.error_codes.length : 0} codes, ${Array.isArray(p.maintenance) ? p.maintenance.length : 0} upkeep tasks)`;
    case "sticky_relay":
      return `passed the owner's words on: ${short(p.message)}`;
    case "sticky_followup":
      return "sent a follow-up";
    case "sticky_remind":
      return "sent an upkeep reminder";
    case "sticky_overview":
      return "checked the overview";
    case "sticky_note":
      return `saved a note: ${short(p.note)}`;
    case "sticky_maintenance_done":
      return "marked upkeep done";
    default:
      return name;
  }
}
