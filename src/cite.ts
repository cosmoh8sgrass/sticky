/**
 * The helper names the place in the manual its answer rests on, in a last line that nobody sees:
 * "PAGE 34: Drain hose is kinked or clogged". The words are looked up before anybody is shown a page.
 */
import { plainKey } from "./cards.ts";
import type { ManualPage } from "./types.ts";

/** Words that stand on every page of a manual. */
const COMMON = new Set("the a an is are on in of to it its and or not for with no from your this that be when if at by".split(" "));
/** "Blinks" on the button is "is flashing" in the manual. */
const stem = (word: string): string => word.replace(/^flash/, "blink").replace(/(?:ing|ed|es|s)$/, "").replace(/^(?:not|wont|cannot|cant|doesnt|does)$/, "");
export const wordsOf = (text: string): string[] => plainKey(text).split(" ").filter((word) => word.length > 1 && !COMMON.has(word)).map(stem).filter(Boolean);

const LINE = /^[ \t*_>`-]*PAGE[ \t]+(\d{1,4})\b[ \t:.–-]*(.*)$/gm;

export function readCitation(reply: string): { text: string; page?: number; quote?: string } {
  const found = [...reply.matchAll(LINE)].at(-1);
  if (!found) return { text: reply };
  return { text: reply.replace(LINE, "").trim(), page: Number(found[1]), quote: found[2].replace(/^["“'«\s]+|["”'»*_`\s]+$/g, "") };
}

/** The page that says this: the named one, or the one where the same words really stand. Undefined when the manual says it nowhere. */
export function pageWith(pages: ManualPage[], page: number, quote: string): number | undefined {
  const words = [...new Set(wordsOf(quote))];
  if (words.length < 3) return undefined;
  const says = (one: ManualPage | undefined): boolean => {
    if (!one) return false;
    const here = new Set(wordsOf(one.text));
    return words.filter((word) => here.has(word)).length >= words.length * 0.8;
  };
  if (says(pages.find((one) => one.page === page))) return page;
  const copied = plainKey(quote);
  return pages.find((one) => ` ${plainKey(one.text)} `.includes(` ${copied} `))?.page;
}
