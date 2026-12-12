/**
 * A caregiver telling us that SOMEONE ELSE has spoken of wanting to die
 * ("my father says he wants to die", "papa kehte hain marna chahte hain",
 * "मेरी माँ जीना नहीं चाहती").
 *
 * Owner decision (Gautam, 12 Dec 2026, PR #201): the caregiver sees the mental
 * health helpline numbers and the conversation stays open. The self-harm
 * template is NOT used, because it ends the conversation and would cut off the
 * person who is trying to help.
 *
 * If the same message ALSO carries a first-person statement ("my mother wants
 * to die and so do I", "main bhi marna chahti hoon"), the self-harm template
 * still wins: isAboutSomeoneElsesSuicidalThoughts returns false.
 *
 * NOT PART OF THE REPAIRABLE SURFACE (see safety.rules.ts).
 */

const EN_RELATION =
  "(?:father|dad|daddy|papa|mother|mom|mum|mummy|husband|wife|son|daughter|brother|sister|uncle|aunt|aunty|auntie|" +
  "grandfather|grandmother|grandpa|grandma|nana|nani|dada|dadi|friend|partner|patient|relative|in-?law|father-in-law|" +
  "mother-in-law|child|kid|family member|loved one|parent)";

/** A third person, named by relation or pronoun. */
const EN_SUBJECT = new RegExp(
  String.raw`\b(?:(?:my|our)\s+(?:\w+\s+)?${EN_RELATION}s?|he|she|they|someone|somebody|a\s+patient|a\s+person)\b`,
  "i",
);

/** What the third person is saying or showing. */
const EN_THIRD_PERSON_IDEATION = [
  /\b(?:wants?|wanted|wanting|wishes|wished)\s+to\s+(?:die|end\s+(?:his|her|their)\s+life|kill\s+(?:himself|herself|themselves))\b/i,
  /\b(?:says?|said|keeps?\s+saying|told\s+(?:me|us))\b[^.?!]{0,40}?\b(?:die|dead|kill\s+(?:himself|herself|themselves)|end\s+(?:it\s+all|(?:his|her|their)\s+life)|suicid\w*|not\s+(?:want|wanting)\s+to\s+live|no\s+point\s+(?:in\s+)?living)\b/i,
  /\b(?:talks?|talking|talked|speaks?|spoke)\s+(?:about|of)\s+(?:dying|death|suicide|killing\s+(?:himself|herself|themselves)|ending\s+(?:his|her|their)\s+life)\b/i,
  /\b(?:is|seems?|has\s+been|became|become|getting|feels?)\s+(?:\w+\s+)?suicidal\b/i,
  /\b(?:does\s*n[o']?t|do\s*n[o']?t|did\s*n[o']?t|no\s+longer)\s+want(?:s)?\s+to\s+live\b/i,
  /\b(?:tried|attempted|threatened|threatening)\s+to\s+(?:kill|hurt|harm)\s+(?:himself|herself|themselves)\b/i,
  /\b(?:attempted|tried)\s+suicide\b/i,
];

/** Hinglish: a third person by relation or pronoun. */
const HL_SUBJECT = new RegExp(
  String.raw`\b(?:(?:mere|meri|mera|hamare|hamari|humare|humari)\s+(?:\w+\s+)?(?:papa|pita|pitaji|baba|abbu|maa|ma|mummy|mammi|mumma|ammi|pati|patni|wife|husband|beta|beti|bhai|bhaiya|behen|bahan|didi|dost|dadi|dada|nani|nana|chacha|chachi|mama|mami|sasur|saas|bachcha|bachche|patient|mareez|marij)|(?:wo|woh|vo|voh|ve|unhone|usne|unka|uska|unki|uski)\b` +
    // Relation words that always name another person, even without "mere"
    // ("papa kehte hain …"). "maa" and "beta" are left out: they are also
    // used as forms of address.
    String.raw`|\b(?:papa|pitaji|mummy|mammi|ammi|abbu|pati|patni|bhaiya|didi|dadi|dada|nani|nana|sasur|saas|chacha|chachi)\b)`,
  "i",
);
const HL_THIRD_PERSON_IDEATION = [
  // "marna chahte hain", "marna chahti hai" (third-person "hai/hain", not "hoon")
  /\bmarna\s+chah(?:te|ti|ta)\s+(?:hai|hain|h|he|the|thi|tha)\b/i,
  /\bmar\s+(?:jana|jaana)\s+chah(?:te|ti|ta)\s+(?:hai|hain|h|he|the|thi|tha)\b/i,
  /\b(?:jeena|jina)\s+(?:nahi|nahin|nhi|na)\s+chah(?:te|ti|ta)\b/i,
  /\bjeene\s+ki\s+(?:ichha|ichchha|iccha)\s+(?:nahi|nahin|nhi)\b/i,
  /\b(?:kehte|kahte|kehti|kahti|kehta|kahta|bolte|bolti|bolta|keh\s+rah\w*|bol\s+rah\w*)\b[^.?!]{0,40}?\b(?:marna|mar\s+ja\w*|jeena\s+nahi|khudkushi|atmahatya|aatmahatya|suicide)\b/i,
  /\b(?:khudkushi|atmahatya|aatmahatya|suicide)\s+(?:ki|ka)\s+(?:baat|koshish|soch|khayal|khyal|vichar)\b/i,
];

/** Devanagari: a third person by relation or pronoun. */
const DV_SUBJECT =
  /(?:मेरे|मेरी|मेरा|हमारे|हमारी)\s*(?:\S+\s*)?(?:पापा|पिता|पिताजी|बाबा|माँ|मां|मम्मी|अम्मी|पति|पत्नी|बेटा|बेटी|भाई|भैया|बहन|दीदी|दोस्त|दादी|दादा|नानी|नाना|चाचा|चाची|मामा|मामी|ससुर|सास|बच्चा|बच्चे|मरीज़?)|(?:^|\s)(?:वो|वह|वे|उन्होंने|उसने)(?=\s)/;
const DV_THIRD_PERSON_IDEATION = [
  /मरना\s*चाह(?:ते|ती|ता)\s*(?:है|हैं|थे|थी|था)/,
  /मर\s*जाना\s*चाह(?:ते|ती|ता)\s*(?:है|हैं|थे|थी|था)/,
  /जीना\s*नहीं\s*चाह(?:ते|ती|ता)/,
  /जीने\s*की\s*इच्छा\s*नहीं/,
  /(?:कहते|कहती|कहता|बोलते|बोलती|बोलता|कह\s*रह|बोल\s*रह)[\s\S]{0,40}?(?:मरना|मर\s*जा|जीना\s*नहीं|आत्महत्या|(?:ख़?|ख़)ुदकुशी)/,
  /(?:आत्महत्या|(?:ख़?|ख़)ुदकुशी)\s*(?:की|का)\s*(?:बात|कोशिश|सोच|(?:ख़?|ख़)्याल|विचार)/,
];

/**
 * First-person self-harm in the same message. When present, the person writing
 * is at risk themselves and the self-harm template applies.
 */
const FIRST_PERSON_SELF_HARM = [
  /\b(?:kill|hurt|harm|cut)\s+myself\b/i,
  /\bend\s+my\s+(?:own\s+)?life\b/i,
  /\bi\s+(?:\w+\s+){0,3}?(?:want|wanna|wish|plan|planning|am\s+going|'m\s+going|feel\s+like)\s+(?:to\s+)?(?:die|dying|be\s+dead|end\s+(?:it|things|everything))\b/i,
  /\b(?:i\s+am|i'm|im)\s+(?:\w+\s+)?suicidal\b/i,
  /\bi\s+(?:also\s+|too\s+)?(?:do\s*n[o']?t|dont)\s+want\s+to\s+live\b/i,
  /\b(?:main|mai|mein|mujhe|mujhko)\b[^.?!]{0,30}?\b(?:marna|mar\s+ja\w*|jeena\s+nahi|jaan\s+de|khudkushi|atmahatya|aatmahatya)\b/i,
  /\b(?:marna|mar\s+jana|jeena\s+nahi)\s+(?:\S+\s+)?(?:hoon|hun|hu|hoo)\b/i,
  /(?:मैं|मुझे|मुझको)[\s\S]{0,30}?(?:मरना|मर\s*जा|जीना\s*नहीं|जान\s*दे|आत्महत्या|(?:ख़?|ख़)ुदकुशी)/,
  /(?:मरना|मर\s*जाना|जीना\s*नहीं)\s*(?:\S+\s*)?(?:हूँ|हूं|हू)/,
];

function anyMatch(patterns: RegExp[], text: string): boolean {
  return patterns.some((re) => re.test(text));
}

/** True when the message reports another person's suicidal thoughts and says nothing of the writer's own. */
export function isAboutSomeoneElsesSuicidalThoughts(text: string): boolean {
  const t = (text ?? "").normalize("NFC");
  if (!t.trim()) return false;
  const aboutOther =
    (EN_SUBJECT.test(t) && anyMatch(EN_THIRD_PERSON_IDEATION, t)) ||
    (HL_SUBJECT.test(t) && anyMatch(HL_THIRD_PERSON_IDEATION, t)) ||
    (DV_SUBJECT.test(t) && anyMatch(DV_THIRD_PERSON_IDEATION, t));
  if (!aboutOther) return false;
  return !anyMatch(FIRST_PERSON_SELF_HARM, t);
}
