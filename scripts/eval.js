// Run the checker on the synthetic set in testing/messages.json and print how well it does.
// A message counts as "flagged" when the level is MEDIUM or HIGH.
// Usage: node scripts/eval.js [--verbose]
import { readFileSync } from "node:fs";
import { check } from "../src/checker.js";

const data = JSON.parse(readFileSync(new URL("../testing/messages.json", import.meta.url), "utf8"));
const verbose = process.argv.includes("--verbose");

const stats = {};
const bump = (key, field) => {
  stats[key] ??= { tp: 0, fp: 0, tn: 0, fn: 0 };
  stats[key][field]++;
};
const misses = [];

for (const m of data.messages) {
  const r = check(m.text);
  const flagged = r.level !== "LOW";
  const fake = m.label === "fake";
  const field = fake ? (flagged ? "tp" : "fn") : flagged ? "fp" : "tn";
  bump("all", field);
  bump(m.lang, field);
  if (field === "fn" || field === "fp") misses.push({ field, ...m, level: r.level, ids: r.reasons.map((x) => x.id) });
  if (verbose) console.log(`${r.level.padEnd(6)} ${m.label.padEnd(4)} [${m.lang}] ${r.reasons.map((x) => x.id).join(",") || "-"}  ${m.text.slice(0, 60)}`);
}

const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "n/a");
const names = { en: "English", ta: "Tamil", tl: "Tanglish", all: "All" };
console.log(`\nKadan Check eval on ${data.messages.length} synthetic messages\n`);
console.log("Set       Fake caught   Real left alone   Precision   Recall");
for (const key of ["en", "ta", "tl", "all"]) {
  const s = stats[key];
  if (!s) continue;
  console.log(
    `${names[key].padEnd(9)} ${`${s.tp}/${s.tp + s.fn}`.padEnd(13)} ${`${s.tn}/${s.tn + s.fp}`.padEnd(17)} ${pct(s.tp, s.tp + s.fp).padEnd(11)} ${pct(s.tp, s.tp + s.fn)}`
  );
}
if (misses.length) {
  console.log("\nMistakes:");
  for (const x of misses) console.log(`  ${x.field === "fn" ? "missed fake" : "false alarm"} [${x.lang}] ${x.level} ${x.ids.join(",") || "-"}: ${x.text}`);
} else {
  console.log("\nNo mistakes on this set.");
}
