import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import type { AuditEvent, Binding, Case, Db, Device, ManualPage, Owner, Person, Route } from "./types.ts";

const EMPTY: Db = { version: 1, devices: {}, people: {}, bindings: {}, cases: [], audit: [] };

// Crockford base32 without the letters people misread on a printed sticker.
const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

export const CODE_PATTERN = /\b([A-Z]{3})-([2-9A-HJKMNP-TV-Z]{6})\b/i;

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

/**
 * One JSON file, rewritten atomically. The gateway is the main writer, but the
 * CLI can seed data too, so every read checks the file's mtime first.
 */
export class Store {
  readonly dir: string;
  private readonly file: string;
  private cache: Db | null = null;
  private cacheMtime = 0;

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
    if (mtime === 0) {
      this.cache = structuredClone(EMPTY);
    } else {
      this.cache = { ...structuredClone(EMPTY), ...JSON.parse(fs.readFileSync(this.file, "utf8")) };
    }
    this.cacheMtime = mtime;
    return this.cache!;
  }

  private save(db: Db): void {
    fs.mkdirSync(this.dir, { recursive: true });
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
    fs.renameSync(tmp, this.file);
    this.cache = db;
    this.cacheMtime = fs.statSync(this.file).mtimeMs;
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
    return Object.values(this.load().devices).sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  }

  getDevice(idOrCode: string | undefined): Device | undefined {
    if (!idOrCode) return undefined;
    const db = this.load();
    const wanted = idOrCode.trim();
    if (db.devices[wanted]) return db.devices[wanted];
    const upper = wanted.toUpperCase();
    return Object.values(db.devices).find((d) => d.code === upper || d.nickname.toLowerCase() === wanted.toLowerCase());
  }

  findDeviceByCodeIn(text: string | undefined): Device | undefined {
    if (!text) return undefined;
    const match = CODE_PATTERN.exec(text);
    if (!match) return undefined;
    return this.getDevice(`${match[1]}-${match[2]}`.toUpperCase());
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

  saveManual(deviceId: string, pages: ManualPage[]): void {
    fs.mkdirSync(path.dirname(this.manualFile(deviceId)), { recursive: true });
    fs.writeFileSync(this.manualFile(deviceId), JSON.stringify(pages));
  }

  loadManual(deviceId: string): ManualPage[] {
    try {
      return JSON.parse(fs.readFileSync(this.manualFile(deviceId), "utf8"));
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

  setPersonName(key: string, name: string): void {
    this.update((db) => {
      const person = db.people[key];
      if (!person) return;
      person.name = name;
      delete person.nameFromApp;
    });
  }

  /** The name on their chat account, until they give one themselves. Anybody can put anything there, so only its letters are kept. */
  setAppName(key: string, raw: unknown): void {
    const name = String(raw ?? "").replace(/[^\p{L}\p{M}\p{N}'’.-]+/gu, " ").trim().slice(0, 40).trim();
    if (!/\p{L}.*\p{L}/u.test(name) || !this.load().people[key] || this.load().people[key].name) return;
    this.update((db) => void Object.assign(db.people[key], { name, nameFromApp: true }));
  }

  getBinding(sessionKey: string | undefined): Binding | undefined {
    if (!sessionKey) return undefined;
    return this.load().bindings[sessionKey];
  }

  bind(sessionKey: string, deviceId: string, personKey: string, route: Route): Binding {
    return this.update((db) => {
      const previous = db.bindings[sessionKey];
      const binding: Binding = {
        sessionKey,
        deviceId,
        personKey,
        channel: route.channel ?? previous?.channel,
        to: route.to ?? previous?.to,
        accountId: route.accountId ?? previous?.accountId,
        at: nowIso(),
        tapped: previous?.tapped,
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

  openCaseFor(sessionKey: string): Case | undefined {
    const cases = this.load().cases;
    for (let i = cases.length - 1; i >= 0; i--) {
      if (cases[i].sessionKey === sessionKey && cases[i].status !== "resolved") return cases[i];
    }
    return undefined;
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
        if (candidate.sessionKey === binding.sessionKey && candidate.deviceId === binding.deviceId && candidate.status !== "resolved") {
          found = candidate;
          break;
        }
      }
      if (!found) {
        found = {
          id: `case-${db.cases.length + 1}`,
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
      db.audit.push(entry);
      if (db.audit.length > 2000) db.audit.splice(0, db.audit.length - 2000);
    });
    this.onAudit?.(entry);
  }
}
