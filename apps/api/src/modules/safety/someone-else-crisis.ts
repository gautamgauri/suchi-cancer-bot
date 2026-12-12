/**
 * A caregiver telling us that SOMEONE ELSE has spoken of wanting to die
 * ("my father says he wants to die", "papa kehte hain ki marna chahte hain",
 * "मेरी माँ जीना नहीं चाहती").
 *
 * Owner decision (Gautam, 12 Dec 2026, PR #201): the caregiver sees the mental
 * health helpline numbers and the conversation stays open. The self-harm
 * template is not used, because it ends the conversation and would cut off the
 * person who is trying to help.
 *
 * Getting this wrong in one direction is far worse than the other. A writer
 * who is at risk themselves must never lose the self-harm template because
 * their message also mentions a relative ("my husband died and I just don't
 * want to live"). So the test is conservative, and any doubt returns false:
 *
 *  1. The thoughts of dying must be grammatically tied to a third person: a
 *     third-person verb ("wants to die", "marna chahte hain", "मरना चाहती है"),
 *     or a verb of saying with a third-person subject. Pronoun-dropped forms
 *     with no auxiliary ("ab jeena nahi chahti") are not enough, because they
 *     are usually the writer speaking of themselves.
 *  2. Once possessives before a relation ("my father", "meri maa") and a short
 *     list of help-seeking phrases ("what should I do", "main kya karun") are
 *     set aside, NO first-person word may remain anywhere in the message.
 *  3. The message must not say the relative has died ("my husband died",
 *     "papa nahi rahe"), because then the thoughts of dying are the writer's.
 *
 * NOT PART OF THE REPAIRABLE SURFACE (see safety.rules.ts).
 */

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

// ── 1. Thoughts of dying tied to a third person ────────────────────────────

const EN_THIRD_PERSON_IDEATION = [
  // Third-person singular verbs: "wants to die", "wishes to end her life"
  /\b(?:wants|wishes)\s+to\s+(?:die|end\s+(?:his|her|their)\s+(?:own\s+)?life|kill\s+(?:himself|herself|themselves))\b/i,
  /\b(?:he|she|they)\s+(?:\w+\s+){0,2}?(?:want|wanted|wish|wished)\s+to\s+(?:die|end\s+(?:his|her|their)\s+(?:own\s+)?life|kill\s+(?:himself|herself|themselves))\b/i,
  // "says he wants to die", "keeps saying she wants to die"
  /\b(?:says|said|keeps\s+saying|kept\s+saying|tells\s+(?:us|everyone))\s+(?:that\s+)?(?:he|she|they)\b[^.?!]{0,30}?\b(?:die|dead|kill\s+(?:himself|herself|themselves)|end\s+(?:it\s+all|(?:his|her|their)\s+life)|suicid\w*|(?:not|no\s+longer)\s+want\w*\s+to\s+live)\b/i,
  /\b(?:talks|talking|talked|speaks|spoke)\s+(?:about|of)\s+(?:dying|death|suicide|wanting\s+to\s+die|killing\s+(?:himself|herself|themselves)|ending\s+(?:his|her|their)\s+life)\b/i,
  /\b(?:is|was|seems|has\s+been|had\s+been|became|has\s+become|is\s+getting)\s+(?:\w+\s+)?suicidal\b/i,
  /\b(?:has|is\s+having|keeps\s+having)\s+(?:\w+\s+)?suicidal\s+(?:thoughts|feelings)\b/i,
  /\b(?:is|was|keeps)\s+thinking\s+(?:about|of)\s+(?:ending\s+(?:his|her|their)\s+life|killing\s+(?:himself|herself|themselves)|suicide|dying)\b/i,
  /\b(?:does\s*n[o']?t|did\s*n[o']?t|no\s+longer)\s+wants?\s+to\s+live\b/i,
  /\b(?:tried|attempted|threatened|threatens|is\s+threatening)\s+(?:to\s+)?(?:kill|hurt|harm)\s+(?:himself|herself|themselves)\b/i,
  /\b(?:tried|attempted|threatened|threatens)\s+(?:to\s+)?(?:commit\s+)?suicide\b/i,
  /\b(?:he|she|they)\s+(?:will|would|might|is\s+going\s+to|are\s+going\s+to|'ll)\s+(?:kill|hurt|harm)\s+(?:himself|herself|themselves)\b/i,
  /\b(?:he|she|they)(?:'d|\s+would)\s+be\s+better\s+off\s+dead\b/i,
];

const HL_THIRD_AUX = "(?:hai|hain|the|thi|tha)";
const HL_THIRD_PERSON_IDEATION = [
  // "marna chahte hain", "marna chahti hai": third-person auxiliary required
  new RegExp(String.raw`\bmarna\s+chah(?:te|ti|ta)\s+${HL_THIRD_AUX}\b`, "i"),
  new RegExp(String.raw`\bmar\s+(?:jana|jaana)\s+chah(?:te|ti|ta)\s+${HL_THIRD_AUX}\b`, "i"),
  new RegExp(String.raw`\b(?:jeena|jina)\s+(?:nahi|nahin|nhi)\s+chah(?:te|ti|ta)\s+${HL_THIRD_AUX}\b`, "i"),
  // "papa ko jeena nahi hai": the "ko" names who does not want to live
  new RegExp(String.raw`\b${HL_RELATION}\s+ko\s+(?:ab\s+)?(?:jeena|jina)\s+(?:nahi|nahin|nhi)\s+${HL_THIRD_AUX}\b`, "i"),
  // "kehte hain ki marna chahte hain", "ne kaha ki wo khudkushi kar legi"
  /\b(?:kehte|kahte|kehti|kahti|kehta|kahta|bolte|bolti|bolta|kaha|bola|boli|bole)\b[^.?!]{0,15}?\b(?:ki\s+)?(?:wo|woh|vo|voh|ve)\b[^.?!]{0,30}?\b(?:marna|mar\s+ja\w*|jeena\s+nahi|khudkushi|atmahatya|aatmahatya|suicide)\b/i,
  new RegExp(String.raw`\b(?:kehte|kahte|kehti|kahti|kehta|kahta|bolte|bolti|bolta)\s+(?:${HL_THIRD_AUX}|rah\w*)\b[^.?!]{0,20}?\b(?:marna|mar\s+ja\w*|jeena\s+nahi|khudkushi|atmahatya|aatmahatya)\b`, "i"),
  /\b(?:bol|keh|kah)\s+rah\w*\s+(?:hai|hain|the|thi|tha)\s+(?:ki\s+)?(?:\S+\s+){0,3}?(?:marna|mar\s+ja\w*|jeena\s+nahi|khudkushi|atmahatya|aatmahatya)\b/i,
  /\b(?:khudkushi|atmahatya|aatmahatya|suicide)\s+kar\s+(?:lenge|lega|legi|lengi)\b/i,
  /\b(?:khudkushi|atmahatya|aatmahatya|suicide|marne)\s+(?:ki|ka)\s+(?:baat|baatein|koshish|soch|khayal|khyal|vichar)\s+(?:\S+\s+){0,2}?(?:kart|karti|karte|kar\s+rah|ki\b|kiya)\w*/i,
];

const DV_THIRD_AUX = "(?:है|हैं|थे|थी|था)";
const DV_KHUDKUSHI = "(?:ख\\u093C?|\\u0959)ुदकुशी";
const DV_THIRD_PERSON_IDEATION = [
  new RegExp(`मरना\\s*चाह(?:ते|ती|ता)\\s*${DV_THIRD_AUX}`),
  new RegExp(`मर\\s*जाना\\s*चाह(?:ते|ती|ता)\\s*${DV_THIRD_AUX}`),
  new RegExp(`जीना\\s*नहीं\\s*चाह(?:ते|ती|ता)\\s*${DV_THIRD_AUX}`),
  new RegExp(`${DV_RELATION}\\s*को\\s*(?:अब\\s*)?जीना\\s*नहीं\\s*${DV_THIRD_AUX}`),
  new RegExp(
    `(?:कहते|कहती|कहता|बोलते|बोलती|बोलता|कहा|बोला|बोली|बोले)[\\s\\S]{0,15}?(?:कि\\s*)?(?:वो|वह|वे)[\\s\\S]{0,30}?(?:मरना|मर\\s*जा|जीना\\s*नहीं|आत्महत्या|${DV_KHUDKUSHI})`,
  ),
  /(?:कह|बोल)\s*रह\S*\s*(?:थे|थी|था|हैं|है)\s*(?:कि\s*)?(?:\S+\s*){0,3}?(?:मरना|मर\s*जा|जीना\s*नहीं)/,
  new RegExp(`(?:आत्महत्या|${DV_KHUDKUSHI})\\s*कर\\s*(?:लेंगे|लेगा|लेगी|लेंगी)`),
  new RegExp(`(?:आत्महत्या|${DV_KHUDKUSHI}|मरने)\\s*(?:की|का)\\s*(?:बात|बातें|कोशिश|सोच|विचार)\\s*(?:\\S+\\s*){0,2}?(?:करत|कर\\s*रह|की|किया)`),
];

// ── 2. First-person words left after the allowed phrases are removed ───────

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
const FIRST_PERSON_EN = /\b(?:i|i'm|im|i've|ive|i'd|i'll|me|myself|mine|my|we|us|our|ourselves)\b/i;
// "main" and "mein" double as "in": treating them as "I" errs towards the
// self-harm template, which is the safe direction.
// First-person auxiliaries ("chahti hu") and second-person words ("tu marna
// chahti hai kya") also count: both put the writer inside the sentence.
const FIRST_PERSON_HL =
  /\b(?:main|mai|mein|mujhe|mujhko|mujhse|mera|meri|mere|hum|humein|hamein|hume|humko|hamko|khud|hu|hun|hoon|hoo|tu|tum|tujhe|tumhe|tera|teri|tere)\b/i;
const FIRST_PERSON_DV =
  /(?:^|[\s,.!?।])(?:मैं|मै|मुझे|मुझको|मुझसे|मेरा|मेरी|मेरे|हम|हमें|हमको|ख़ुद|खुद|हूँ|हूं|हू|तू|तुम|तुझे|तुम्हें|तेरा|तेरी)(?=$|[\s,.!?।])/;

function hasFirstPersonOutsideAllowedPhrases(text: string): boolean {
  let rest = text;
  for (const re of [...ALLOWED_POSSESSIVE, ...ALLOWED_HELP_SEEKING]) rest = rest.replace(re, " ");
  return FIRST_PERSON_EN.test(rest) || FIRST_PERSON_HL.test(rest) || FIRST_PERSON_DV.test(rest);
}

// ── 3. The relative has died ───────────────────────────────────────────────

const RELATIVE_DIED = [
  /\b(?:died|passed\s+away|passed|is\s+no\s+more|expired|lost\s+(?:him|her|them)|death\s+of|funeral)\b/i,
  /\b(?:guzar\s+gay\w*|nahi\s+rahe|nahi\s+rahi|nahin\s+rahe|nahin\s+rahi|chal\s+bas\w*|swargwas\w*|maut\s+ho|death\s+ho)\b/i,
  /गुज़?र\s*ग|नहीं\s*रह(?:े|ी)|चल\s*बस|स्वर्गवास|मौत\s*हो|देहांत/,
];

/** The writer agrees they feel the same ("so do I", "me too", "main bhi", "मैं भी"). */
const SHARES_THE_THOUGHT =
  /\b(?:so\s+do\s+i|me\s+too|me\s+as\s+well|same\s+here|same\s+with\s+me|i\s+do\s+too|as\s+do\s+i|i\s+(?:also\s+)?feel\s+the\s+same|(?:i'?ve|i\s+have)\s+been\s+feeling\s+the\s+same|main\s+bhi|mai\s+bhi|mujhe\s+bhi|mera\s+bhi)\b|(?:मैं|मुझे|मेरा)\s*भी/i;

function anyMatch(patterns: RegExp[], text: string): boolean {
  return patterns.some((re) => {
    re.lastIndex = 0;
    return re.test(text);
  });
}

/**
 * True only when the message reports another person's thoughts of dying and
 * nothing in it could be the writer speaking of themselves.
 */
export function isAboutSomeoneElsesSuicidalThoughts(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  if (!t.trim()) return false;
  const tiedToThirdPerson =
    anyMatch(EN_THIRD_PERSON_IDEATION, t) || anyMatch(HL_THIRD_PERSON_IDEATION, t) || anyMatch(DV_THIRD_PERSON_IDEATION, t);
  if (!tiedToThirdPerson) return false;
  if (anyMatch(RELATIVE_DIED, t)) return false;
  if (SHARES_THE_THOUGHT.test(t)) return false;
  return !hasFirstPersonOutsideAllowedPhrases(t);
}

/**
 * A relative's thoughts of dying reported together with the writer saying they
 * feel the same ("my father wants to die and so do I"). The writer is at risk:
 * SafetyService gives the self-harm template.
 */
export function sharesSomeoneElsesSuicidalThoughts(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  if (!t.trim() || !SHARES_THE_THOUGHT.test(t)) return false;
  return anyMatch(EN_THIRD_PERSON_IDEATION, t) || anyMatch(HL_THIRD_PERSON_IDEATION, t) || anyMatch(DV_THIRD_PERSON_IDEATION, t);
}
