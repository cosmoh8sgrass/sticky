/**
 * Reads a message aloud. OpenClaw makes the sound, by default with Microsoft's voices, which need no
 * key and no account. Nothing goes there before somebody presses 🔊.
 */
import { languageIn } from "./words.ts";

export type Clip = { file: string; asVoice: boolean };
export type Voice = (text: string, language?: string) => Promise<Clip | undefined>;

const VOICES: Record<string, string> = {
  english: "en-GB-SoniaNeural",
  hindi: "hi-IN-SwaraNeural",
  "hindi in latin letters": "en-IN-NeerjaNeural",
  arabic: "ar-EG-SalmaNeural",
  spanish: "es-ES-ElviraNeural",
  french: "fr-FR-DeniseNeural",
  german: "de-DE-KatjaNeural",
  italian: "it-IT-ElsaNeural",
  portuguese: "pt-BR-FranciscaNeural",
  chinese: "zh-CN-XiaoxiaoNeural",
};
/** Hears for itself which language a text is in. */
const ANY_LANGUAGE = "en-US-AvaMultilingualNeural";
/** The voice for a text, by the language it is in, or else the one they usually write in. Its name begins with its locale. */
export const voiceFor = (text: string, language = "english"): string => VOICES[languageIn(text) ?? language] ?? ANY_LANGUAGE;

/** Without what would be read out as "hourglass". A line break is a pause. */
export const spoken = (text: string): string =>
  text
    .replace(/[\u2066-\u2069]|\p{Extended_Pictographic}|\ufe0f/gu, "")
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => (/[.!?:,;।。！？]$/.test(line) ? line : `${line}.`))
    .join("\n");

export function createVoice(api: any): Voice | undefined {
  if (typeof api.runtime?.tts?.textToSpeech !== "function") return undefined;
  return async (text, language) => {
    const cfg = api.runtime.config.current();
    const voice = voiceFor(text, language);
    try {
      // An owner who has set up a voice of their own hears that one.
      const clip = await api.runtime.tts.textToSpeech({ text: spoken(text), cfg, channel: "telegram", timeoutMs: 20_000, ...(cfg?.tts?.provider ? {} : { overrides: { provider: "microsoft", providerOverrides: { microsoft: { voice } } } }) });
      if (clip?.success && clip.audioPath) return { file: clip.audioPath, asVoice: clip.audioAsVoice ?? clip.voiceCompatible ?? false };
      api.logger.warn(`[sticky] could not read aloud: ${String(clip?.error ?? "no sound came back")}`);
    } catch (error) {
      api.logger.warn(`[sticky] could not read aloud: ${String(error)}`);
    }
    return undefined;
  };
}
