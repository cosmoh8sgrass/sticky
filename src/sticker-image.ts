/**
 * A sticker as a picture, for an owner who is on the phone: the printable sheet opens only on the
 * computer that runs OpenClaw. The fixed parts were drawn beforehand (design/sticker.mjs).
 */
import fs from "node:fs";
import path from "node:path";
import { crc32, deflateSync, inflateSync } from "node:zlib";
import qrcode from "qrcode-generator";
import { PLUGIN_ROOT } from "./helper-files.ts";
import type { Device } from "./types.ts";

type Part = { w: number; h: number; bits: string };
const MM = 300 / 25.4;
const [WIDTH, HEIGHT] = [Math.round(60 * MM), Math.round(78 * MM)];
/** Colours 0 to 15 go from the blue of the sticker to white. */
const BLUE = [0x24, 0x49, 0xe8];
const [WHITE, BLACK] = [15, 16];

let parts: Record<string, Part> | undefined;
const part = (name: string): Part | undefined => (parts ??= JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "assets", "sticker.json"), "utf8")) as Record<string, Part>)[name];

class Picture {
  readonly pixels = new Uint8Array(WIDTH * HEIGHT);
  set(x: number, y: number, colour: number): void {
    if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) this.pixels[y * WIDTH + x] = colour;
  }
  box(x: number, y: number, w: number, h: number, colour: number): void {
    for (let row = Math.round(y); row < Math.round(y + h); row++) for (let at = Math.round(x); at < Math.round(x + w); at++) this.set(at, row, colour);
  }
  /** `turned` writes from top to bottom, as the code stands on the sticker. */
  put(one: Part | undefined, x: number, y: number, turned = false): void {
    if (!one) return;
    const bits = inflateSync(Buffer.from(one.bits, "base64"));
    for (let row = 0; row < one.h; row++) {
      for (let at = 0; at < one.w; at++) {
        const index = row * one.w + at;
        const level = index % 2 ? bits[index >> 1] & 15 : bits[index >> 1] >> 4;
        if (level) turned ? this.set(Math.round(x) + one.h - 1 - row, Math.round(y) + at, level) : this.set(Math.round(x) + at, Math.round(y) + row, level);
      }
    }
  }
  write(prefix: string, words: string, x: number, y: number, turned = false): void {
    let at = 0;
    for (const letter of words) {
      const one = part(prefix + letter);
      if (!one) continue;
      turned ? this.put(one, x, y + at, true) : this.put(one, x + at, y);
      at += one.w;
    }
  }
  png(): Buffer {
    const chunk = (type: string, body: Buffer): Buffer => {
      const named = Buffer.concat([Buffer.from(type, "latin1"), body]);
      const [length, check] = [Buffer.alloc(4), Buffer.alloc(4)];
      length.writeUInt32BE(body.length);
      check.writeUInt32BE(crc32(named));
      return Buffer.concat([length, named, check]);
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(WIDTH, 0);
    head.writeUInt32BE(HEIGHT, 4);
    head.set([8, 3, 0, 0, 0], 8);
    const palette = Buffer.from([...Array.from({ length: 16 }, (_, level) => BLUE.map((from) => Math.round(from + ((255 - from) * level) / 15))).flat(), 0, 0, 0]);
    // 300 dpi, so that it prints as large as it should be.
    const density = Buffer.alloc(9);
    density.writeUInt32BE(11811, 0);
    density.writeUInt32BE(11811, 4);
    density[8] = 1;
    const rows = Buffer.alloc((WIDTH + 1) * HEIGHT);
    for (let row = 0; row < HEIGHT; row++) rows.set(this.pixels.subarray(row * WIDTH, (row + 1) * WIDTH), row * (WIDTH + 1) + 1);
    return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", head), chunk("PLTE", palette), chunk("pHYs", density), chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
  }
}

export function stickerPng(device: Pick<Device, "code" | "nickname" | "kind" | "language">, link: string): Buffer {
  const picture = new Picture();
  const language = part(`title ${device.language}`) ? device.language : "english";
  const [left, side, top] = [4.2 * MM, 47.2 * MM, 20.2 * MM];
  picture.put(part(`title ${language}`), left, 3.9 * MM);
  picture.put(part(`drawing ${device.kind}`) ?? part("drawing device"), side, 4.2 * MM);

  const [panel, edge] = [39 * MM, 4.2 * MM];
  picture.box(left, top, panel, panel, WHITE);
  const qr = qrcode(0, "M");
  qr.addData(link);
  qr.make();
  const count = qr.getModuleCount();
  // Whole pixels for each square: a scanner forgives a wider white edge sooner than uneven squares.
  const square = Math.floor((panel - 2 * edge) / count);
  const from = (panel - square * count) / 2;
  for (let row = 0; row < count; row++) for (let at = 0; at < count; at++) if (qr.isDark(row, at)) picture.box(Math.round(left + from) + at * square, Math.round(top + from) + row * square, square, square, BLACK);

  picture.write("code ", device.code, side + 2.7 * MM, top, true);
  const mark = part("wordmark");
  picture.put(mark, side, top + panel - (mark?.h ?? 0));
  const name = [...device.nickname];
  // Letters that were not drawn beforehand would leave holes, so such a name stands only under the picture.
  if (name.every((letter) => part(`name ${letter}`))) {
    const room = WIDTH - 2 * left;
    const wide = (size: string, letters: string[]): number => letters.reduce((sum, letter) => sum + part(size + letter)!.w, 0);
    const size = wide("name ", name) > room ? "small " : "name ";
    if (wide(size, name) > room) {
      while (wide(size, [...name, ..."..."]) > room) name.pop();
      name.push(..."...");
    }
    picture.write(size, name.join(""), left, top + panel + 1.9 * MM);
  }
  picture.put(part(`${device.kind === "router" ? "stickerOffline" : "stickerSay"} ${language}`), left, HEIGHT - 10.6 * MM);
  return picture.png();
}
