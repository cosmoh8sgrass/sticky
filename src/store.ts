import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { AuditEvent, Binding, Case, Db, Device, ManualPage, Owner, Person, Route } from "./types.ts";

const EMPTY: Db = { version: 1, devices: {}, people: {}, bindings: {}, cases: [], audit: [] };

// Crockford base32 without the letters people misread on a printed sticker.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const CODE_PATTERN = /\b([A-Z]{3})-([2-9A-HJKMNP-TV-Z]{6})\b/i;
/** The same code as people type it off the sticker. Ordinary words look like this too, so it only counts when there is such a device. */
const TYPED_CODE = /(?<![\p{L}\p{N}])([A-Z]{3})[\s\-_.–—]{0,3}([2-9A-HJKMNP-TV-Z]{6})(?![\p{L}\p{N}])/giu;

const SPEAKING_FOR_MS = 6 * 3_600_000;

export function resolveDataDir(stateDir?: string): string {
  const base =
    stateDir ??
    process.env.OPENCLAW_STATE_DIR ??
    path.join(process.env.OPENCLAW_HOME ?? os.homedir(), ".openclaw");
  return path.join(base, "sticky");
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function addDays(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString();
}

function slug(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "device"
  );
}

function kindPrefix(kind: string): string {
  const letters = kind.toUpperCase().replace(/[^A-Z]/g, "");
  const consonants = letters[0] + letters.slice(1).replace(/[AEIOU]/g, "");
  return (consonants + letters + "XXX").slice(0, 3);
}

function randomCode(kind: string): string {
  const bytes = crypto.randomBytes(6);
  let tail = "";
  for (const byte of bytes) tail += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  return `${kindPrefix(kind)}-${tail}`;
}

const BACKUP_EVERY_MS = 10 * 60_000;
const MAX_AUDIT = 2000;

const pause = (ms: number): void => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** A name from outside: letters, digits and what stands inside names. A link or a line of its own is not a name. */
const cleanName = (raw: unknown): string => String(raw ?? "").replace(/[^\p{L}\p{M}\p{N}'’.-]+/gu, " ").trim().slice(0, 40).trim();

/**
 * One JSON file, rewritten atomically. The gateway is the main writer, but the
 * CLI can seed data too, so every read checks the file's mtime first.
 *
 * A power cut can still leave a file that was never flushed. Flushing on every change would cost a
 * family member time on every tap, so a good copy is put aside every ten minutes instead.
 */
/** Help for a device that has no sticker yet. It is kept with the device they scanned, and is not about that one. */
export const isWish = (c: Case): boolean => c.escalation?.reason === "new_device";

export class Store {
  readonly dir: string;
  private readonly file: string;
  private cache: Db | null = null;
  private cacheMtime = 0;
  private backedUpAt = 0;
  /** Hears that a change could not be written. Without a listener, the change throws. */
  onSaveError?: (error: unknown) => void;
  /** Set when the file was damaged at the start: when the copy that is used instead was made. */
  recoveredFrom?: string;

  constructor(dir: string) {
    this.dir = dir;
    this.file = path.join(dir, "db.json");
  }

  private load(): Db {
    let mtime = 0;
    try {
      mtime = fs.statSync(this.file).mtimeMs;
    } catch {
      mtime = 0;
    }
    if (this.cache && mtime === this.cacheMtime) return this.cache;
    this.cache = { ...structuredClone(EMPTY), ...(mtime === 0 ? {} : this.parse()) };
    this.cacheMtime = mtime;
    return this.cache!;
  }

  private parse(): Partial<Db> {
    try {
      return JSON.parse(fs.readFileSync(this.file, "utf8"));
    } catch (error) {
      const copy = `${this.file}.bak`;
      if (!fs.existsSync(copy)) throw error;
      const good = JSON.parse(fs.readFileSync(copy, "utf8"));
      this.recoveredFrom = fs.statSync(copy).mtime.toISOString();
      // Kept for whoever wants to look for what was in it.
      fs.copyFileSync(this.file, `${this.file}.damaged`);
      return good;
    }
  }

  private save(db: Db): void {
    this.cache = db;
    try {
      fs.mkdirSync(this.dir, { recursive: true });
      const tmp = `${this.file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
      // On Windows a virus scanner can hold the file for a moment.
      for (let left = 3; ; left--) {
        try {
          fs.renameSync(tmp, this.file);
          break;
        } catch (error) {
          if (!left) throw error;
          pause(20);
        }
      }
      this.cacheMtime = fs.statSync(this.file).mtimeMs;
      if (Date.now() - this.backedUpAt > BACKUP_EVERY_MS) this.backUp();
    } catch (error) {
      // With a full disk the family still needs its answers and its locks. The next change writes everything again.
      if (!this.onSaveError) throw error;
      this.onSaveError(error);
    }
  }

  private backUp(): void {
    const tmp = `${this.file}.bak.tmp`;
    fs.copyFileSync(this.file, tmp);
    const handle = fs.openSync(tmp, "r+");
    fs.fsyncSync(handle);
    fs.closeSync(handle);
    fs.renameSync(tmp, `${this.file}.bak`);
    this.backedUpAt = Date.now();
  }

  read(): Db {
    return this.load();
  }

  update<T>(mutate: (db: Db) => T): T {
    const db = this.load();
    const result = mutate(db);
    this.save(db);
    return result;
  }

  // Devices

  listDevices(): Device[] {
    return Object.values(this.load().devices)
      .filter((device) => !device.retiredAt)
      .sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  }

  /** The sticker is the key, so a chat is only ever linked by its exact code. */
  getDeviceByCode(code: string): Device | undefined {
    const upper = code.trim().toUpperCase();
    return this.listDevices().find((device) => device.code === upper);
  }

  getDevice(idOrCode: string | undefined): Device | undefined {
    if (!idOrCode) return undefined;
    const db = this.load();
    const wanted = idOrCode.trim();
    if (Object.hasOwn(db.devices, wanted)) return db.devices[wanted];
    const upper = wanted.toUpperCase();
    return Object.values(db.devices).find((d) => d.code === upper) ?? this.listDevices().find((d) => d.nickname.toLowerCase() === wanted.toLowerCase());
  }

  findDeviceByCodeIn(text: string | undefined): Device | undefined {
    for (const [, kind, tail] of (text ?? "").matchAll(TYPED_CODE)) {
      const device = this.getDeviceByCode(`${kind}-${tail}`);
      if (device) return device;
    }
    return undefined;
  }

  /** Nothing but the code of a device, however it was typed. */
  isOnlyCode(text: string): boolean {
    const rest = text.replace(/^\W*sticky\b/i, "").replace(/[^A-Za-z0-9]/g, "");
    return rest.length === 9 && Boolean(this.findDeviceByCodeIn(text));
  }

  addDevice(input: Omit<Device, "id" | "code" | "addedAt" | "maintenance" | "notes"> & { notes?: string[] }): Device {
    return this.update((db) => {
      const base = slug(input.nickname);
      let id = base;
      for (let n = 2; db.devices[id]; n++) id = `${base}-${n}`;
      const codes = new Set(Object.values(db.devices).map((d) => d.code));
      let code = randomCode(input.kind);
      while (codes.has(code)) code = randomCode(input.kind);
      const device: Device = { ...input, id, code, notes: input.notes ?? [], maintenance: [], addedAt: nowIso() };
      db.devices[id] = device;
      return device;
    });
  }

  patchDevice(id: string, mutate: (device: Device) => void): Device {
    return this.update((db) => {
      const device = db.devices[id];
      if (!device) throw new Error(`No device with id "${id}".`);
      mutate(device);
      return device;
    });
  }

  // Manuals are kept out of db.json: they are large and never edited.

  private manualFile(deviceId: string): string {
    return path.join(this.dir, "manuals", `${deviceId}.json`);
  }

  /** The PDF is kept to show a page as it is printed. Undefined for a web page or pasted text. */
  manualPdf(deviceId: string): string | undefined {
    const file = this.manualFile(deviceId).replace(/json$/, "pdf");
    return fs.existsSync(file) ? file : undefined;
  }

  /** Where a page of the manual is in its PDF. */
  manualSheet(deviceId: string, page: number): number {
    return this.loadManual(deviceId).find((one) => one.page === page)?.sheet ?? page;
  }

  saveManual(deviceId: string, pages: ManualPage[], pdf?: Uint8Array): void {
    const file = this.manualFile(deviceId);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(pages));
    // The old one is of another manual.
    if (pdf) fs.writeFileSync(file.replace(/json$/, "pdf"), pdf);
    else fs.rmSync(file.replace(/json$/, "pdf"), { force: true });
  }

  /** The last few stay in memory: a manual can be a megabyte, and every message looks into one. */
  private readonly manuals = new Map<string, { mtime: number; pages: ManualPage[] }>();
  loadManual(deviceId: string): ManualPage[] {
    try {
      const mtime = fs.statSync(this.manualFile(deviceId)).mtimeMs;
      const known = this.manuals.get(deviceId);
      const pages: ManualPage[] = known?.mtime === mtime ? known.pages : JSON.parse(fs.readFileSync(this.manualFile(deviceId), "utf8"));
      this.manuals.delete(deviceId);
      this.manuals.set(deviceId, { mtime, pages });
      if (this.manuals.size > 5) this.manuals.delete([...this.manuals.keys()][0]);
      return pages;
    } catch {
      return [];
    }
  }

  // People and bindings

  touchPerson(key: string): Person {
    return this.update((db) => {
      const existing = db.people[key];
      if (existing) {
        existing.lastSeen = nowIso();
        return existing;
      }
      const person: Person = { key, firstSeen: nowIso(), lastSeen: nowIso() };
      db.people[key] = person;
      return person;
    });
  }

  setPersonName(key: string, raw: string): void {
    const name = cleanName(raw);
    this.update((db) => {
      const person = db.people[key];
      if (!person || !name) return;
      person.name = name;
      delete person.nameFromApp;
    });
  }

  /** The name on their chat account, until they give one themselves. Anybody can put anything there, so only its letters are kept. */
  setAppName(key: string, raw: unknown): void {
    const name = cleanName(raw);
    if (!/\p{L}.*\p{L}/u.test(name) || !this.load().people[key] || this.load().people[key].name) return;
    this.update((db) => void Object.assign(db.people[key], { name, nameFromApp: true }));
  }

  /** Who is writing: the person whose phone it is, or whoever has just said their name on it. */
  speaker(key: string): string | undefined {
    const person = this.load().people[key];
    const now = person?.speaking;
    return now && Date.now() - new Date(now.at).getTime() < SPEAKING_FOR_MS ? now.name : person?.name;
  }

  /** The same for the owner, who has to know which phone to ring. */
  speakerForOwner(key: string): string | undefined {
    const [now, phone] = [this.speaker(key), this.load().people[key]?.name];
    return now && phone && now !== phone ? `${now} (on ${phone}'s phone)` : now;
  }

  /** Someone held their phone to this device's sticker. */
  noteScan(sessionKey: string, deviceId: string, personKey: string): void {
    this.update((db) => {
      const [device, person] = [db.devices[deviceId], db.people[personKey]];
      if (device) device.lastScan = { sessionKey, at: nowIso() };
      if (person) person.devices = [deviceId, ...(person.devices ?? []).filter((id) => id !== deviceId)].slice(0, 12);
    });
  }

  getBinding(sessionKey: string | undefined): Binding | undefined {
    if (!sessionKey) return undefined;
    return this.load().bindings[sessionKey];
  }

  bind(sessionKey: string, deviceId: string, personKey: string, route: Route): Binding {
    return this.update((db) => {
      const previous = db.bindings[sessionKey];
      const other = previous && previous.deviceId !== deviceId ? db.devices[previous.deviceId]?.nickname : undefined;
      const binding: Binding = {
        sessionKey,
        deviceId,
        personKey,
        channel: route.channel ?? previous?.channel,
        to: route.to ?? previous?.to,
        accountId: route.accountId ?? previous?.accountId,
        at: nowIso(),
        media: previous?.media,
        kept: previous?.kept,
        // The helper reads these at its next turn, by which time the chat is about another device.
        tapped: other ? previous?.tapped?.map((line) => (line.startsWith("(about ") ? line : `(about "${other}") ${line}`)) : previous?.tapped,
      };
      db.bindings[sessionKey] = binding;
      return binding;
    });
  }

  // Owner

  getOwner(): Owner | undefined {
    return this.load().owner;
  }

  setOwner(owner: Owner): void {
    this.update((db) => {
      db.owner = { ...db.owner, ...owner };
    });
  }

  // Cases

  /** The chat's newest case that is not over, about one device when it is named. */
  openCaseFor(sessionKey: string, deviceId?: string): Case | undefined {
    return this.load().cases.findLast((c) => c.sessionKey === sessionKey && c.status !== "resolved" && !isWish(c) && (!deviceId || c.deviceId === deviceId));
  }

  /** The device without a sticker that this chat has asked for. */
  openWish(sessionKey: string): Case | undefined {
    return this.load().cases.findLast((c) => c.sessionKey === sessionKey && c.status !== "resolved" && isWish(c));
  }

  casesForDevice(deviceId: string, limit = 5): Case[] {
    return this.load()
      .cases.filter((c) => c.deviceId === deviceId)
      .slice(-limit);
  }

  /** Changes the chat's open case, or opens one. `startNew` opens another even if one is open. */
  upsertCase(binding: Binding, mutate: (c: Case) => void, startNew = false): Case {
    return this.update((db) => {
      let found: Case | undefined;
      for (let i = db.cases.length - 1; i >= 0 && !startNew; i--) {
        const candidate = db.cases[i];
        if (candidate.sessionKey === binding.sessionKey && candidate.deviceId === binding.deviceId && candidate.status !== "resolved" && !isWish(candidate)) {
          found = candidate;
          break;
        }
      }
      if (!found) {
        found = {
          id: `case-${(db.lastCase = Math.max(db.lastCase ?? 0, ...db.cases.map((c) => Number(c.id.slice(5)) || 0)) + 1)}`,
          deviceId: binding.deviceId,
          personKey: binding.personKey,
          sessionKey: binding.sessionKey,
          openedAt: nowIso(),
          updatedAt: nowIso(),
          status: "open",
          problem: "",
          steps: [],
        };
        db.cases.push(found);
      }
      mutate(found);
      found.updatedAt = nowIso();
      return found;
    });
  }

  patchCase(id: string, mutate: (c: Case) => void): Case | undefined {
    return this.update((db) => {
      const found = db.cases.find((c) => c.id === id);
      if (found) {
        mutate(found);
        found.updatedAt = nowIso();
      }
      return found;
    });
  }

  // Audit

  /** Lets the live activity feed hear about audit entries as they are written. */
  onAudit?: (event: AuditEvent) => void;

  audit(event: Omit<AuditEvent, "at">): void {
    const entry: AuditEvent = { at: nowIso(), ...event };
    this.update((db) => {
      // A stranger who keeps writing must not push the scans and warnings of a whole week out of the log.
      const today = entry.at.slice(0, 10);
      const before = entry.kind === "unbound_turned_away" ? db.audit.findIndex((one) => one.kind === entry.kind && one.sessionKey === entry.sessionKey && one.at.startsWith(today)) : -1;
      if (before >= 0) entry.times = (db.audit.splice(before, 1)[0].times ?? 1) + 1;
      db.audit.push(entry);
      while (db.audit.length > MAX_AUDIT) {
        const count = new Map<string, number>();
        for (const { kind } of db.audit) count.set(kind, (count.get(kind) ?? 0) + 1);
        const [most] = [...count].sort((a, b) => b[1] - a[1])[0];
        db.audit.splice(db.audit.findIndex((one) => one.kind === most), 1);
      }
    });
    this.onAudit?.(entry);
  }

  // Leaving

  /** A new code for this device. Whoever had the old one has to scan again. */
  replaceCode(deviceId: string): Device {
    return this.update((db) => {
      const device = db.devices[deviceId];
      const codes = new Set(Object.values(db.devices).map((d) => d.code));
      do device.code = randomCode(device.kind);
      while (codes.has(device.code));
      for (const [key, binding] of Object.entries(db.bindings)) if (binding.deviceId === deviceId) delete db.bindings[key];
      delete device.lastScan;
      return device;
    });
  }

  /** Everything that says who this was. Returns how many cases went with them. */
  forget(personKey: string): number {
    // What was read aloud to them may have their name in it. The rest is recorded again when it is needed.
    fs.rmSync(path.join(this.dir, "voice"), { recursive: true, force: true });
    return this.update((db) => {
      const sessions = new Set([...Object.values(db.bindings).filter((one) => one.personKey === personKey).map((one) => one.sessionKey), ...db.cases.filter((c) => c.personKey === personKey).map((c) => c.sessionKey)]);
      const before = db.cases.length;
      db.lastCase = Math.max(db.lastCase ?? 0, ...db.cases.map((c) => Number(c.id.slice(5)) || 0));
      db.cases = db.cases.filter((c) => c.personKey !== personKey);
      db.audit = db.audit.filter((one) => !one.sessionKey || !sessions.has(one.sessionKey));
      db.undelivered = db.undelivered?.filter((one) => !one.aboutSession || !sessions.has(one.aboutSession));
      for (const key of sessions) delete db.bindings[key];
      for (const device of Object.values(db.devices)) if (device.lastScan && sessions.has(device.lastScan.sessionKey)) delete device.lastScan;
      delete db.people[personKey];
      if (db.owner?.backup === personKey) delete db.owner.backup;
      return before - db.cases.length;
    });
  }

  /** Work for a model that failed less than a day ago. */
  failedLately(what: string): boolean {
    const at = this.load().failed?.[what];
    return Boolean(at) && Date.now() - new Date(at!).getTime() < 86_400_000;
  }
  noteFailed(what: string, failed: boolean): void {
    if (!failed && !this.load().failed?.[what]) return;
    this.update((db) => {
      db.failed ??= {};
      if (failed) db.failed[what] = nowIso();
      else delete db.failed[what];
    });
  }
}
