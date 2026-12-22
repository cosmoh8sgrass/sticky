/**
 * A paper manual, photographed page by page, as one PDF. From here on it is a manual like any other:
 * the helper searches what the owner's agent read off the photos, and "Show me in the manual" shows the photo.
 */

type Jpeg = { bytes: Uint8Array; width: number; height: number; colours: number };

/** Size and colours stand in the frame header. Undefined for anything that is not a JPEG. */
export function readJpeg(bytes: Uint8Array): Jpeg | undefined {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return undefined;
  for (let at = 2; at + 9 < bytes.length; ) {
    if (bytes[at] !== 0xff) return undefined;
    const kind = bytes[at + 1];
    // C4, C8 and CC are tables, not frames.
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) return { bytes, height: bytes[at + 5] * 256 + bytes[at + 6], width: bytes[at + 7] * 256 + bytes[at + 8], colours: bytes[at + 9] };
    at += 2 + bytes[at + 2] * 256 + bytes[at + 3];
  }
  return undefined;
}

/** Every page is as large as its photo. */
export function photosToPdf(photos: Jpeg[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const starts: number[] = [];
  let size = 0;
  const add = (piece: string | Uint8Array): void => {
    const bytes = typeof piece === "string" ? new Uint8Array(Buffer.from(piece, "latin1")) : piece;
    parts.push(bytes);
    size += bytes.length;
  };
  const object = (...pieces: (string | Uint8Array)[]): void => {
    starts.push(size);
    add(`${starts.length} 0 obj`);
    pieces.forEach(add);
    add("endobj\n");
  };
  add("%PDF-1.4\n");
  object("<</Type/Catalog/Pages 2 0 R>>");
  object(`<</Type/Pages/Count ${photos.length}/Kids[${photos.map((_, at) => `${3 + at * 3} 0 R`).join(" ")}]>>`);
  photos.forEach(({ bytes, width, height, colours }, at) => {
    const [content, image] = [4 + at * 3, 5 + at * 3];
    const draw = `q ${width} 0 0 ${height} 0 0 cm /P Do Q`;
    object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${width} ${height}]/Contents ${content} 0 R/Resources<</XObject<</P ${image} 0 R>>>>>>`);
    object(`<</Length ${draw.length}>>stream\n${draw}\nendstream`);
    object(`<</Type/XObject/Subtype/Image/Width ${width}/Height ${height}/ColorSpace/Device${{ 1: "Gray", 4: "CMYK" }[colours] ?? "RGB"}/BitsPerComponent 8/Filter/DCTDecode/Length ${bytes.length}>>stream\n`, bytes, "\nendstream");
  });
  const table = size;
  add(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n${starts.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("")}trailer<</Size ${starts.length + 1}/Root 1 0 R>>\nstartxref\n${table}\n%%EOF`);
  return new Uint8Array(Buffer.concat(parts));
}
