/** A line that is missing in one language, or that lost its {owner}, reaches people as a hole in a sentence. */
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { ENGLISH, languageIn, say } from "../src/words.ts";

const languages: Record<string, Record<string, unknown>> = JSON.parse(fs.readFileSync(new URL("../assets/words.json", import.meta.url), "utf8"));
const holes = (line: unknown): string => [...new Set([...String(line).matchAll(/\{\w+\}/g)].map(String))].sort().join(" ");

test("every language has every line, with the same places to fill in", () => {
  for (const [language, words] of Object.entries(languages)) {
    for (const [key, line] of Object.entries(ENGLISH)) {
      assert.ok(words[key], `${language} has no "${key}"`);
      assert.equal(holes(words[key]), holes(line), `${language}, "${key}"`);
    }
    assert.deepEqual(Object.keys(words).filter((key) => !(key in ENGLISH)), [], `${language} has lines that nobody uses`);
  }
});

test("a message says which language it is in, and a word that is said everywhere says nothing", () => {
  const messages: Record<string, string[]> = {
    english: ["The internet is down", "it wont turn on", "My printer keeps beeping, what do I do?"],
    "hindi in latin letters": ["yeh kya aa raha hai", "net nahi chal raha hai", "machine beech mein ruk gayi"],
    hindi: ["मशीन नहीं चल रही"],
    arabic: ["الإنترنت لا يعمل"],
    spanish: ["No funciona la lavadora", "¿Qué es esta luz naranja?"],
    french: ["Le wifi ne marche pas", "c'est quoi ce voyant sur la machine"],
    german: ["Der Drucker geht nicht", "was ist das für ein Licht"],
    italian: ["la stampante non funziona", "cosa è questa luce della lavatrice, non va"],
    portuguese: ["a máquina não liga", "o que é isto? não funciona"],
    chinese: ["打印机坏了"],
  };
  for (const [language, said] of Object.entries(messages)) for (const line of said) assert.equal(languageIn(line), language, line);
  for (const line of ["ok", "HE02", "wifi", "thanks", "تصویر نہیں آ رہی ہے", "プリンターが動かない、電源は入る", "Принтер не печатает", "drukarka nie działa"]) assert.equal(languageIn(line), undefined, line);
});

test("a name in English letters stays in one piece in an Arabic line", () => {
  assert.equal(say("هذا {device} في البيت", { device: "Router in the hall" }), "هذا \u2068Router in the hall\u2069 في البيت");
  assert.equal(say("This is the {device}.", { device: "Router in the hall" }), "This is the Router in the hall.");
});
