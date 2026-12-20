import { test } from "node:test";
import assert from "node:assert/strict";
import { check } from "../src/checker.js";

const level = (t) => check(t).level;
const ids = (t) => check(t).reasons.map((r) => r.id);

test("upfront fee for a loan is HIGH", () => {
  assert.equal(level("Your loan of Rs 50000 is approved. Pay processing fee Rs 999 to release the amount."), "HIGH");
});
test("Tamil upfront fee is HIGH", () => {
  assert.equal(level("உங்கள் கடன் ஒப்புதல் ஆனது. செயலாக்க கட்டணம் ₹799 செலுத்தவும்."), "HIGH");
});
test("Tanglish fee is caught", () => {
  assert.ok(ids("Loan ready sir, processing charges kattunga 1500 only").includes("FEE"));
});
test("asking for OTP is HIGH", () => {
  assert.equal(level("To get your loan amount please share the OTP you received"), "HIGH");
});
test("bank warning 'do not share OTP' is not a request", () => {
  const r = check("123456 is your OTP for login. Do not share OTP with anyone. -Bank");
  assert.ok(!r.reasons.some((x) => x.id === "SECRET"));
  assert.equal(r.level, "LOW");
});
test("apk link is HIGH", () => {
  assert.equal(level("Get instant loan, download app: http://fastcash-loan.top/app.apk"), "HIGH");
});
test("bank name in a fake domain is a lookalike", () => {
  assert.ok(ids("SBI personal loan pre-approved, apply at sbi-loan-offer.in/apply").includes("LINK_LOOKALIKE"));
});
test("real bank domain is not a lookalike", () => {
  assert.ok(!ids("Your EMI is due on 5th. Pay at https://www.hdfcbank.com").includes("LINK_LOOKALIKE"));
});
test("taxi is not axis", () => {
  assert.ok(!ids("Book at taxisoft.com").includes("LINK_LOOKALIKE"));
});
test("short link and urgency give at least MEDIUM", () => {
  assert.notEqual(level("Instant loan approval, today only! Apply bit.ly/qloan"), "LOW");
});
test("recovery threat is HIGH", () => {
  assert.equal(level("Pay your loan today or we will send your photos to all your contacts"), "HIGH");
});
test("ordinary EMI reminder is LOW", () => {
  assert.equal(level("Dear customer, EMI of Rs 4,210 for your loan account ending 4521 is due on 05-01-2027."), "LOW");
});
test("non-loan chat is LOW", () => {
  assert.equal(level("Hi amma, I will reach home by 7 pm. Buy milk."), "LOW");
});
test("Rs.5000 is not read as a link", () => {
  assert.deepEqual(check("Loan of Rs.5000 credited").linksFound, []);
});
test("long input is cut and stays fast", () => {
  const t0 = performance.now();
  const r = check("pay fee ".repeat(5000) + "x".repeat(50000));
  assert.ok(r.truncated);
  assert.ok(performance.now() - t0 < 1000);
});
test("every reason has English and Tamil text", () => {
  const r = check("Instant loan, no CIBIL. Pay registration fee. Share OTP. WhatsApp 9876543210. http://1.2.3.4/x");
  for (const x of r.reasons) assert.ok(x.title.en && x.title.ta && x.why.en && x.why.ta, x.id);
  for (const s of r.nextSteps) assert.ok(s.en && s.ta);
});
