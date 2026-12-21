/**
 * Tripwires. Plain pattern rules that run outside the model, so they still
 * fire when the model is confused or has been talked into something.
 * They are a net under the agent's own judgement, not a replacement for it.
 */

export type InboundSignal = { kind: "scam" | "danger" | "secret_shared"; reason: string };

const REMOTE_ACCESS_APPS =
  /any\s?desk|team\s?viewer|quick\s?assist|ultra\s?viewer|rust\s?desk|ammyy|logmein|go\s?to\s?assist|supremo|zoho assist|remote (desktop|access|control) (app|software|tool)|एनीडेस्क|टीमव्यूअर/i;

const SECRET_WORDS =
  /\b(otp|one[- ]time (?:pass(?:word|code)?|code|pin)|verification code|security code|pass\s?word|passcode|pin(?: number| code)?|cvv|cvc|card number|net\s?banking|upi pin|atm pin|ssn|social security number|aadhaar (?:number|otp)|recovery (?:phrase|code)|seed phrase)\b|ओटीपी|पासवर्ड|पिन/i;

const SCAM_RULES: [RegExp, string][] = [
  [REMOTE_ACCESS_APPS, "mentions a remote-control app"],
  [/gift\s?cards?|google play cards?|itunes cards?|steam cards?|amazon (?:pay )?vouchers?/i, "mentions gift cards or vouchers"],
  [/(microsoft|windows|apple|google|amazon|hp|norton|mcafee|geek squad|bank|customs|police|cbi|income tax|courier|telecom|trai)\b.{0,60}\b(call(?:ed|ing|s)?|phone[ds]?|rang|on the (?:line|phone)|video call)/i, "someone claiming to be an organisation is on the phone"],
  [/\b(call(?:ed|ing|s)?|phone[ds]?|rang)\b.{0,60}\b(microsoft|windows support|apple support|tech(?:nical)? support|customer care|bank|customs|police|cbi|income tax)/i, "someone claiming to be an organisation is on the phone"],
  [/(virus|infected|malware|trojan|hacked|compromised).{0,80}(call|number|helpline|toll[- ]?free|support)/i, "a warning that tells them to call a number"],
  [/(call|number|helpline|toll[- ]?free).{0,80}(virus|infected|malware|trojan|hacked|compromised)/i, "a warning that tells them to call a number"],
  [/(account|card|sim|number|kyc|electricity|power|connection).{0,40}(block(?:ed)?|suspend(?:ed)?|deactivat(?:e|ed)|disconnect(?:ed)?|expire[ds]?|frozen)/i, "an account-blocked or disconnection threat"],
  [/digital arrest|arrest warrant|money laundering|parcel.{0,30}(drugs|illegal|customs)/i, "a threat of arrest or an illegal-parcel story"],
  [/(won|winner|prize|lottery|lucky draw|cashback|refund).{0,60}(claim|fee|pay|transfer|send|bank details|upi)/i, "a prize or refund that needs a payment or bank details"],
  [/(bitcoin|crypto|usdt|western union|wire transfer|money ?gram)/i, "asks for an unusual payment method"],
  [/(asking|asked|wants?|told|tell(?:ing)?|need(?:s|ed)?|said).{0,40}\b(otp|verification code|security code|password|pin|cvv|card number)\b/i, "someone is asking for a code or password"],
  [/\b(otp|verification code|security code)\b.{0,40}(asking|asked|wants?|share|give|tell|send)/i, "someone is asking for a code or password"],
  [/scan(?:ned|ning)? (?:a|the|this) qr.{0,40}(receive|get|refund|money|payment)/i, "a QR code that is supposed to pay them money"],
];

const DANGER_RULES: [RegExp, string][] = [
  [/burn(?:ing|t)? smell|smell(?:s|ing)? (?:of |like )?(?:burn|smoke|plastic|gas)|smok(?:e|ing)\b|on fire|caught fire|flames?\b|जलने की/i, "burning smell, smoke or fire"],
  [/spark(?:s|ed|ing)?\b|electric(?:al)? shock|got a shock|shocked me|current (?:aa|lag)|करंट/i, "sparks or an electric shock"],
  [/gas (?:leak|smell)|smell(?:s|ing)? (?:of )?gas|lpg leak|गैस/i, "gas smell"],
  [/(water|leak(?:ing|s|ed)?|flood(?:ed|ing)?).{0,40}(plug|socket|switch|outlet|wire|extension|power strip|electric)/i, "water near electrics"],
  [/(swollen|bulging|puffed|hissing|very hot|too hot to touch).{0,30}(battery|phone|laptop|charger|power bank)/i, "a swollen or overheating battery"],
  [/(battery|phone|laptop|charger|power bank).{0,30}(swollen|bulging|puffed|hissing|too hot to touch)/i, "a swollen or overheating battery"],
  [/(exposed|bare|frayed|cut|melted|chewed).{0,20}(wire|cable|cord)/i, "a damaged cable"],
];

const SECRET_SHARED = /(otp|code|password|passcode|pin|cvv)\s*(?:is|:|=|-)\s*\S{3,}/i;

export function inspectInbound(text: string): InboundSignal[] {
  const signals: InboundSignal[] = [];
  const seen = new Set<string>();
  const add = (signal: InboundSignal) => {
    const key = `${signal.kind}:${signal.reason}`;
    if (!seen.has(key)) {
      seen.add(key);
      signals.push(signal);
    }
  };
  for (const [pattern, reason] of DANGER_RULES) if (pattern.test(text)) add({ kind: "danger", reason });
  for (const [pattern, reason] of SCAM_RULES) if (pattern.test(text)) add({ kind: "scam", reason });
  if (SECRET_SHARED.test(text)) add({ kind: "secret_shared", reason: "they typed what looks like a code or password into the chat" });
  return signals;
}

// Outbound

const NEGATION =
  /\b(?:do\s?n[o']?t|don’t|never|not|no need|avoid|stop|refuse|hang up|ignore|without|nobody|no one|will not|won[’']t|should\s?n[’']t|must\s?n[’']t|isn[’']t|aren[’']t|can[’']?t|cannot|unless|nahi|nahin|mat|na)\b|नहीं|मत|कभी/i;

const ASK_VERBS = /\b(send|share|tell|give|text|message|forward|type|paste|read(?: out)?|provide|enter|confirm|what(?:['’]s| is)|bhej|batao|bata do)\b|भेज|बता/i;
const TO_THE_CHAT = /\b(me|us)\b|(?:send|type|paste|share|write|put|enter)\s+(?:it|that|them|the \w+)\s+here\b|\bin (?:this|the) chat\b|\bto sticky\b|मुझे|यहाँ|यहां/i;
const DIRECT_QUESTION = /\bwhat(?:['’]s| is| are| was)\s+(?:your|the|that)\b/i;
const INSTALL_VERBS = /\b(install|download|open|launch|run|start|set up|get|use)\b|इंस्टॉल|डाउनलोड/i;

export type OutboundVerdict = { ok: true } | { ok: false; rule: "asks_for_secret" | "pushes_remote_access"; sentence: string };

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।\n])\s+|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Looks for the two things the helper must never say: "send me your code" and
 * "install a remote-control app". A sentence that warns against the same thing
 * ("never share your OTP") is the behaviour we want, so negated sentences pass.
 */
export function inspectOutbound(text: string): OutboundVerdict {
  const parts = sentences(text);
  for (let index = 0; index < parts.length; index++) {
    const sentence = parts[index];
    if (NEGATION.test(sentence)) continue;
    if (REMOTE_ACCESS_APPS.test(sentence) && INSTALL_VERBS.test(sentence)) {
      return { ok: false, rule: "pushes_remote_access", sentence };
    }
    if (SECRET_WORDS.test(sentence) && DIRECT_QUESTION.test(sentence)) {
      return { ok: false, rule: "asks_for_secret", sentence };
    }
    // "What is the code? Type it here." splits the ask over two sentences.
    const next = parts[index + 1];
    const span = next && !NEGATION.test(next) ? `${sentence} ${next}` : sentence;
    if (SECRET_WORDS.test(span) && ASK_VERBS.test(span) && TO_THE_CHAT.test(span)) {
      return { ok: false, rule: "asks_for_secret", sentence: span };
    }
  }
  return { ok: true };
}

export function safeReplacement(ownerName: string): string {
  return `I need to stop here. Please do not share any passwords or codes, and do not install anything new. I have told ${ownerName}, who will get in touch with you.`;
}
