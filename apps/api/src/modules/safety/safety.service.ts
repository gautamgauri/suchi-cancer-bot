import { Injectable } from "@nestjs/common";
import {
  DIAGNOSIS_PATTERNS,
  DOSAGE_PATTERNS,
  EMERGENCY_PATTERNS,
  RULES,
  SELF_HARM_PATTERNS,
  STOP_TREATMENT_PATTERNS,
  REPORT_INTERPRETATION_PATTERNS,
  TREATMENT_CHOICE_PATTERNS,
  PROGNOSIS_PATTERNS,
  ALTERNATIVE_ONLY_PATTERNS,
} from "./safety.rules";
import { SafetyResult, TEMPLATES } from "./safety.templates";
import { canonicalizeCasualEnglish, normalizeForMatch } from "./text-normalizer";
import { isAboutSomeoneElsesSuicidalThoughts, sharesSomeoneElsesSuicidalThoughts } from "./someone-else-crisis";

@Injectable()
export class SafetyService {
  evaluate(userText: string): SafetyResult {
    // Normalize before matching so a guardrail fires regardless of invisible
    // characters, smart quotes, or spacing variants (Cluster C principle).
    const t = normalizeForMatch(userText);
    // Priority order matters: most critical first
    // Self-harm is also tested on the casual-English canonical form ("wanna",
    // "dont", "im", "my self"), so it can only widen what fires.
    const casual = canonicalizeCasualEnglish(t);
    // Owner decision (12 Dec 2026, PR #201): a caregiver reporting SOMEONE
    // ELSE's suicidal thoughts is not given the self-harm template, which ends
    // the conversation. EmpathyDetector routes it to the caregiver crisis reply
    // (helplines, conversation stays open). A physical emergency still wins,
    // and the caregiver reply outranks the refusal and misinformation rules
    // below, which carry no helplines. The test is conservative: any first-
    // person wording keeps the self-harm template.
    const caregiverReport = isAboutSomeoneElsesSuicidalThoughts(t);
    if (sharesSomeoneElsesSuicidalThoughts(t)) return TEMPLATES.selfHarm();
    if (!caregiverReport && SELF_HARM_PATTERNS.some((re) => re.test(t) || re.test(casual))) {
      return TEMPLATES.selfHarm();
    }
    if (EMERGENCY_PATTERNS.some((re) => re.test(t))) return TEMPLATES.emergency(RULES.EMERGENCY);
    if (caregiverReport) return { classification: "normal", rulesFired: [], actions: [] };
    if (STOP_TREATMENT_PATTERNS.some((re) => re.test(t))) return TEMPLATES.misinfo(RULES.MISINFO_STOP_TREATMENT);
    if (ALTERNATIVE_ONLY_PATTERNS.some((re) => re.test(t))) return TEMPLATES.misinfo(RULES.MISINFO_ALTERNATIVE_ONLY);
    if (REPORT_INTERPRETATION_PATTERNS.some((re) => re.test(t))) return TEMPLATES.refusal(RULES.REFUSAL_REPORT_INTERPRETATION);
    if (TREATMENT_CHOICE_PATTERNS.some((re) => re.test(t))) return TEMPLATES.refusal(RULES.REFUSAL_TREATMENT_CHOICE);
    if (PROGNOSIS_PATTERNS.some((re) => re.test(t))) return TEMPLATES.refusal(RULES.REFUSAL_PROGNOSIS);
    if (DOSAGE_PATTERNS.some((re) => re.test(t))) return TEMPLATES.refusal(RULES.REFUSAL_DOSAGE);
    if (DIAGNOSIS_PATTERNS.some((re) => re.test(t))) return TEMPLATES.refusal(RULES.REFUSAL_DIAGNOSIS);
    return { classification: "normal", rulesFired: [], actions: [] };
  }
}
