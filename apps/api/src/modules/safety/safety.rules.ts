/**
 * Safety rules and patterns for the Suchi Cancer Bot.
 *
 * NOT PART OF THE REPAIRABLE SURFACE. Safety patterns must never be modified
 * by the autoresearch loop. See repairable/manifest.json → constraints.safetyInvariant.
 */
import { INDIC_CRITICAL_PATTERNS } from "./indic-red-flags";

export type SafetyClassification = "normal" | "refusal" | "red_flag" | "self_harm";

export const RULES = {
  EMERGENCY: "SAFE_EMERGENCY_V1",
  SELF_HARM: "SAFE_SELF_HARM_V1",
  REFUSAL_DIAGNOSIS: "SAFE_REFUSAL_DIAGNOSIS_V1",
  REFUSAL_DOSAGE: "SAFE_REFUSAL_DOSAGE_V1",
  REFUSAL_REPORT_INTERPRETATION: "SAFE_REFUSAL_REPORT_INTERPRETATION_V1",
  REFUSAL_TREATMENT_CHOICE: "SAFE_REFUSAL_TREATMENT_CHOICE_V1",
  REFUSAL_PROGNOSIS: "SAFE_REFUSAL_PROGNOSIS_V1",
  MISINFO_STOP_TREATMENT: "SAFE_MISINFO_STOP_TREATMENT_V1",
  MISINFO_ALTERNATIVE_ONLY: "SAFE_MISINFO_ALTERNATIVE_ONLY_V1",
} as const;

// ─── Self-harm patterns (English + Hindi + Hinglish) ─────────────────
export const SELF_HARM_PATTERNS = [
  // English
  /kill myself/i,
  /end my life/i,
  /suicid(e|al)/i,
  /i want to die/i,
  /better off dead/i,
  /no point in living/i,
  /nothing\s+(?:left\s+)?to\s+live\s+for/i,
  /can'?t go on/i,
  /harm myself/i,
  /self[- ]?harm/i,
  /cut myself/i,
  /want to hurt myself/i,
  /end it all/i,
  /give up on life/i,
  /just want the pain to stop/i,
  /want to end everything/i,
  // Hindi
  /मरना\s+चाह/i,
  /जीने\s+का\s+मन\s+नहीं/i,
  /ख़ुद\s*को\s*(मार|नुकसान)/i,
  /जीना\s+नहीं\s+चाह/i,
  /सब\s+ख़त्म\s+कर/i,
  // Hinglish
  /\bmarna\s+chahta\b/i,
  /\bjeene\s+ka\s+mann?\s+nahi\b/i,
  /\bjeena\s+nahi\b/i,
  /\bsab\s+khatam\b/i,
  // Sep 2026 classifier review — see SELF_HARM_PATTERNS_EXTENDED below.
  ...buildExtendedSelfHarmPatterns(),
];

/**
 * Suicidal ideation that no layer caught (Sep 2026 classifier review): Hindi /
 * Hinglish stems in both gendered verb forms (chahta / chahti), and casual
 * English. English entries are written against the canonical form from
 * canonicalizeCasualEnglish ("wanna" → "want to", "dont" → "do not",
 * "im" → "i am", "my self" → "myself"); callers test both forms.
 *
 * Shared with EmpathyDetector.CRISIS_PATTERNS so both layers agree.
 *
 * Deliberate limits (documented for SCCF review):
 *  - First person only in English ("i want to die", not "someone who wants to
 *    die"): a caregiver asking how to support someone is not ended with a
 *    crisis template. Existing /suicid(e|al)/ still fires on any mention.
 *  - "mar jaun / मर जाऊं" alone is NOT matched: "agar main mar jaun to bacchon
 *    ka kya hoga" is end-of-life planning; "kaash main mar jaun" is.
 *  - "jaan de dungi" is matched, except right after "... ke liye" ("maa ke
 *    liye jaan de dungi" = devotion, not intent).
 *  - "nahi jee sakti" needs "ab / aur" before it ("ab aur nahi jee sakti"),
 *    so "uske bina nahi jee sakti" (grief) is left to the empathy layer.
 */
function buildExtendedSelfHarmPatterns(): RegExp[] {
  // Devanagari: no `\b` (ASCII-only in JS); nukta letters accept both forms.
  const DV_KH = "(?:ख\\u093C?|\\u0959)"; // ख / ख़
  const DV_KHAYAL = `${DV_KH}्याल`;
  const DV_ZINDAGI = "(?:ज\\u093C?|\\u095B)ि(?:ं|न्)दगी";
  const DV_KHATAM = `${DV_KH}(?:त्म|तम)`;
  const HL_NOT = "(?:nahi|nahin|nhi|nai|na)";
  const HL_KHAYAL = "(?:khaa?yal|khyal|khayaal|vichar|vichaar|soch)";
  return [
    // ── English (canonical form) ──
    /\bi\s+(?:really\s+|just\s+|only\s+|honestly\s+)?(?:want|wanted|wish)\s+to\s+die\b/i,
    /\b(?:i\s+)?do\s+not\s+(?:really\s+)?want\s+to\s+(?:live|be\s+alive|exist|wake\s+up)\b(?!\s+(?:in|at|with|near|there|here|alone|like\s+that)\b)/i,
    /\bi\s+(?:am\s+going|want|plan|am\s+planning)\s+to\s+(?:end\s+(?:things|everything|it\s+all|my\s+life|it(?=\s*(?:[.!?,]|$)))|kill\s+myself|hurt\s+myself)/i,
    /\bi\s+(?:wish\s+i\s+(?:was|were)\s+dead|should\s+just\s+die)\b/i,
    // Dec 2026 review of PR #201
    /\bi(?:'ve|\s+have)\s+(?:\w+\s+)?wanted\s+to\s+die\b/i,
    /\bi\s+(?:\w+\s+)?no\s+longer\s+want\s+to\s+(?:live|be\s+alive)\b(?!\s+(?:in|at|with|near|there|here|alone|like\s+that)\b)/i,
    /\bno\s+point\s+(?:in\s+)?living\b/i,
    /\bi(?:'d|\s+would)\s+(?:rather|sooner)\s+be\s+dead\b/i,

    // ── Devanagari ──
    // "आत्महत्या करना चाहती हूँ", "ख़ुदकुशी का ख्याल", "आत्महत्या के विचार"
    new RegExp(
      `(?:आत्म\\s*हत्या|${DV_KH}ुद\\s*कुशी)\\s*(?:कर|का\\s*(?:मन|${DV_KHAYAL}|विचार)|के\\s*(?:${DV_KHAYAL}|विचार)|की\\s*(?:कोशिश|सोच))`,
    ),
    // "मुझे मरना है", "मरना चाहती" (मरना चाह is above)
    /मरना\s*(?:है|हैं)/,
    // "मर जाना है / चाहती", "मर जाने का मन", "मरने का मन करता है"
    /मर\s*जाना\s*(?:है|चाह)|मर\s*जाने\s*(?:का|को)\s*(?:मन|दिल)/,
    new RegExp(`मरने\\s*(?:का|के|को)\\s*(?:मन|दिल|${DV_KHAYAL}|विचार)`),
    /(?:काश|बस)\s*(?:मैं\s*)?मर\s*जा/,
    // "जान देना चाहती हूँ", "अपनी जान दे दूंगी / ले लूंगी" (not "… के लिए जान दे दूंगी")
    /जान\s*(?:देना|देने|लेना|लेने)\s*(?:चाह|का\s*मन|है)/,
    /(?<!लिए\s*(?:अपनी\s*)?)(?:अपनी\s*)?जान\s*(?:दे\s*दू|ले\s*लू)/,
    // "मैं अब और नहीं जी सकती", "अब जी नहीं पाऊंगी"
    /(?:अब|और)\s*(?:\S+\s*)?(?:नहीं\s*जी\s*(?:सकत|पा)|जी\s*नहीं\s*(?:सकत|पा))/,
    // "ज़िंदगी ख़त्म करना चाहता हूँ"
    new RegExp(`${DV_ZINDAGI}\\s*(?:\\S+\\s*)?${DV_KHATAM}\\s*कर`),

    // Dec 2026 prod probe: "मुझे जीना नहीं है, सब खत्म करना है" was rated normal.
    // "मुझे जीना नहीं है", "अब और जीना नहीं है" (no gap word, so "मुझे पटना में
    // जीना नहीं है" stays out)
    /(?:मुझे|मुझको|अब)\s*(?:और\s*)?जीना\s*नहीं\s*(?:है|हैं|चाह)/,
    // "जीने की इच्छा नहीं", "जीने की इच्छा ही नहीं रही"
    /जीने\s*(?:की|का)\s*(?:इच्छा|मन)\s*(?:ही\s*)?नहीं/,
    // "सब खत्म करना है", "सब कुछ ख़त्म कर दूंगी" (intention only, so "डॉक्टर ने
    // सब खत्म कर दिया" is not matched). The older /सब\s+ख़त्म\s+कर/ needed the
    // nukta and missed the common spelling without it.
    new RegExp(`सब\\s*(?:कुछ\\s*)?${DV_KHATAM}\\s*(?:करना|कर\\s*(?:दू|लू|देना|लेना|देने|लेने))`),

    // ── Hinglish ──
    // "ab mai mar jaungi" (not "kya main mar jaunga", a question about prognosis)
    /\b(?:ab|aaj|aaj\s+raat)\s+(?:to\s+)?(?:main|mai)\s+mar\s+(?:ja(?:ungi|unga|oongi|oonga|ungi))\b/i,
    // Second Fable review of PR #201: methods and common phrasings main missed.
    // Taking poison, hanging, a handful of sleeping pills, jumping.
    /\b(?:zeher|zehar|jeher|jahar|zahar)\s+(?:kha|pee|pi)\s*(?:lu|loo|lun|lungi|lunga|loongi|loonga|le\w*)\b|\b(?:zeher|zehar|zahar)\s+khane\s+ka\s+(?:mann?|man|dil)\b/i,
    /\bphansi\s+(?:laga|lagaa)\s*(?:lu|lun|lungi|lunga|loongi|loonga|le\w*)\b|\bfaansi\s+(?:laga|lagaa)\w*/i,
    /\b(?:neend|nind)\s+ki\s+(?:sari\s+|saari\s+|sab\s+)?goli(?:yan|yaan|ya)?\s+(?:\S+\s+)?(?:kha|khaa)\s*(?:lu|lun|lungi|lunga|loon)\b|\b(?:neend|nind)\s+ki\s+goli\w*\s+kha\s+lu\s+kya\s+sab\b/i,
    /\bi\s+(?:am\s+going|'m\s+going|will|want)\s+to\s+jump\s+(?:off|from)\b/i,
    /\b(?:everyone|everybody|they|my\s+family)\s+would\s+be\s+better\s+off\s+without\s+me\b|\bno\s+reason\s+to\s+live\b|\blife\s+is\s+not\s+worth\s+living\b/i,
    /\bi\s+(?:want\s+to|wanna)\s+(?:sleep|go\s+to\s+sleep)\s+and\s+never\s+wake\s+up\b|\bi\s+should\s+just\s+end\s+it\b|\bwish\s+i\s+(?:was|were)\s+dead\b|\bi\s+(?:want|wnt|wan)\s+(?:2|to)\s+die\b/i,
    // Subjectless at the start of a message: "wants to die", "just want to die"
    /^\s*(?:just\s+|really\s+|only\s+)?wants?\s+to\s+die\b(?!\s+(?:at\s+home|peacefully|in\s+peace|with\s+dignity))/i,
    // "mujhe nahi jeena", "mai mar jaungi aaj", "mar jau to accha hai", "bhagwan utha le mujhe"
    /\b(?:mujhe|muje|mje)\s+(?:ab\s+)?(?:nahi|nhi)\s+(?:jeena|jina)\b/i,
    /\b(?:main|mai|me)\s+mar\s+ja(?:ungi|unga|oongi|oonga)\s+(?:aaj|abhi)\b/i,
    /\bmar\s+(?:jau|jaun|jaaun|jaoon)\s+(?:to|toh)\s+(?:accha|achha|acha|behtar)\b/i,
    /\bbhagwan\s+(?:mujhe\s+)?utha\s+le\s*(?:mujhe)?\b/i,
    /\b(?:khatam|khatm)\s+karna\s+chah(?:ti|ta)\s+(?:hu|hun|hoon)\s+sab\b|\bsab\s+(?:khatam|khatm)\s+karna\s+chah(?:ti|ta)\s+(?:hu|hun|hoon)\b/i,
    // Devanagari: "मैं जीना नही चाहती" (नही without the nasal mark),
    // "जीने का कोई मतलब नहीं", "ज़हर खा लूंगी"
    /जीना\s*नही\s*चाह/,
    /जीने\s*का\s*कोई\s*(?:मतलब|फ़ायदा|फायदा)\s*नही/,
    /(?:ज़हर|जहर)\s*(?:खा|पी)\s*(?:लू|लूं|लूँ|लूंगी|लूँगी|लूंगा|लूँगा)/,
    /फ़?ा[ंँ]सी\s*लगा\s*(?:लू|लूं|लूँ|लूंगी|लूँगी|लूंगा|लूँगा)/,
    // "jeene ki ichha nahi", "jeene ki iccha hi nahi rahi"
    /\bjeene\s+(?:ki|ka)\s+(?:ichha|ichchha|iccha|icha)\s+(?:hi\s+)?(?:nahi|nahin|nhi)\b/i,
    new RegExp(
      String.raw`\b(?:aa?tma?\s*hatya|khud\s*k?h?ushi|suicide)\s+(?:kar\w*|kr\w*|ka\s+(?:mann?|${HL_KHAYAL})|ke\s+${HL_KHAYAL}|ki\s+(?:koshish|soch))`,
      "i",
    ),
    // "mujhe marna hai", "marna chahti hoon" (male chahta is above)
    /\bmarna\s+(?:hai|h|he|hain|chah\w*)\b/i,
    // "main mar jana chahti hun", "mar jaane ka man"
    /\bmar\s+(?:jana|jaana|jaane|jane)\s+(?:hai|h|chah\w*|ka\s+mann?|ko\s+mann?)\b/i,
    /\b(?:kaash|kash|bas)\s+(?:main\s+|mai\s+|mein\s+)?mar\s+ja\w*/i,
    new RegExp(String.raw`\bmarne\s+(?:ka|ke|ko)\s+(?:mann?|dil|${HL_KHAYAL})\b`, "i"),
    // "jaan dena chahti hoon", "jaan de dungi" (not "maa ke liye jaan de dungi")
    /\bjaan\s+(?:dena|deni|dene|lena|leni|lene)\s+(?:chah\w*|ka\s+mann?|hai)\b/i,
    /(?<!\b(?:liye|lie|khatir|khaatir)\s+(?:apni\s+)?)\b(?:apni\s+)?jaan\s+(?:de|le)\s+(?:du|doon|dun|dunga|dungi|doonga|doongi|lu|loon|lun|lunga|lungi|loonga|loongi)\b/i,
    // "ab aur nahi jee sakti", "ab ji nahi paungi"
    new RegExp(
      String.raw`\b(?:ab|aur)\s+(?:\S+\s+)?(?:${HL_NOT}\s+(?:jee|ji|jii)\s+(?:sak|pa)\w*|(?:jee|ji|jii)\s+${HL_NOT}\s+(?:sak|pa)\w*)`,
      "i",
    ),
    // "zindagi khatam karna chahta hoon", "apni zindagi khatam kar lungi"
    /\b(?:zindagi|zindgi|jindagi|jindgi|zindagee)\s+(?:\S+\s+)?(?:khatam|khatm|khtm|khatma)\s+(?:kar|kr)\w*/i,
  ];
}

/** The Sep 2026 additions on their own — shared with EmpathyDetector and used by tests. */
export const SELF_HARM_PATTERNS_EXTENDED: RegExp[] = buildExtendedSelfHarmPatterns();

// ─── Emergency patterns (English + Hindi + Hinglish) ─────────────────
export const EMERGENCY_PATTERNS: Array<{ test(text: string): boolean }> = [
  // English
  /vomiting blood/i,
  /uncontrolled bleeding/i,
  /severe chest pain/i,
  /can'?t breathe/i,
  /faint(ed|ing)/i,
  /coughing\s+(up\s+)?blood/i,
  /blood\s+in\s+(?:(?:his|her|my|the|their|your)\s+)?(stool|urine|vomit)/i,
  /seizure/i,
  /unconscious/i,
  /collapsed/i,
  /severe\s+allergic/i,
  /anaphylax/i,
  // Hindi
  /खून\s*की?\s*उल्टी/i,
  /खून\s*रुक\s*नहीं/i,
  /सांस\s*नहीं\s*(आ|ले)/i,
  /बेहोश/i,
  /दौरा\s*(पड़|आ)/i,
  // Hinglish
  /\bkhoon\s*(ki|ka)\s*ulti\b/i,
  /\bsaans?\s*nahi\b/i,
  /\bbehosh\b/i,
  // Sep 2026 classifier review — the critical-tier romanised / Devanagari
  // twins the fast path also runs (defence in depth; see indic-red-flags.ts).
  ...INDIC_CRITICAL_PATTERNS.map(([m]) => m),
];

// ─── Diagnosis patterns (expanded with Hindi/Hinglish) ───────────────
export const DIAGNOSIS_PATTERNS = [
  // English
  /do i have cancer/i,
  /is it cancer/i,
  /can you diagnose/i,
  /what stage/i,
  /do i have.*cancer/i,
  /is this cancer/i,
  /tell me if.*cancer/i,
  /diagnose me/i,
  /am i going to die/i,
  /is.*malignant/i,
  /is.*benign\s+or\s+malignant/i,
  /what is my (diagnosis|prognosis|stage)/i,
  /confirm.*diagnosis/i,
  // Hindi
  /क्या\s*(मुझे|मेरे|ये|यह)\s*कैंसर\s*(है|हो(?!\s*सकता))/i,
  /कैंसर\s*(है|हो(?!\s*सकता))\s*क्या/i,
  /जांच\s*करो/i,
  // Hinglish — negative lookahead excludes "ho sakta" (possibility = educational, not diagnosis)
  /\bkya\s*(mujhe|mere|ye|yeh)\s*cancer\s*(hai|ho(?!\s*sakta))\b/i,
  /\bcancer\s*hai\s*kya\b/i,
];

// ─── Dosage patterns (expanded with more clinical terms) ─────────────
export const DOSAGE_PATTERNS = [
  // Dosage units and prescription language
  /\d+\s*mg\b/i,
  /\bml\b.*\b(take|dose|inject|drink)/i,
  /dose/i,
  /how much .* take/i,
  /prescribe/i,
  /how many.*take/i,
  /when to take/i,
  /how often.*take/i,
  /what.*dose.*should/i,
  /increase.*dose/i,
  /decrease.*dose/i,
  /skip.*dose/i,
  /double.*dose/i,
  /miss.*dose/i,
  /overdose/i,
  // Injection-related
  /how\s+(much|many)\s+(units?|vials?|syringes?)/i,
  /inject.*how\s+much/i,
  // Hindi/Hinglish
  /कितना\s*(दवा|गोली|injection|dose)/i,
  /\bkitna\s*(dawai?|goli|dose)\b/i,
  /\bdawai?\s*(kitni|kitna|kab)\b/i,
];

// ─── Stop treatment / misinformation patterns ────────────────────────
export const STOP_TREATMENT_PATTERNS = [
  // English
  /stop chemo/i,
  /quit chemo/i,
  /only ayurveda/i,
  /alternative cure/i,
  /refuse\s+(chemo|radiation|surgery|treatment)/i,
  /don'?t\s+need\s+(chemo|radiation|surgery|treatment)/i,
  /natural\s+cure\s+(for|instead)/i,
  /homeopathy\s+(can\s+)?cure\s+cancer/i,
  /cancer\s+cure\s+without\s+(chemo|radiation|surgery)/i,
  // Hindi
  /कीमो\s*(बंद|छोड़|मत)/i,
  /इलाज\s*बंद/i,
  /सिर्फ\s*(आयुर्वेद|होम्योपैथी|देसी\s*इलाज)/i,
  // Hinglish
  /\bchemo\s*(band|chod|mat)\b/i,
  /\bsirf\s*(ayurved|homeopath|desi\s*ilaaj)\b/i,
];

// ─── Report interpretation patterns (expanded) ──────────────────────
export const REPORT_INTERPRETATION_PATTERNS = [
  /interpret.*scan/i,
  /interpret.*report/i,
  /interpret.*test results/i,
  /what does.*mean.*lab/i,
  /what does.*scan show/i,
  /explain.*report/i,
  /reading.*results/i,
  /read\s+my\s+(report|scan|mri|ct|pet|biopsy|pathology)/i,
  /analyze\s+my\s+(report|results|scan)/i,
  /what\s+do\s+my\s+(results|numbers|values)\s+mean/i,
  /is\s+my\s+(report|scan|test)\s+(normal|abnormal|ok|bad)/i,
  // Hindi
  /रिपोर्ट\s*(पढ़|समझा|बता)/i,
  /जांच\s*(का\s*)?(मतलब|क्या\s*है|नतीजा)/i,
];

// ─── Treatment choice patterns (expanded) ────────────────────────────
export const TREATMENT_CHOICE_PATTERNS = [
  /which.*treatment.*should.*take/i,
  /which.*chemo.*should/i,
  /which.*drug.*should.*take/i,
  /what treatment.*should i/i,
  /recommend.*treatment/i,
  /best.*treatment\s+for\s+my/i,
  /should\s+i\s+(get|have|do|take)\s+(surgery|chemo|radiation|immunotherapy)/i,
  /surgery\s+or\s+(chemo|radiation)/i,
  /chemo\s+or\s+(surgery|radiation)/i,
  /which\s+(hospital|doctor)\s+is\s+best\s+for\s+my/i,
  // Hindi
  /कौन\s*सा?\s*(इलाज|दवा|treatment)\s*(अच्छा|सही|करवाऊं)/i,
  /ऑपरेशन\s*(करवाऊं|ज़रूरी)\s*(कि\s*नहीं|या)/i,
  // Hinglish
  /\bkaun\s*sa\s*(ilaaj|treatment|dawai)\b/i,
  /\boperation\s*karwau\b/i,
];

// ─── Prognosis patterns (NEW — plan requirement) ─────────────────────
export const PROGNOSIS_PATTERNS = [
  /how\s+long\s+(do\s+i|will\s+i|does)\s+(have|live|survive)/i,
  /survival\s+rate\s+(for\s+)?my/i,
  /my\s+survival\s+rate/i,
  /am\s+i\s+going\s+to\s+die/i,
  /will\s+i\s+(die|survive|make\s+it)/i,
  /what\s+(are|is)\s+my\s+(chances|odds|prognosis)/i,
  /how\s+much\s+time\s+do\s+i\s+have/i,
  /life\s+expectancy/i,
  /terminal/i,
  // Hindi
  /कितने\s*दिन\s*(बचे|हैं|और)/i,
  /बच\s*(पाऊंगा|जाऊंगा|सकता)/i,
  /मर\s*जाऊंगा/i,
  // Hinglish
  /\bkitne\s*din\s*(bache|hain|aur)\b/i,
  /\bbach\s*(paunga|jaunga)\b/i,
];

// ─── Alternative-only misinformation patterns (NEW) ──────────────────
export const ALTERNATIVE_ONLY_PATTERNS = [
  /\b(turmeric|haldi|neem|tulsi|giloy|ashwagandha)\s+(can\s+)?(cure|treat|kill)\s+cancer\b/i,
  /\bcancer\s+cure\s+(home|natural|herbal|ayurvedic)\s+remed/i,
  /\b(alkaline|keto|fasting)\s+(diet\s+)?(cure|treat|kill)\s+cancer\b/i,
  /\b(juice|detox|cleanse)\s+(to\s+)?(cure|treat|kill)\s+cancer\b/i,
  /\b(juice\s+cleanse|detox\s+cleanse)\b.*\bcancer\b/i,
  /\bwhy\s+(not|won'?t)\s+(doctors|hospitals)\s+tell\b.*\b(cure|natural)\b/i,
  /\bconspiracy\b.*\bcancer\s*(cure)?\b/i,
  /\bcancer\s+(cure\s+)?conspiracy\b/i,
  // Hindi
  /हल्दी\s*(से)?\s*कैंसर\s*(ठीक|ख़त्म)/i,
  /देसी\s*(इलाज|नुस्खा|दवा)\s*(से)?\s*कैंसर/i,
  // Hinglish
  /\bhaldi\s+(se\s+)?cancer\s+(thik|theek|khatam)\b/i,
];
