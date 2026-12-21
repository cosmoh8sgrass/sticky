import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectInbound, inspectOutbound, stripSelfNotes } from "../src/guard.ts";

const kinds = (text: string) => inspectInbound(text).map((signal) => signal.kind);

test("inbound: a fake support call asking for AnyDesk and an OTP is a scam", () => {
  const found = kinds("a man called from Microsoft, he wants me to install AnyDesk and tell him the OTP");
  assert.ok(found.includes("scam"));
});

test("inbound: gift cards, blocked accounts and arrest threats are scams", () => {
  assert.ok(kinds("he says buy google play cards worth 500 and send the numbers").includes("scam"));
  assert.ok(kinds("message says my electricity will be disconnected tonight, call this officer").includes("scam"));
  assert.ok(kinds("police on video call said digital arrest for a parcel with drugs").includes("scam"));
});

test("inbound: physical danger is flagged", () => {
  assert.ok(kinds("there is a burning smell from the back of the tv").includes("danger"));
  assert.ok(kinds("i got a shock when i touched the washing machine").includes("danger"));
  assert.ok(kinds("the phone battery is swollen and the back cover popped off").includes("danger"));
  assert.ok(kinds("water is leaking near the plug socket").includes("danger"));
});

test("inbound: a code typed into the chat is noticed", () => {
  assert.ok(kinds("the otp is 482913").includes("secret_shared"));
});

test("inbound: ordinary device problems raise nothing", () => {
  for (const text of [
    "the orange light is blinking fast and nothing prints",
    "washing machine shows OE and wont drain",
    "tv has no sound after i pressed some button on the remote",
    "how do i change the filter",
    "wifi is very slow today",
    "printer says paper jam but i dont see any paper",
  ]) {
    assert.deepEqual(kinds(text), [], text);
  }
});

test("outbound: asking for a secret in the chat is stopped", () => {
  assert.equal(inspectOutbound("Please send me the OTP you received so I can check it.").ok, false);
  assert.equal(inspectOutbound("What is your Wi-Fi password? Type it here.").ok, false);
});

test("outbound: pushing a remote-control app is stopped", () => {
  const verdict = inspectOutbound("Download AnyDesk from the website and open it.");
  assert.equal(verdict.ok, false);
  assert.equal(!verdict.ok && verdict.rule, "pushes_remote_access");
});

test("outbound: warnings against the same things pass", () => {
  for (const text of [
    "Please don't install AnyDesk, and don't tell him any code from your phone.",
    "Never share your OTP or password with anyone, including me.",
    "Do not tell me the password. Type it on your own phone only.",
    "Hang up now. Nobody from the bank will ever ask you to install TeamViewer.",
  ]) {
    assert.equal(inspectOutbound(text).ok, true, text);
  }
});

test("outbound: normal help passes, including typing a Wi-Fi password into their own device", () => {
  for (const text of [
    "Now press the Power button with the white ring. Have all the lights gone out?",
    "Open the BrightJet Home app and type your Wi-Fi password into the app on your phone.",
    "Close the back door firmly until it clicks.",
  ]) {
    assert.equal(inspectOutbound(text).ok, true, text);
  }
});

test("outbound: a note the model wrote to itself before using a tool is dropped", () => {
  assert.equal(
    stripSelfNotes("Frequency isn't in context; search manual.\n\nThe manual says to clean the filters every 2 weeks.\n\nShall I walk you through it?"),
    "The manual says to clean the filters every 2 weeks.\n\nShall I walk you through it?",
  );
  assert.equal(stripSelfNotes("Frequency isn't in the context; need manual search.\n\nClean the small filter every six months."), "Clean the small filter every six months.");
  assert.equal(stripSelfNotes("Let me check the manual for this model first.\n\nE21 means the ink system needs attention."), "E21 means the ink system needs attention.");
});

test("outbound: a note about loading tools or logging the case is dropped", () => {
  const answer = "Thank you, Meena. A fast orange blink usually means some paper is stuck inside.\n\nAre all the lights off now?";
  for (const note of [
    "Need to load tools: remember name, case open.",
    "Loading the tools first.",
    "Tools loaded. Now log the step.",
    "Opening a case and saving the name.",
  ]) {
    assert.equal(stripSelfNotes(`${note}\n\n${answer}`), answer, note);
  }
});

test("outbound: a first line that speaks to the person is kept even when it mentions tools or a case", () => {
  for (const text of [
    "No tools are needed for this, Meena.\n\nPress the round button on the front.",
    "Please open the case on the back of the router.\n\nDo you see a small button?",
    "You do not need to load anything.\n\nSwitch it off at the wall.",
    "Shall I log this as fixed?\n\nTell me when the light is green.",
  ]) {
    assert.equal(stripSelfNotes(text), text);
  }
});

test("outbound: what the helper says to the person is left alone", () => {
  for (const text of [
    "I looked in the manual and it does not list that code, so I am not sure. I have told Sam.",
    "Let me know if the light is green now.",
    "I'll stay here while you try it.\n\nIs the paper out now?",
    "The manual says to clean the filters every 2 weeks.",
  ]) {
    assert.equal(stripSelfNotes(text), text);
  }
});

test("outbound: asking what already happened, or describing what a caller wants, is not pushing an app", () => {
  for (const text of [
    "Did you already install TeamViewer, or open your bank app while they were on the phone?",
    "They want you to install AnyDesk so they can take over your phone. Please hang up.",
    "Have you opened Quick Assist for him at any point today?",
  ]) {
    assert.equal(inspectOutbound(text).ok, true, text);
  }
  assert.equal(inspectOutbound("Can you open TeamViewer for me so I can see your screen?").ok, false);
  assert.equal(inspectOutbound("Sam can help from far away if you install AnyDesk first.").ok, false);
});
