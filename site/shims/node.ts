/** The few other Node modules the plugin names. The demo never gets as far as using most of them. */
const join = (...parts: string[]): string => parts.join("/");
const unused = (): never => {
  throw new Error("not in the browser demo");
};

const [deflateSync, inflateSync, crc32, fileURLToPath] = [unused, unused, unused, () => "/"];
export { crc32, deflateSync, fileURLToPath, inflateSync };
export const randomUUID = (): string => crypto.randomUUID();
export default { join, resolve: join, dirname: (file: string) => file.replace(/\/[^/]*$/, ""), homedir: () => "/", tmpdir: () => "/", randomUUID, randomBytes: (size: number): Uint8Array => crypto.getRandomValues(new Uint8Array(size)), randomInt: unused, createHash: unused, isIP: unused };
