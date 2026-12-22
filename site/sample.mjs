// Takes the devices for the browser demo from a real Sticky data folder: node site/sample.mjs <folder with db.json>
// Recordings already in sample.json stay.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const file = fileURLToPath(new URL("sample.json", import.meta.url));
const known = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : { devices: [], recordings: [] };
const db = JSON.parse(fs.readFileSync(path.join(process.argv[2], "db.json"), "utf8"));
const devices = Object.values(db.devices).map((device) => {
  const before = known.devices.find((entry) => entry.model === device.model);
  // Translations that were made for the demo are kept as long as the English is the same.
  const same = before && JSON.stringify(before.cards.english) === JSON.stringify(device.cards.english);
  const maintenance = device.maintenance.map(({ lastDone, lastRemindedAt, ...task }) => ({ ...task, says: { ...(same && before.maintenance.find((entry) => entry.id === task.id)?.says), ...task.says } }));
  return { ...device, maintenance, cards: { ...(same && before.cards), ...device.cards } };
});
fs.writeFileSync(file, `${JSON.stringify({ devices, recordings: known.recordings }, null, 1)}\n`);
console.log(devices.map((device) => `${device.code} ${device.nickname}: ${Object.keys(device.cards).length} languages`).join("\n"));
