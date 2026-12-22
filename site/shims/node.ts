/** The few other Node modules the plugin names. The demo never gets as far as using most of them. */
const join = (...parts: string[]): string => parts.join("/");
const unused = (): never => {
  throw new Error("not in the browser demo");
};

export const randomUUID = (): string => crypto.randomUUID();
export default { join, dirname: (file: string) => file.replace(/\/[^/]*$/, ""), homedir: () => "/", tmpdir: () => "/", randomUUID, randomBytes: unused, randomInt: unused, createHash: unused, isIP: unused };
