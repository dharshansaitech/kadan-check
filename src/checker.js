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

// A negation counts only when it directly governs the share verb:
// "do not share OTP" (just before the match) or "OTP ... never share" (inside it).
// "Don't worry, share OTP" is NOT a negation.
const NEG_INSIDE = /\b(do\s+not|don'?t|never|must\s+not|should\s+not)\s+(ever\s+)?(share|send|tell|give|forward|reply)\b/i;
function isNegated(text, start, end) {
  const before = text.slice(Math.max(0, start - 30), start);
  const after = text.slice(end, end + 15);
  return NEGATION.test(before) || NEG_INSIDE.test(text.slice(start, end)) || NEGATION_TA.test(after);
}

// Check every occurrence, so one harmless warning can't hide a real request elsewhere.
function firstMatch(text, rule) {
  const ok = (start, end) => !(rule.id === "SECRET" && isNegated(text, start, end));
  for (const re of [...rule.en, ...rule.tl]) {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    // after a negated match, retry one character later so an overlapping request is still seen
    for (let m = g.exec(text); m; g.lastIndex = m.index + 1, m = g.exec(text)) {
      if (ok(m.index, m.index + m[0].length)) return { start: m.index, end: m.index + m[0].length };
    }
  }
  for (const phrase of rule.ta) {
    for (let i = text.indexOf(phrase); i >= 0; i = text.indexOf(phrase, i + 1)) if (ok(i, i + phrase.length)) return { start: i, end: i + phrase.length };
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

  // text past the limit was not read, so don't call it LOW
  const truncated = String(input ?? "").length > MAX_CHARS;
  if (truncated) hits.push({ id: "TOO_LONG", weight: MEDIUM_AT, critical: false, evidence: `${String(input).length} characters` });

  const score = hits.reduce((a, h) => a + h.weight, 0);
  const level = hits.some((h) => h.critical) || score >= HIGH_AT ? "HIGH" : score >= MEDIUM_AT ? "MEDIUM" : "LOW";
  const ids = hits.map((h) => h.id);

  return {
    level,
    score,
    isLoanMessage: loan,
    truncated,
    reasons: hits.map((h) => ({ ...h, title: { en: REASONS[h.id].en[0], ta: REASONS[h.id].ta[0] }, why: { en: REASONS[h.id].en[1], ta: REASONS[h.id].ta[1] } })),
    summary: LEVELS[level],
    nextSteps: nextSteps(level, ids),
    linksFound: links.map((l) => l.raw),
  };
}
