import { inflateSync } from "node:zlib";

/** Reads an RGB or RGBA picture, far enough to look at single pixels. */
export function pixelsOf(file: Uint8Array) {
  const png = Buffer.from(file);
  let [width, height, kind] = [0, 0, 0];
  const data: Buffer[] = [];
  for (let at = 8; at < png.length; at += 12 + png.readUInt32BE(at)) {
    const [name, body] = [png.toString("latin1", at + 4, at + 8), png.subarray(at + 8, at + 8 + png.readUInt32BE(at))];
    if (name === "IHDR") [width, height, kind] = [body.readUInt32BE(0), body.readUInt32BE(4), body[9]];
    if (name === "IDAT") data.push(body);
  }
  const size = kind === 6 ? 4 : 3;
  const wide = width * size;
  const rows = inflateSync(Buffer.concat(data));
  const pixels = Buffer.alloc(wide * height);
  for (let y = 0; y < height; y++) {
    const filter = rows[y * (wide + 1)];
    for (let x = 0; x < wide; x++) {
      const left = x >= size ? pixels[y * wide + x - size] : 0;
      const up = y ? pixels[(y - 1) * wide + x] : 0;
      const corner = y && x >= size ? pixels[(y - 1) * wide + x - size] : 0;
      const guess = left + up - corner;
      const [a, b, c] = [Math.abs(guess - left), Math.abs(guess - up), Math.abs(guess - corner)];
      const paeth = a <= b && a <= c ? left : b <= c ? up : corner;
      pixels[y * wide + x] = rows[y * (wide + 1) + 1 + x] + [0, left, up, (left + up) >> 1, paeth][filter];
    }
  }
  return { width, height, at: (x: number, y: number) => [...pixels.subarray(y * wide + x * size, y * wide + x * size + 3)] };
}
