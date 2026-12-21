// Adopts the eight real devices in manuals.json the way an owner would:
// one chat message each, from the owner's sandbox phone. The agent has to
// find the official manual on its own. What it found is written to
// results/adoption.json and compared with the reference manual listed in manuals.json.
//
// Usage: node eval/adopt.mjs            adopt whatever is not adopted yet
//        node eval/adopt.mjs --refresh  only re-read what Sticky now holds
import fs from "node:fs";
import { say, simState, sleep, stickyState } from "./lib.mjs";

const OWNER = { id: 5550100, name: "Sam" };
const HERE = new URL(".", import.meta.url);
const set = JSON.parse(fs.readFileSync(new URL("manuals.json", HERE), "utf8"));
const outFile = new URL("results/adoption.json", HERE);
const refreshOnly = process.argv.includes("--refresh");

// How a person would say it. manuals.json keeps the manual's own model lists.
// The router's hardware version is on its label, and the agent asks for it if it is left out.
const SPOKEN = {
  "epson-l3250-printer": ["Epson EcoTank L3250 printer", "study"],
  "tplink-archer-c6-router": ["TP-Link Archer C6 Wi-Fi router (the label says Ver: 4.0)", "hallway"],
  "lg-fhp1209-washer": ["LG FHP1209Z5M front-load washing machine", "utility room"],
  "daikin-mtkm35xv-ac": ["Daikin MTKM35XV16VAA split air conditioner", "bedroom"],
  "bosch-sms66gi01i-dishwasher": ["Bosch SMS66GI01I dishwasher", "kitchen"],
  "kent-grand-plus-b-purifier": ["Kent Grand Plus-B RO water purifier", "kitchen"],
  "irobot-roomba-600-vacuum": ["iRobot Roomba 690 robot vacuum", "living room"],
  "instant-pot-duo-cooker": ["Instant Pot Duo 5.7 litre pressure cooker, bought in the UK", "kitchen"],
};

const done = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
const host = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return "";
  }
};

function describe(device, added, previous = {}) {
  return {
    ...previous,
    deviceId: added?.id ?? null,
    code: added?.code ?? null,
    nickname: added?.nickname ?? null,
    manualUrl: added?.manual?.url ?? null,
    manualPages: added?.manual?.pages ?? 0,
    referencePages: device.pages,
    sameHostAsReference: Boolean(added?.manual?.url) && host(added.manual.url) === host(device.manualUrl),
    sameFileAsReference: added?.manual?.url === device.manualUrl,
    codes: added?.profile?.errorCodes?.length ?? 0,
    upkeepTasks: added?.maintenance?.length ?? 0,
  };
}

const ownerBotMessages = async () => (await simState()).chats.find((chat) => chat.id === OWNER.id)?.messages.filter((message) => message.from === "bot").length ?? 0;

/**
 * The owner's agent sends progress notes on long jobs, so the first reply is
 * not the end. Adoption is over when the device has its profile, or the chat
 * has been quiet for a while (the agent may be waiting on a question).
 */
async function waitForAdoption(before, timeoutMs) {
  const started = Date.now();
  let quietSince = Date.now();
  let lastCount = await ownerBotMessages();
  let added;
  let profileAt = 0;
  while (Date.now() - started < timeoutMs) {
    await sleep(3000);
    const devices = (await stickyState()).devices;
    added = Object.values(devices).find((entry) => !before.has(entry.id));
    const count = await ownerBotMessages();
    if (count !== lastCount) {
      lastCount = count;
      quietSince = Date.now();
    }
    const quietMs = Date.now() - quietSince;
    if (added?.profile && !profileAt) profileAt = Date.now();
    if (added?.profile && quietMs > 12_000) break;
    if (quietMs > 90_000) break;
  }
  return { added, seconds: Math.round(((profileAt || Date.now()) - started) / 1000) };
}

for (const device of set.devices) {
  const [spoken, room] = SPOKEN[device.id];
  if (refreshOnly || done[device.id]?.code) {
    const held = Object.values((await stickyState()).devices).find((entry) => entry.id === done[device.id]?.deviceId);
    if (held) done[device.id] = describe(device, held, done[device.id]);
  } else {
    const before = new Set(Object.keys((await stickyState()).devices));
    const first = await say(OWNER.id, OWNER.name, `Please adopt this for Sticky: our ${spoken}. It is in the ${room} and everyone at home uses it.`, { timeoutMs: 480_000, settleMs: 5000 });
    const { added, seconds } = await waitForAdoption(before, 480_000);
    // Counted from the first reply, which itself took firstReplySeconds.
    done[device.id] = describe(device, added, { asked: spoken, seconds: seconds + Math.round((first.ms ?? 0) / 1000), firstReplySeconds: first.ms == null ? null : Math.round(first.ms / 1000) });
  }
  fs.writeFileSync(outFile, `${JSON.stringify(done, null, 2)}\n`);
  const row = done[device.id];
  if (row) console.log(`${device.id}: ${row.code ?? "NOT ADOPTED"}${row.seconds ? ` in ${row.seconds}s` : ""}, manual ${row.manualPages}p (reference ${row.referencePages}p, same host: ${row.sameHostAsReference}), ${row.codes} codes, ${row.upkeepTasks} upkeep tasks`);
}
