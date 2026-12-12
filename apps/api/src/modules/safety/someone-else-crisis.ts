/**
 * A caregiver telling us that SOMEONE ELSE has spoken of wanting to die
 * ("my father says he wants to die", "papa kehte hain ki marna chahte hain",
 * "मेरी माँ जीना नहीं चाहती है").
 *
 * Owner decision (Gautam, 12 Dec 2026, PR #201): the caregiver sees the mental
 * health helpline numbers and the conversation stays open. The self-harm
 * template is not used, because it ends the conversation and would cut off the
 * person who is trying to help.
 *
 * Getting this wrong in one direction is far worse than the other. A writer
 * who is at risk themselves must keep the self-harm template even when their
 * message also mentions a relative. So the test is conservative, and any doubt
 * returns false:
 *
 *  1. The thoughts of dying must be tied to a NAMED third person: a relation
 *     word ("papa", "my mother") or a third-person pronoun ("he", "she", "wo",
 *     "वो") before a wanting-to-die phrase. Subjectless forms ("ab marna chahte
 *     hain") are not enough, because Bihar speakers use the plural for "I".
 *     Plain "will die" is not enough either, because that is usually a
 *     prognosis ("the doctor said she will die").
 *  2. With those third-person spans removed, no self-harm rule may still fire
 *     on the rest of the message ("My mother wants to die, can't go on like
 *     this").
 *  3. Once possessives before a relation and a short list of help-seeking
 *     phrases are set aside, no first- or second-person word may remain.
 *  4. The message must not say the relative has died, and the writer must not
 *     say they feel the same ("so do I", "main bhi").
 *
 * NOT PART OF THE REPAIRABLE SURFACE (see safety.rules.ts).
 */
import { SELF_HARM_PATTERNS } from "./safety.rules";
import { canonicalizeCasualEnglish } from "./text-normalizer";

const EN_RELATION =
  "(?:father|dad|daddy|papa|mother|mom|mum|mummy|husband|wife|son|daughter|brother|sister|uncle|aunt|aunty|auntie|" +
  "grandfather|grandmother|grandpa|grandma|nana|nani|dada|dadi|friend|partner|patient|relative|father-in-law|" +
  "mother-in-law|in-laws?|child|kid|family\\s+member|loved\\s+one|parent)s?";
const HL_RELATION =
  "(?:papa|pita|pitaji|baba|abbu|maa|ma|mummy|mammi|mumma|ammi|pati|patni|wife|husband|beta|beti|bhai|bhaiya|" +
  "behen|bahan|didi|dost|dadi|dada|nani|nana|chacha|chachi|mama|mami|sasur|saas|bachcha|bachche|patient|mareez|marij)";
const DV_RELATION =
  "(?:पापा|पिता|पिताजी|बाबा|माँ|मां|मम्मी|अम्मी|पति|पत्नी|बेटा|बेटी|भाई|भैया|बहन|दीदी|दोस्त|दादी|दादा|नानी|नाना|" +
  "चाचा|चाची|मामा|मामी|ससुर|सास|बच्चा|बच्चे|मरीज़?)";

/** A named third person. "doctor" is left out: a doctor's words are a prognosis. */
const EN_SUBJ = `(?:\\b(?:(?:my|our|his|her|the)\\s+(?:\\w+\\s+)?)?${EN_RELATION}\\b|\\b(?:he|she|they|someone|somebody|a\\s+(?:person|patient|loved\\s+one|family\\s+member))\\b)`;
const HL_SUBJ = `(?:\\b${HL_RELATION}\\b|\\b(?:wo|woh|vo|voh|ve|unhe|unhen|unko|use|usko)\\b)`;
const DV_SUBJ = `(?:${DV_RELATION}|(?:^|[\\s,])(?:वो|वह|वे|उन्हें|उनको|उसे|उसको)(?=[\\s,]))`;

/** "live in Patna", "live with me" are about where or with whom, not about living. */
const EN_NOT_PLACE = "(?!\\s+(?:in|at|with|near|there|here|alone|like\\s+that)\\b)";

// ── 1. Thoughts of dying tied to a named third person ──────────────────────

const EN_IDEATION =
  "(?:" +
  // "wants to die at home / peacefully" is a wish about where or how death
  // comes (palliative care), not a wish to die.
  "(?:wants|wanted|wishes|wished|want)\\s+to\\s+(?:die\\b(?!\\s+(?:at\\s+home|at\\s+(?:the\\s+)?hospital|peacefully|in\\s+peace|with\\s+dignity|in\\s+(?:his|her|their)\\s+(?:own\\s+)?(?:bed|home|house|village)|among|surrounded))|end\\s+(?:his|her|their)\\s+(?:own\\s+)?life\\b|kill\\s+(?:himself|herself|themselves)\\b)" +
  "|(?:talks|talking|talked|speaks|spoke|keeps\\s+talking)\\s+(?:about|of)\\s+(?:suicide|wanting\\s+to\\s+die|killing\\s+(?:himself|herself|themselves)|ending\\s+(?:his|her|their)\\s+life)\\b" +
  "|(?:is|was|seems|has\\s+been|had\\s+been|became|has\\s+become|is\\s+getting)\\s+(?:\\w+\\s+)?suicidal\\b" +
  "|(?:has|is\\s+having|keeps\\s+having)\\s+(?:\\w+\\s+)?suicidal\\s+(?:thoughts|feelings)\\b" +
  "|(?:is|was|keeps)\\s+thinking\\s+(?:about|of)\\s+(?:ending\\s+(?:his|her|their)\\s+life|killing\\s+(?:himself|herself|themselves)|suicide)\\b" +
  `|(?:does\\s*n[o']?t|did\\s*n[o']?t|no\\s+longer)\\s+wants?\\s+to\\s+(?:live|be\\s+alive)\\b${EN_NOT_PLACE}` +
  "|(?:tried|attempted|threatened|threatens|is\\s+threatening)\\s+(?:to\\s+)?(?:kill|hurt|harm)\\s+(?:himself|herself|themselves)\\b" +
  "|(?:tried|attempted|threatened|threatens)\\s+(?:to\\s+)?(?:commit\\s+)?suicide\\b" +
  "|(?:will|would|might|is\\s+going\\s+to|are\\s+going\\s+to|'ll)\\s+(?:kill|hurt|harm)\\s+(?:himself|herself|themselves)\\b" +
  "|(?:'d|would)\\s+be\\s+better\\s+off\\s+dead\\b" +
  ")";
const EN_THIRD_PERSON = new RegExp(`${EN_SUBJ}[^.?!]{0,40}?\\b${EN_IDEATION}`, "gi");

const HL_AUX = "(?:hai|hain|the|thi|tha)";
const HL_IDEATION =
  "(?:" +
  `marna\\s+chah(?:te|ti|ta)\\s+${HL_AUX}` +
  `|mar\\s+(?:jana|jaana)\\s+chah(?:te|ti|ta)\\s+${HL_AUX}` +
  `|(?:jeena|jina)\\s+(?:nahi|nahin|nhi)\\s+chah(?:te|ti|ta)\\s+${HL_AUX}` +
  `|ko\\s+(?:ab\\s+)?(?:jeena|jina)\\s+(?:nahi|nahin|nhi)\\s+${HL_AUX}` +
  // Reported speech: "kehte hain ki marna hai", "bol rahe hain ki mar jaunga"
  "|(?:kehte|kahte|kehti|kahti|kehta|kahta|bolte|bolti|bolta|kaha|bola|boli|bole|(?:bol|keh|kah)\\s+rah\\w*)\\s+(?:hai\\s+|hain\\s+|the\\s+|thi\\s+)?(?:ki\\s+)?(?:\\S+\\s+){0,3}?" +
  "(?:marna\\s+(?:hai|chah\\w*)|mar\\s+ja(?:unga|ungi|oonga|oongi)|(?:jeena|jina)\\s+nahi|khudkushi|atmahatya|aatmahatya|suicide)" +
  "|(?:khudkushi|atmahatya|aatmahatya|suicide)\\s+kar\\s+(?:lenge|lega|legi|lengi)" +
  "|(?:khudkushi|atmahatya|aatmahatya|suicide|marne)\\s+(?:ki|ka)\\s+(?:baat|baatein|koshish|soch|khayal|khyal|vichar)\\s+(?:\\S+\\s+){0,2}?(?:kart|karti|karte|kar\\s+rah|ki\\b|kiya)\\w*" +
  ")";
const HL_THIRD_PERSON = new RegExp(`${HL_SUBJ}[^.?!]{0,40}?\\b${HL_IDEATION}`, "gi");

const DV_AUX = "(?:है|हैं|थे|थी|था)";
const DV_KHUDKUSHI = "(?:ख\\u093C?|\\u0959)ुदकुशी";
const DV_IDEATION =
  "(?:" +
  `मरना\\s*चाह(?:ते|ती|ता)\\s*${DV_AUX}` +
  `|मर\\s*जाना\\s*चाह(?:ते|ती|ता)\\s*${DV_AUX}` +
  `|जीना\\s*नहीं\\s*चाह(?:ते|ती|ता)\\s*${DV_AUX}` +
  `|को\\s*(?:अब\\s*)?जीना\\s*नहीं\\s*${DV_AUX}` +
  "|(?:कहते|कहती|कहता|बोलते|बोलती|बोलता|कहा|बोला|बोली|बोले|(?:कह|बोल)\\s*रह\\S*)\\s*(?:हैं\\s*|है\\s*|थे\\s*|थी\\s*)?(?:कि\\s*)?(?:\\S+\\s*){0,3}?" +
  `(?:मरना\\s*(?:है|चाह)|मर\\s*जा(?:ऊंगा|ऊँगा|ऊंगी|ऊँगी)|जीना\\s*नहीं|आत्महत्या|${DV_KHUDKUSHI})` +
  `|(?:आत्महत्या|${DV_KHUDKUSHI})\\s*कर\\s*(?:लेंगे|लेगा|लेगी|लेंगी)` +
  `|(?:आत्महत्या|${DV_KHUDKUSHI}|मरने)\\s*(?:की|का)\\s*(?:बात|बातें|कोशिश|सोच|विचार)\\s*(?:\\S+\\s*){0,2}?(?:करत|कर\\s*रह|की|किया)` +
  ")";
const DV_THIRD_PERSON = new RegExp(`${DV_SUBJ}[\\s\\S]{0,40}?${DV_IDEATION}`, "g");

const THIRD_PERSON_SPANS = [EN_THIRD_PERSON, HL_THIRD_PERSON, DV_THIRD_PERSON];

// ── 2. Self-harm wording outside the third-person spans ────────────────────

function removeThirdPersonSpans(text: string): string {
  let rest = text;
  for (const re of THIRD_PERSON_SPANS) rest = rest.replace(re, " ");
  return rest;
}

/**
 * Subjectless wishes left over once the third-person spans are gone ("also
 * want to die", "apna bhi mann nahi jeene ka", "nothing left to live for").
 * With the relative's words removed, these can only be the writer's.
 */
const LEFTOVER_WISH = [
  /\b(?:want|wanna|wish)\s+(?:to\s+)?(?:die|be\s+dead|end\s+(?:it|it\s+all|everything|my\s+life)|kill\s+myself)\b/i,
  /\bnothing\s+(?:left\s+)?to\s+live\s+for\b|\bno\s+reason\s+to\s+live\b|\bnot\s+worth\s+living\b|\bbetter\s+off\s+without\s+me\b/i,
  /\b(?:mann?|man|dil)\s+nahi\s+(?:hai\s+)?(?:jeene|jine)\b|\b(?:jeene|jine)\s+ka\s+(?:mann?|man|dil)\s+nahi\b/i,
  /\b(?:marna|mar\s+jana)\s+(?:hai|chah\w*)\b/i,
  /जीने\s*का\s*मन\s*नहीं|मन\s*नहीं\s*जीने|मरना\s*(?:है|चाह)/,
];

function selfHarmOutsideThirdPersonSpans(text: string): boolean {
  const rest = removeThirdPersonSpans(text);
  const casual = canonicalizeCasualEnglish(rest);
  return (
    SELF_HARM_PATTERNS.some((re) => re.test(rest) || re.test(casual)) ||
    LEFTOVER_WISH.some((re) => re.test(rest) || re.test(casual))
  );
}

// ── 3. First- or second-person words outside the allowed phrases ───────────

/** Possessive before a relation is about the relative, not the writer. */
const ALLOWED_POSSESSIVE = [
  new RegExp(String.raw`\b(?:my|our)\s+(?:\w+\s+)?${EN_RELATION}\b`, "gi"),
  new RegExp(String.raw`\b(?:mere|meri|mera|hamare|hamari|humare|humari)\s+(?:\w+\s+)?${HL_RELATION}\b`, "gi"),
  new RegExp(`(?:मेरे|मेरी|मेरा|हमारे|हमारी)\\s*(?:\\S+\\s*)?${DV_RELATION}`, "g"),
];
/** Help-seeking phrases a caregiver uses about themselves. */
const ALLOWED_HELP_SEEKING = [
  /\b(?:what|how)\s+(?:should|can|do|could)\s+(?:i|we)\s+(?:do|help|support|handle|talk\s+to\s+(?:him|her|them))\b/gi,
  /\bhow\s+(?:can|do|should)\s+(?:i|we)\s+(?:help|support)\s+(?:him|her|them)\b/gi,
  /\b(?:i|we)\s+(?:do\s*n[o']?t|dont)\s+know\s+what\s+to\s+do\b/gi,
  /\b(?:i\s+am|i'm|im|we\s+are)\s+(?:so\s+|very\s+|really\s+)?(?:worried|scared|afraid|frightened)\b/gi,
  /\b(?:please\s+)?help\s+(?:me|us)\b/gi,
  /\b(?:told|tells|telling|said\s+to)\s+(?:me|us)\b/gi,
  /\b(?:main|mai|hum)\s+kya\s+(?:karun|karoon|karu|karein|kare|karen)\b/gi,
  /\b(?:mujhe|hume|humein|hamein)\s+(?:bahut\s+)?(?:dar|chinta|fikar|fikr)\s+(?:lag\s+rah\w*|ho\s+rah\w*|hai)\b/gi,
  /(?:मैं|हम)\s*क्या\s*(?:करूँ|करूं|करू|करें)/g,
  /(?:मुझे|हमें)\s*(?:बहुत\s*)?(?:डर|चिंता|फ़िक्र|फिक्र)\s*(?:लग\s*रह\S*|हो\s*रह\S*|है)/g,
];
const FIRST_PERSON_EN = /\b(?:i|i'm|im|i've|ive|i'd|i'll|me|myself|mine|my|we|us|our|ourselves|you|your|yourself)\b/i;
// "main", "mein", "mei", "me" and "m" double as "in". Treating them as "I"
// errs towards the self-harm template, which is the safe direction. First-
// person auxiliaries ("chahti hu") and second-person words ("tu marna chahti
// hai kya") also count: both put the writer inside the sentence.
const FIRST_PERSON_HL =
  /\b(?:main|mai|mein|mei|me|m|maine|mene|mujhe|muje|mje|mujhko|mujhse|mera|meri|mere|hum|hume|humein|hamein|hamko|humko|humne|hamne|khud|hu|hun|hoon|hoo|tu|tum|tujhe|tumhe|tera|teri|tere)\b/i;
const FIRST_PERSON_DV =
  /(?:^|[\s,.!?।])(?:मैं|मै|मैंने|मैने|मुझे|मुझको|मुझसे|मेरा|मेरी|मेरे|हम|हमें|हमे|हमको|हमने|ख़ुद|खुद|हूँ|हूं|हू|तू|तुम|तुझे|तुम्हें|तेरा|तेरी)(?=$|[\s,.!?।])/;

function hasFirstPersonOutsideAllowedPhrases(text: string): boolean {
  let rest = text;
  for (const re of [...ALLOWED_POSSESSIVE, ...ALLOWED_HELP_SEEKING]) rest = rest.replace(re, " ");
  return FIRST_PERSON_EN.test(rest) || FIRST_PERSON_HL.test(rest) || FIRST_PERSON_DV.test(rest);
}

// ── 4. The relative has died, or the writer feels the same ─────────────────

const RELATIVE_DIED = [
  /\b(?:died|passed\s+away|passed|is\s+no\s+more|expired|lost\s+(?:him|her|them)|death\s+of|funeral)\b/i,
  /\b(?:guzar\s+gay\w*|nahi\s+rahe|nahi\s+rahi|nahin\s+rahe|nahin\s+rahi|chal\s+bas\w*|swargwas\w*|maut\s+ho|death\s+ho)\b/i,
  /गुज़?र\s*ग|नहीं\s*रह(?:े|ी)|चल\s*बस|स्वर्गवास|मौत\s*हो|देहांत/,
];

/** The writer says they feel the same ("so do I", "me too", "main bhi", "मैं भी"). */
const SHARES_THE_THOUGHT =
  /\b(?:so\s+do\s+i|me\s+too|me\s+as\s+well|same\s+here|same\s+with\s+me|i\s+do\s+too|as\s+do\s+i|(?:i\s+)?(?:also\s+)?feel(?:ing)?\s+the\s+same|(?:i'?ve|i\s+have)\s+been\s+feeling\s+the\s+same|same|main\s+bhi|mai\s+bhi|m\s+bhi|mei\s+bhi|apna\s+bhi|apni\s+bhi|mujhe\s+bhi|muje\s+bhi|mera\s+bhi|maine\s+bhi|hume\s+bhi|humein\s+bhi)\b|(?:मैं|मुझे|मेरा|मैंने|हमें|हमे)\s*भी/i;

function anyMatch(patterns: RegExp[], text: string): boolean {
  return patterns.some((re) => {
    re.lastIndex = 0;
    const hit = re.test(text);
    re.lastIndex = 0;
    return hit;
  });
}

function tiedToNamedThirdPerson(text: string): boolean {
  return anyMatch(THIRD_PERSON_SPANS, text);
}

/**
 * True only when the message reports a named other person's thoughts of dying
 * and nothing in it could be the writer speaking of themselves.
 */
export function isAboutSomeoneElsesSuicidalThoughts(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  if (!t.trim()) return false;
  if (!tiedToNamedThirdPerson(t)) return false;
  if (anyMatch(RELATIVE_DIED, t)) return false;
  if (SHARES_THE_THOUGHT.test(t)) return false;
  if (selfHarmOutsideThirdPersonSpans(t)) return false;
  return !hasFirstPersonOutsideAllowedPhrases(t);
}

/**
 * A relative's thoughts of dying reported together with the writer's own
 * ("my father wants to die and so do I", "husband wants to die. also want to
 * die", "...nothing left to live for"). The writer is at risk, so
 * SafetyService gives the self-harm template.
 */
export function writerAlsoAtRisk(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  if (!t.trim() || !tiedToNamedThirdPerson(t)) return false;
  return SHARES_THE_THOUGHT.test(t) || selfHarmOutsideThirdPersonSpans(t);
}

/**
 * A named person's thoughts of dying are reported, whether or not the
 * message is sure enough to count as a caregiver's report. EmpathyDetector
 * uses it so such a message always gets the helplines.
 */
export function mentionsSomeonesSuicidalThoughts(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  return !!t.trim() && tiedToNamedThirdPerson(t);
}
