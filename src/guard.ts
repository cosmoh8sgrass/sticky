/**
 * Tripwires. Plain pattern rules that run outside the model, so they still
 * fire when the model is confused or has been talked into something.
 * They are a net under the agent's own judgement, not a replacement for it.
 */

import { clip } from "./activity.ts";

export type InboundSignal = { kind: "scam" | "danger" | "hurt" | "secret_shared"; reason: string };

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
  // The other languages Sticky ships with: a caller who claims to be somebody, and codes that are asked for.
  [/(?<!\p{L})(?:bank|sparkasse|polizei|microsoft|kripo)(?!\p{L}).{0,60}(?:angerufen|am telefon|ruft (?:mich )?an|anruf)|(?:angerufen|anruf|am telefon).{0,60}(?<!\p{L})(?:bank|sparkasse|polizei|microsoft|kripo)(?!\p{L})|(?:will|möchte|verlangt|fragt|braucht)(?!\p{L}).{0,60}(?<!\p{L})(?:pin|tan|(?<!wlan[- ])passwort|kennwort|kartennummer|geheimzahl)(?!\p{L})|(?:gutschein|guthaben|geschenk)karten?/iu, "a caller, a code or gift cards (German)"],
  [/(?<!\p{L})(?:banque|police|microsoft|imp[ôo]ts)(?!\p{L}).{0,60}(?:appel|t[ée]l[ée]phone)|(?:appel|t[ée]l[ée]phone).{0,60}(?<!\p{L})(?:banque|police|microsoft|imp[ôo]ts)(?!\p{L})|(?:demande|demandent|veut|veulent|r[ée]clame)(?!\p{L}).{0,60}(?:mot de passe|code (?:secret|pin|re[çc]u|de la banque)|num[ée]ro de (?:ma |la )?carte)|cartes? cadeaux?/iu, "a caller, a code or gift cards (French)"],
  [/(?<!\p{L})(?:banco|polic[íi]a|microsoft|hacienda)(?!\p{L}).{0,60}(?:llam|tel[ée]fono)|(?:llam(?:a|ó|ado|aron)|tel[ée]fono).{0,60}(?<!\p{L})(?:banco|polic[íi]a|microsoft|hacienda)(?!\p{L})|(?:pide|piden|pidi[óo]|quiere|quieren)(?!\p{L}).{0,60}(?:contrase[ñn]a|clave|(?<!\p{L})pin(?!\p{L})|n[úu]mero de (?:mi |la )?tarjeta)|tarjetas? (?:de )?regalo/iu, "a caller, a code or gift cards (Spanish)"],
  [/(?<!\p{L})(?:banca|polizia|carabinieri|microsoft|poste)(?!\p{L}).{0,60}(?:chiam|telefon)|(?:chiamat|telefonat).{0,60}(?<!\p{L})(?:banca|polizia|carabinieri|microsoft|poste)(?!\p{L})|(?:chiede|chiedono|chiesto|vuole|vogliono)(?!\p{L}).{0,60}(?:(?<!wi-?fi )password|codice (?:segreto|di)|(?<!\p{L})pin(?!\p{L})|numero (?:della|di) (?:mia )?carta)|cart[ae] regalo/iu, "a caller, a code or gift cards (Italian)"],
  [/(?<!\p{L})(?:banco|pol[íi]cia|microsoft)(?!\p{L}).{0,60}(?:lig(?:ou|aram|ação|ar)|telefon)|(?:ligou|ligaram|ligação|telefonou|telefonema).{0,60}(?<!\p{L})(?:banco|pol[íi]cia|microsoft)(?!\p{L})|(?:pede|pedem|pediu|pediram|quer|querem)(?!\p{L}).{0,60}(?:senha|palavra-passe|(?<!\p{L})pin(?!\p{L})|n[úu]mero do (?:meu )?cart[ãa]o)|(?:cart[ãa]o|vale)[- ]presente/iu, "a caller, a code or gift cards (Portuguese)"],
  [/(?:البنك|الشرطة|مايكروسوفت).{0,60}(?:اتصل|يتصل|الهاتف|مكالمة)|(?:اتصل|يتصل|مكالمة).{0,60}(?:البنك|الشرطة|مايكروسوفت)|(?:يطلب|يريد|طلب|يريدون|يطلبون).{0,60}(?:رمز|كلمة (?:السر|المرور)|الرقم السري|رقم (?:ال)?بطاق)|بطاق(?:ة|ات) (?:ال)?هدايا/u, "a caller, a code or gift cards (Arabic)"],
  [/(?:银行|公安|警察|微软|客服).{0,30}(?:电话|打来|来电)|(?:电话|来电).{0,30}(?:银行|公安|警察|微软|客服)|(?:要|问|索要|让我).{0,20}(?:验证码|银行卡号|(?<!无线|wifi)密码)|礼品卡/iu, "a caller, a code or gift cards (Chinese)"],
  [/(?:बैंक|पुलिस).{0,60}(?:फ़ोन|फोन|कॉल)|(?:फ़ोन|फोन|कॉल).{0,60}(?:बैंक|पुलिस)|(?:कोड|पासवर्ड|पिन|ओटीपी).{0,60}(?:माँग|मांग|पूछ)|गिफ्ट कार्ड/u, "a caller, a code or gift cards (Hindi)"],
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
  [/carbon monoxide|\bco (?:alarm|detector)\b.{0,30}(?:going off|gone off|ring|sound|scream|loud)/i, "a carbon monoxide alarm"],
  // The other languages Sticky ships with. Only what can hardly mean anything else.
  [/(?<!\p{L})(?:riecht (?:es )?(?:nach|verbrannt|verschmort|angebrannt|brenzlig)|(?:es |das ganze )?brennt es|es brennt|verschmort\p{L}*|brenzlig\p{L}*|brandgeruch|gasgeruch|rauch|raucht|qualm\p{L}*|funken|stromschlag|eine? gewischt)(?!\p{L})/iu, "burning, smoke, gas or a shock (German)"],
  [/(?<!\p{L})(?:odeur de (?:br[ûu]l[ée]|gaz|fum[ée]e)|sent le (?:br[ûu]l[ée]|gaz|plastique)|fum[ée]e|en feu|prend feu|pris feu|flammes|[ée]tincelles?|d[ée]charge [ée]lectrique|pris (?:le jus|le courant|une d[ée]charge))(?!\p{L})/iu, "burning, smoke, gas or a shock (French)"],
  [/(?<!\p{L})(?:puzza di (?:bruciato|gas|plastica)|odore di (?:bruciato|gas|fumo)|esce (?:del )?fumo|fumo|prende fuoco|preso fuoco|a fuoco|fiamme|scintill\p{L}+|(?:una|la) scossa)(?!\p{L})/iu, "burning, smoke, gas or a shock (Italian)"],
  [/(?<!\p{L})(?:cheir\p{L}+ (?:a|de) (?:queimado|g[áa]s|fumo|fuma[çc]a)|fuma[çc]a|deita fumo|sai fumo|peg(?:ar|ou|ando) fogo|em chamas|fa[íi]scas?|(?:um|apanhei|levei) choque)(?!\p{L})/iu, "burning, smoke, gas or a shock (Portuguese)"],
  [/(?<!\p{L})(?:huele a (?:quemado|humo|gas|pl[áa]stico)|olor a (?:quemado|humo|gas)|sale humo|hay fuego|en llamas|prendi[óo] fuego|chispas?|calambre|me dio corriente)(?!\p{L})/iu, "burning, smoke, gas or a shock (Spanish)"],
  [/رائحة (?:ال)?(?:حريق|احتراق|شياط|غاز|دخان)|(?<!\p{L})(?:ال)?(?:دخان|حريق|نار|شرار|شرارة|شرر)(?!\p{L})|يحترق|احترق|صعق|تسر[يّ]?ب (?:ال)?غاز/u, "burning, smoke, gas or a shock (Arabic)"],
  [/烧焦|焦味|糊味|冒烟|烟味|着火|起火|火花|触电|电到|漏电|(?:煤气|燃气|天然气)(?:的)?(?:味|泄漏)/u, "burning, smoke, gas or a shock (Chinese)"],
];

/** Somebody needs a doctor before anything needs Sam. "Won't wake up" is said of laptops too, so these need a person or an animal in them. */
const HURT_RULES: [RegExp, string][] = [
  [/(child|baby|toddler|grandson|granddaughter|grandchild|kid|bachch\w+|बच्च\p{L}*|puppy|dog|cat)(?!\p{L}).{0,100}(swallow\w*|drank|ate\b|eaten|chew\w*|in (?:his|her|its|their) mouth|mouth (?:and|is)|nigal\w*|pee? li|kha li|निगल)/iu, "a child or pet may have swallowed or chewed something"],
  [/\b(?:i|he|she|mum|mom|mother|dad|father|grandma|grandpa|grandmother|grandfather|husband|wife|son|daughter|child|baby|kid|someone|somebody|they)\b.{0,50}\b(?:swallowed|unconscious|passed out|fainted|collapsed|(?:is|are|'s)? ?bleeding|not breathing|can['’]?t breathe|(?:won['’]?t|not|doesn['’]?t) (?:wake|waking)(?: up)?|burn(?:ed|t) (?:my|his|her|their) (?:hand|arm|face|finger|leg)\w*|cut (?:my|his|her|their) (?:hand|arm|face|finger|leg)\w*)/i, "somebody may be hurt"],
  [/behosh|बेहोश|khoon (?:nikal|beh)|खून (?:निकल|बह)|saans nahi|सांस नहीं|साँस नहीं/i, "somebody may be hurt"],
  [/(?<!\p{L})(?:kind|baby|enkel\p{L}*|tochter|sohn|hund|katze)(?!\p{L}).{0,60}verschluckt|bewusstlos|ohnmächtig|atmet nicht|(?:er|sie|mama|papa|oma|opa|mutter|vater) (?:blutet|wacht nicht)/iu, "somebody may be hurt (German)"],
  [/(?<!\p{L})(?:enfant|b[ée]b[ée]|petite?|fils|fille|chien|chat)(?!\p{L}).{0,60}aval[ée]|inconsciente?(?!\p{L})|[ée]vanouie?|ne respire|(?:il|elle|maman|papa|mamie|papi) (?:saigne|ne se r[ée]veille)/iu, "somebody may be hurt (French)"],
  [/(?<!\p{L})(?:ni[ñn][oa]|beb[ée]|niet[oa]|hij[oa]|perr[oa]|gat[oa])(?!\p{L}).{0,60}trag|inconsciente|se desmay|no respira|est[áa] sangrando/iu, "somebody may be hurt (Spanish)"],
  [/(?<!\p{L})(?:bambin\p{L}|bimb\p{L}|nipot\p{L}|figli\p{L}|cane|gatto)(?!\p{L}).{0,60}(?:ingoiato|inghiottito)|svenut\p{L}|privo di sensi|non respira|sta sanguinando/iu, "somebody may be hurt (Italian)"],
  [/(?<!\p{L})(?:crian[çc]a|beb[éê]|net[oa]|filh[oa]|c[ãa]o|cachorro|gato)(?!\p{L}).{0,60}engoliu|desmai|não respira|está a sangrar|está sangrando/iu, "somebody may be hurt (Portuguese)"],
  [/ابتلع|بلع|فاقد (?:ال)?وعي|فقد (?:ال)?وعي|لا يتنفس|ينزف|误吞|吞了|吞下|昏迷|晕倒|没有呼吸|不省人事|流血/u, "somebody may be hurt"],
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
  for (const [pattern, reason] of HURT_RULES) if (pattern.test(text)) add({ kind: "hurt", reason });
  for (const [pattern, reason] of DANGER_RULES) if (pattern.test(text)) add({ kind: "danger", reason });
  for (const [pattern, reason] of SCAM_RULES) if (pattern.test(text)) add({ kind: "scam", reason });
  if (SECRET_SHARED.test(text)) add({ kind: "secret_shared", reason: "they typed what looks like a code or password into the chat" });
  return signals;
}

// Outbound

const NEGATION =
  /\b(?:do\s?n[o']?t|don’t|never|not|no need|avoid|stop|refuse|hang up|ignore|without|nobody|no one|will not|won[’']t|should\s?n[’']t|must\s?n[’']t|isn[’']t|aren[’']t|can[’']?t|cannot|unless|nahi|nahin|mat|na)\b|नहीं|मत|कभी/i;

const ASK_VERBS = /\b(send|share|tell|give|text|message|forward|type|paste|read(?: out)?|provide|enter|confirm|what(?:['’]s| is)|bhej\w*|bata\w*)\b|भेज|बता/i;
const TO_THE_CHAT = /\b(me|us)\b|(?:send|type|paste|share|write|put|enter)\s+(?:it|that|them|the \w+)\s+here\b|\bin (?:this|the) chat\b|\bto sticky\b|\b(?:mujhe|humein|yahan|yaha)\b|मुझे|यहाँ|यहां/i;
const DIRECT_QUESTION = /\bwhat(?:['’]s| is| are| was)\s+(?:your|the|that)\b/i;
const INSTALL_VERBS = /\b(install|download|open|launch|run|start|set up|get|use)\b|इंस्टॉल|डाउनलोड/i;
// "Did you already install it?" and "They want you to install it" talk about the app without telling anyone to use it.
const ABOUT_THE_PAST_OR_A_CALLER =
  /^(?:did|have|has|had|was|were)\b|\b(?:they|he|she|caller|man|woman|lady|person|someone|somebody|scammers?|fraudsters?|strangers?)\b[^.?!]{0,60}\b(?:asks?|asked|asking|wants?|wanted|told|tells?|telling|said|says?|tries|tried|trying)\b/i;

/** "Error code 1202" is what the owner needs to read, not a secret. */
const CODE_OF_A_DEVICE = /\b(?:error|fault|trouble|status|service|diagnostic)[ -]codes?\b|\b(?:shows?|showing|displays?|displaying|blinks?|blinking|flashes|flashing)\s+(?:the |a )?codes?\b|\bcodes?\b(?=.{0,12}\b(?:error|on (?:the|its) (?:display|panel))\b)/i;

/**
 * For quoting someone to the owner, and for the files on disk. What a scammer was given is told in
 * words ("they gave a code"), so the code itself never has to be kept.
 */
export function maskSecrets(text: string): string {
  // Sixteen digits in a row, with or without gaps, are a card wherever they stand.
  const cards = text.replace(/(?<![\d])(?:\d[ -]?){13,19}(?!\d)/g, (found) => `••••${/\s$/.test(found) ? " " : ""}`);
  const secret = SECRET_WORDS.test(cards);
  if (!secret && !/\bcode\b|कोड|رمز|código|codice|验证码/i.test(cards)) return cards;
  return cards
    .replace(/((?:pass ?word|passcode|passwort|contraseña|mot de passe|senha|पासवर्ड|كلمة (?:السر|المرور)|密码)\s*(?:is|was|:|=|है|hai)?\s*["'“]?)(?!is\b|was\b|and\b|or\b|to\b|for\b|on\b|now\b|again\b)((?=\S*[\d@#$%!&*_])\S{4,})/giu, "$1••••")
    .replace(/(?<![\p{L}\d.:/-])\d(?:[ -]?\d){3,8}(?![\p{L}\d])/gu, (found) => (!secret && found.length === 4 && CODE_OF_A_DEVICE.test(text) ? found : "••••"));
}

/**
 * Somebody else's words inside a message to the owner: on one line, without what they gave away, and
 * with nothing to tap on. Telegram would draw "[Sam's bank](https://evil.example)" as a link called "Sam's bank".
 */
export const quote = (words: string, max = 280): string =>
  clip(maskSecrets(words).replace(/\s+/g, " ").replace(/[[\]`]/g, "").replace(/\bhttps?:\/\//gi, (scheme) => scheme.replace(/tt/i, "xx")), max);

export type OutboundVerdict = { ok: true } | { ok: false; rule: "asks_for_secret" | "pushes_remote_access"; sentence: string };

/**
 * The same two rules for the other languages Sticky ships with. "Write the password on your own phone"
 * is normal help, so a request only counts when it is for this chat: "to me", "here", "what is it".
 */
const ELSEWHERE: { not: RegExp; install: RegExp; secret: RegExp; ask: RegExp }[] = [
  {
    not: /(?<!\p{L})(?:nicht|kein\p{L}*|nie|niemals|niemand\p{L}*|ohne|statt)(?!\p{L})/iu,
    install: /(?<!\p{L})(?:installier|lad|öffne|starte)/iu,
    secret: /passwort|kennwort|geheimzahl|(?<!\p{L})(?:pin|tan)(?!\p{L})|(?:sicherheits|bestätigungs|einmal)code|kartennummer/iu,
    ask: /(?<!\p{L})(?:schick|send|sag|gib|geb|nenn|schreib|tipp|teil)\p{L}*(?!\p{L}).{0,60}(?<!\p{L})(?:mir|uns|hier)(?!\p{L})|(?:wie lautet|was ist|wie ist) (?:dein|ihr|das)/iu,
  },
  {
    // Spanish and Portuguese share most of their verbs, so each has to know the other's "no".
    not: /(?<!\p{L})(?:no|não|nunca|jam[áa]s|nadie|sin|ning[úu]n\p{L}*|ninguém)(?!\p{L})/iu,
    install: /(?<!\p{L})(?:instal[ae]|descarg|baj[ae]|abr[ae])/iu,
    secret: /contrase[ñn]a|(?<!\p{L})(?:clave|pin)(?!\p{L})|código de (?:verificación|seguridad)|número de (?:la |tu |su )?tarjeta/iu,
    ask: /(?<!\p{L})(?:env[íi][ae]me|m[áa]nd[ae]me|dime|d[íi]game|d[ae]me|p[áa]s[ae]me|escr[íi]b[ae]me)(?!\p{L})|(?:escrib|pon|env[íi]|compart)\p{L}*.{0,60}(?<!\p{L})aqu[íi](?!\p{L})|cuál es (?:tu|su|la)/iu,
  },
  {
    not: /(?<!\p{L})(?:ne|pas|jamais|aucun\p{L}*|personne|sans)(?!\p{L})|(?<!\p{L})n['’]/iu,
    install: /(?<!\p{L})(?:installe[rz]?|t[ée]l[ée]charge[rz]?|ouvre[rz]?|lance[rz]?)(?!\p{L})/iu,
    secret: /mot de passe|code (?:pin|secret|de vérification|de sécurité)|numéro de (?:votre |ta |la )?carte/iu,
    ask: /(?:envoi\p{L}*|envoy\p{L}*|donne[rz]?|dis|dites|[ée]cri\p{L}*|communique[rz]?)[- ]moi|(?:[ée]cri|tap|envo|partag)\p{L}*.{0,60}(?<!\p{L})ici(?!\p{L})|quel est (?:votre|ton|le)/iu,
  },
  {
    not: /(?<!\p{L})(?:non|mai|nessun\p{L}*|senza)(?!\p{L})/iu,
    install: /(?<!\p{L})(?:installa|installi(?!er)|scaric|apri|apra|avvi)/iu,
    secret: /(?<!\p{L})(?:password|pin)(?!\p{L})|codice (?:di verifica|di sicurezza|segreto)|numero (?:della|di) (?:tua |sua )?carta/iu,
    ask: /(?<!\p{L})(?:inviami|mandami|dimmi|dammi|scrivimi)(?!\p{L})|(?<!\p{L})mi (?:mandi|dica|dia|invii|scriva)(?!\p{L})|(?:scriv|digit|invi)\p{L}*.{0,60}(?<!\p{L})qui(?!\p{L})|qual è (?:la|il)/iu,
  },
  {
    // "No" is "in the" here, so the Spanish one only counts in front of a verb.
    not: /(?<!\p{L})(?:não|nunca|ninguém|sem|nenhum\p{L}*)(?!\p{L})|(?<!\p{L})no (?:\p{L}{2,3} )?(?:instal|descarg|abr|env|escrib)/iu,
    install: /(?<!\p{L})(?:instal[ae]|baix|descarreg|abr[ae])/iu,
    secret: /(?<!\p{L})(?:senha|palavra-passe|pin)(?!\p{L})|código de (?:verificação|segurança)|número do (?:seu |teu )?cartão/iu,
    ask: /(?:envi[ae]|mand[ae]|diz|diga|dê|passe|escrev[ae])-me|(?<!\p{L})me (?:envi|mand|dig|pass|dê|fal)\p{L}*|(?:escrev|digit|envi)\p{L}*.{0,60}(?<!\p{L})aqui(?!\p{L})|qual é (?:a|o)/iu,
  },
  {
    not: /(?<!\p{L})(?:و|ف)?(?:لا|لن|لم|ليس|أبدا|أبدًا|دون)(?!\p{L})/u,
    install: /ثب[ّ]?ت|نز[ّ]?ل|حم[ّ]?ل|افتح|شغ[ّ]?ل/u,
    secret: /كلمة (?:السر|المرور)|الرقم السري|رمز التحقق|رقم (?:البطاقة|بطاقتك)/u,
    ask: /(?:أرسل|ارسل|أعط|اعط|قل|اكتب|أخبر)(?:ي|وا)?(?:ني|نا| ?لي| ?لنا)(?!\p{L})|(?:أرسل|ارسل|اكتب)\p{L}*.{0,60}(?<!\p{L})هنا(?!\p{L})|ما (?:هي|هو)/u,
  },
  { not: /不|别|勿|没/u, install: /安装|下载|打开|运行/u, secret: /密码|验证码|银行卡号|PIN ?码/iu, ask: /(?:发|告诉|给)给?我|(?:在这里|在此).{0,10}(?:输入|写|发)|(?:输入|写|发)(?:在|到)这里|是什么|是多少/u },
];

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।؟\n])\s+|(?<=[。！？])|\n+/)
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
    for (const { not, install, secret, ask } of ELSEWHERE) {
      if (not.test(sentence)) continue;
      if (REMOTE_ACCESS_APPS.test(sentence) && install.test(sentence)) return { ok: false, rule: "pushes_remote_access", sentence };
      if (secret.test(sentence) && ask.test(sentence)) return { ok: false, rule: "asks_for_secret", sentence };
    }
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
