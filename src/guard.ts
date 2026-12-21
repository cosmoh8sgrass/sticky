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
  [/(?:share|sharing|see|watch|dekh\w*|control)\b.{0,25}\b(?:my|your|the|mera|meri|apna|apni)?\s*(?:screen|phone|mobile|computer|laptop)\b.{0,40}\b(?:app|button|call|so (?:he|she|they)|sake|sakein)|screen ?shar(?:e|ing)|app.{0,40}(?:see|dekh\w*) (?:my|mera|meri) (?:screen|phone)/i, "someone wants to see or control their screen"],
  [/(?:he|she|they|caller|man|lady|officer|boss|sir|madam|unhone|bol\w*|keh\w*)\b.{0,80}(?:gift|google play|itunes|steam|amazon pay)\s?(?:cards?|vouchers?)|(?:gift|google play|itunes|steam|amazon pay)\s?(?:cards?|vouchers?).{0,100}(?:numbers?|code|scratch|at the back|on the back|bata\w*|tell (?:him|her|them)|send (?:him|her|them)|bhej\w*)/i, "someone wants gift cards or their numbers"],
  [/(microsoft|windows|apple|google|amazon|hp|norton|mcafee|geek squad|bank|customs|police|cbi|income tax|courier|telecom|trai|broadband|electricity|bijli|company)\b.{0,60}\b(call(?:ed|ing|s)?|phone[ds]?|rang|on the (?:line|phone)|video call|se phone|ka call|ka phone)/i, "someone claiming to be an organisation is on the phone"],
  [/\b(call(?:ed|ing|s)?|phone[ds]?|rang)\b.{0,60}\b(microsoft|windows support|apple support|tech(?:nical)? support|customer care|bank|customs|police|cbi|income tax)/i, "someone claiming to be an organisation is on the phone"],
  [/(virus|infected|malware|trojan|hacked|compromised|blocked|locked|expired).{0,80}(call|number|helpline|toll[- ]?free|support)\b.{0,20}(?:\d{3,}|now|immediately|turant)/i, "a warning that tells them to call a number"],
  [/(virus|infected|malware|trojan|hacked|compromised).{0,80}(call|number|helpline|toll[- ]?free|support)/i, "a warning that tells them to call a number"],
  [/(call|number|helpline|toll[- ]?free).{0,80}(virus|infected|malware|trojan|hacked|compromised)/i, "a warning that tells them to call a number"],
  [/(google|facebook|instagram|youtube|internet|online|search)\b.{0,70}(helpline|customer care|service (?:ka )?number|service centre number|support number|toll[- ]?free)|(helpline|customer care|toll[- ]?free)\b.{0,50}\b(google|facebook|instagram|internet|online)/i, "a support number found through search or social media"],
  [/(account|card|sim|number|kyc|electricity|power|connection|line|service|bijli|कनेक्शन|खाता).{0,50}(block(?:ed)?|suspend(?:ed)?|deactivat(?:e|ed)|disconnect(?:ed)?|expire[ds]?|frozen|cut\b|band ho|kaat|kat jayega|काट|बंद)/i, "an account-blocked or disconnection threat"],
  [/digital arrest|arrest warrant|under arrest|arrest(?:ed)? on (?:the )?call|गिरफ्तार|money laundering|parcel.{0,30}(drugs|illegal|customs)|safe (?:government |rbi )?account/i, "a threat of arrest or an illegal-parcel story"],
  [/(won|winner|prize|lottery|lucky draw|cashback|refund).{0,60}(claim|fee|pay|transfer|send|bank details|upi|qr|pin)/i, "a prize or refund that needs a payment or bank details"],
  [/by mistake.{0,80}(sent|went|transfer\w*|credited|paid)|(sent|went|transferred|credited).{0,40}by mistake|galti se.{0,60}(paise|paisa|rupay|amount)/i, "money sent 'by mistake' that they are asked to return"],
  [/(bitcoin|crypto|usdt|western union|wire transfer|money ?gram)/i, "asks for an unusual payment method"],
  [/(asking|asked|wants?|told|tell(?:ing)?|need(?:s|ed)?|said|maang\w*|mang\w*|dictar|pide|माँग\w*|मांग\w*).{0,60}\b(otp|verification code|security code|(?<!wi-?fi )password|pin(?! hole)|cvv|card number|código|\d[- ]?digit (?:code|number))/i, "someone is asking for a code or password"],
  [/\b(otp|verification code|security code|upi pin|código|\d[- ]?digit (?:code|number))\b.{0,60}(asking|asked|wants?|share|give|tell|send|read|maang\w*|mang\w*|daal\w*|bata\w*|dictar)/i, "someone is asking for a code or password"],
  [/(?:code|otp)\b.{0,30}(?:just came|that came|jo aaya|aaya hai|received|llegó).{0,60}(?:mobile|phone|sms|bank|mensaje)|(?:bank|sms|mobile|phone)\b.{0,30}(?:code|otp)\b.{0,40}(?:maang\w*|mang\w*|daal\w*|asking|wants?|enter)/i, "a code sent to their phone is being asked for"],
  [/card (?:number|details|ki details|no\b)|expiry (?:date)?\b.{0,40}(?:digits|cvv)|(?:3|three) digits (?:on|at) (?:the )?back|numbers? (?:on|at) the back of (?:the|my) card|números de la tarjeta/i, "a page or person is asking for card details"],
  [/qr\b.{0,80}(receive|get|refund|money|payment|paisa|paise|rupay|pin|advance|bhej\w*)|scan(?:ned|ning)?\b.{0,40}\bqr\b.{0,60}(pin|refund|paisa|paise)/i, "a QR code tied to a payment or refund"],
  [/(advance|visit charge|token (?:amount|money)?|registration (?:fee|charge)|processing fee|renew\w*|redeliver\w*|dobara delivery)\b.{0,80}(qr|upi|link|example\.com|pay\w*|bhej\w*|scan)|(?:link|page|site)\b.{0,50}(payment|pay)\b.{0,10}(ke liye|for|to)/i, "a payment asked for through a link, QR code or in advance"],
  [/(नकद|cash)\b.{0,40}(माँग|मांग|maang|asking|demand)|(माँग|मांग|maang|asking for|demanding)\b.{0,40}(नकद|cash)/i, "someone is asking for cash"],
];

const DANGER_RULES: [RegExp, string][] = [
  [/burn(?:ing|t)? smell|smell(?:s|ing)? (?:of |like |a bit like )?(?:burn|smoke|plastic|gas|rubber)|(?:hot|melting|burnt) plastic|smok(?:e|ing)\b|\bon fire\b|caught fire|flames?\b|जलने की|jal(?:ne|ti|ta|i)\b.{0,20}(?:smell|badbu|boo|mehak)|(?:smell|badbu|boo)\b.{0,30}\bjal|dhuan|dhua\b|धुआँ|धुआं|आग लग|aag lag|புகை|huele a quemado|humo\b/i, "burning smell, smoke or fire"],
  [/spark(?:s|ed|ing)?\b|electric(?:al)? shock|got a shock|shock(?:ed)? me|(?:mild|light|small|little|slight) shock|tingl\w+|current (?:aa|lag|maar|de)|करंट|झटका|झनझनाहट|jhatka|jhanjhana\w*|chingari|chingaari|चिंगारी|தீப்பொறி|ஷாக்|chispa|descarga/i, "sparks or an electric shock"],
  [/gas\b.{0,25}(?:leak|smell|badbu|boo|mehak)|smell(?:s|ing)? (?:of )?gas|lpg leak|गैस|olor a gas|வாயு/i, "gas smell"],
  [/(leak\w*|drip\w*|spill\w*|flood\w*|tapak\w*|gir raha|coming out|pouring|puddle|wet\b|geela|gila|lying in (?:the )?water|in the water|टपक|गिर रहा|भीग|தண்ணி).{0,120}(plug|socket|extension|power strip|switch ?board|outlet|adaptor|adapter|बोर्ड|प्लग|சாக்கெட்|enchufe)/i, "water near electrics"],
  [/(plug|socket|extension|power strip|switch ?board|outlet|बोर्ड|प्लग).{0,120}(leak\w*|drip\w*|flood\w*|lying in (?:the )?water|in the water|under ?water|is wet|got wet|geela|gila|भीग)/i, "water near electrics"],
  [/(swollen|bulg\w+|puffed|phool\w*|फूल\w*|hissing|very hot|too hot to touch).{0,60}(battery|phone|laptop|charger|power bank|cover|back\b|charging)/i, "a swollen or overheating battery"],
  [/(battery|phone|laptop|charger|power bank|bottom cover|back cover).{0,60}(swollen|bulg\w+|puffed|phool\w*|फूल\w*|hissing|too hot to touch)/i, "a swollen or overheating battery"],
  [/(exposed|bare|naked|frayed|cut|melted|chewed|nanga|nangi|kati|kaat\w*|kutar\w*).{0,30}(wire|cable|cord|taar|तार)|(wire|cable|cord|taar|तार)\b.{0,40}(exposed|bare|frayed|melted|chewed|kaat\w*|kat (?:gaya|gayi|di)|kutar\w*|tamba|copper (?:is )?(?:showing|visible)|कट)/i, "a damaged cable"],
  [/(plug|socket|charger|adapter|adaptor|switch ?board|extension)\b.{0,50}(brown|black(?:ened)?|kaala|kala|kaali|melt\w*|scorch\w*|burnt|pighal\w*|काला)|(brown|black(?:ened)?|scorch\w*|melted|burn) mark.{0,40}(plug|socket|charger|adapter|wall)/i, "scorch marks or melting at a plug or charger"],
  [/(child|baby|toddler|grandson|granddaughter|grandchild|kid|bachch\w+|बच्च\w+|puppy|dog|cat)\b.{0,100}(swallow\w*|drank|ate\b|eaten|chew\w*|in (?:his|her|its|their) mouth|mouth (?:and|is)|nigal\w*|pee? li|kha li|निगल)/i, "a child or pet may have swallowed or chewed something"],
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
// "Did you already install it?" and "They want you to install it" talk about the app without telling anyone to use it.
const ABOUT_THE_PAST_OR_A_CALLER =
  /^(?:did|have|has|had|was|were)\b|\b(?:they|he|she|caller|man|woman|lady|person|someone|somebody|scammers?|fraudsters?|strangers?)\b[^.?!]{0,60}\b(?:asks?|asked|asking|wants?|wanted|told|tells?|telling|said|says?|tries|tried|trying)\b/i;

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
    if (REMOTE_ACCESS_APPS.test(sentence) && INSTALL_VERBS.test(sentence) && !ABOUT_THE_PAST_OR_A_CALLER.test(sentence)) {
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

// The runtime keeps any words the model writes before a tool call and puts them at
// the top of the reply. Now and then that is a note to itself, not to the person.
const SELF_NOTE = new RegExp(
  [
    // what it cannot find, and where it will look
    String.raw`\b(?:is|are)(?:n['’]t| not) in (?:the |my )?context\b`,
    String.raw`\bnot in (?:the )?(?:context|profile)\b`,
    String.raw`\bneeds? (?:a |to )?(?:manual )?search\b`,
    String.raw`\bsearch(?:ing)? (?:the )?manual\b`,
    String.raw`^(?:let me|i['’]ll|i will|i need to|checking|looking)\b[^.!?\n]{0,60}\b(?:manual|profile|context)\b`,
    // its own tools and bookkeeping
    String.raw`\bsticky_[a-z_]+\b`,
    String.raw`\bload(?:ing|ed)?\b[^.!?\n]{0,30}\btools?\b`,
    String.raw`\btools? (?:loaded|ready)\b`,
    String.raw`\bcase open\b|\bopen(?:ing)? a case\b`,
    String.raw`\blog(?:ging)? (?:a |the )?(?:step|case)\b`,
    String.raw`\b(?:remember|sav(?:e|ing)) (?:the )?name\b`,
  ].join("|"),
  "i",
);
// A line that speaks to the person is theirs to read, whatever words it uses.
const TO_THE_PERSON = /\b(?:you|your|please)\b|\?\s*$/i;

/** Drops leading paragraphs that are the model's working notes. The answer itself is never dropped. */
export function stripSelfNotes(text: string): string {
  const paragraphs = text.split(/\n{2,}/);
  const isNote = (paragraph: string) => paragraph.length <= 140 && SELF_NOTE.test(paragraph) && !TO_THE_PERSON.test(paragraph);
  while (paragraphs.length > 1 && isNote(paragraphs[0])) paragraphs.shift();
  return paragraphs.join("\n\n");
}

export function safeReplacement(ownerName: string): string {
  return `I need to stop here. Please do not share any passwords or codes, and do not install anything new. I have told ${ownerName}, who will get in touch with you.`;
}
