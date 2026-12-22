/** Files for the browser demo: a map that lives as long as the page does. */
const files = new Map<string, { text: string; mtimeMs: number }>();
let writes = 0;

const missing = (file: string): never => {
  throw new Error(`ENOENT: ${file}`);
};

export default {
  existsSync: (file: string) => files.has(file),
  mkdirSync: () => undefined,
  statSync: (file: string) => files.get(file) ?? missing(file),
  readFileSync: (file: string) => (files.get(file) ?? missing(file)).text,
  writeFileSync: (file: string, text: string) => void files.set(file, { text, mtimeMs: ++writes }),
  appendFileSync: (file: string, text: string) => void files.set(file, { text: (files.get(file)?.text ?? "") + text, mtimeMs: ++writes }),
  // A handle is the name of the file. There is no disk to wait for.
  openSync: (file: string) => file,
  fsyncSync: () => undefined,
  closeSync: () => undefined,
  rmSync: (file: string) => void files.delete(file),
  copyFileSync: (from: string, to: string) => void files.set(to, files.get(from) ?? missing(from)),
  renameSync(from: string, to: string) {
    files.set(to, files.get(from) ?? missing(from));
    files.delete(from);
  },
};
