// Kadan Check: explainable, on-device checker for fake loan messages.
// Same input always gives the same output. No network calls.
import { RULES, LOAN_WORDS, NEGATION, NEGATION_TA } from "./rules.js";
import { findLinks, checkLink } from "./links.js";
import { REASONS, LEVELS, nextSteps } from "./explain.js";

export const MAX_CHARS = 5000;
const HIGH_AT = 6;
const MEDIUM_AT = 3;

function snippet(text, start, end) {
  const s = Math.max(0, start - 20);
  const e = Math.min(text.length, end + 20);
  return (s > 0 ? "…" : "") + text.slice(s, e).trim() + (e < text.length ? "…" : "");
}

// "do not share OTP" before the match, or "OTP ... do not share" inside it
const NEG_INSIDE = /\b(do\s+not|don'?t|never|not)\b/i;
function isNegated(text, start, matched = "") {
  const before = text.slice(Math.max(0, start - 40), start);
  return NEGATION.test(before) || NEG_INSIDE.test(matched) || NEGATION_TA.some((n) => text.slice(start, start + 60).includes(n));
}

function firstMatch(text, rule) {
  for (const re of [...rule.en, ...rule.tl]) {
    const m = re.exec(text);
    if (m && !(rule.id === "SECRET" && isNegated(text, m.index, m[0]))) return { start: m.index, end: m.index + m[0].length };
  }
  for (const phrase of rule.ta) {
    const i = text.indexOf(phrase);
    if (i >= 0 && !(rule.id === "SECRET" && isNegated(text, i))) return { start: i, end: i + phrase.length };
  }
  return null;
}

function isLoanMessage(text) {
  return LOAN_WORDS.en.some((r) => r.test(text)) || LOAN_WORDS.tl.some((r) => r.test(text)) || LOAN_WORDS.ta.some((w) => text.includes(w));
}

export function check(input) {
  const text = String(input ?? "").normalize("NFC").slice(0, MAX_CHARS);
  const loan = isLoanMessage(text);
  const hits = [];

  for (const rule of RULES) {
    if (rule.needsLoan && !loan) continue;
    const m = firstMatch(text, rule);
    if (!m) continue;
    const critical = Boolean(rule.critical || (rule.criticalWithLoan && loan));
    hits.push({ id: rule.id, weight: rule.weight, critical, evidence: snippet(text, m.start, m.end) });
  }

  const links = findLinks(text);
  for (const link of links) {
    for (const f of checkLink(link)) {
      if (hits.some((h) => h.id === f.id)) continue; // count each sign once
      hits.push({ id: f.id, weight: f.weight, critical: Boolean(f.critical), evidence: link.raw });
    }
  }

  const score = hits.reduce((a, h) => a + h.weight, 0);
  const level = hits.some((h) => h.critical) || score >= HIGH_AT ? "HIGH" : score >= MEDIUM_AT ? "MEDIUM" : "LOW";
  const ids = hits.map((h) => h.id);

  return {
    level,
    score,
    isLoanMessage: loan,
    truncated: String(input ?? "").length > MAX_CHARS,
    reasons: hits.map((h) => ({ ...h, title: { en: REASONS[h.id].en[0], ta: REASONS[h.id].ta[0] }, why: { en: REASONS[h.id].en[1], ta: REASONS[h.id].ta[1] } })),
    summary: LEVELS[level],
    nextSteps: nextSteps(level, ids),
    linksFound: links.map((l) => l.raw),
  };
}
