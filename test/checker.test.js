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
test("loan app asking for contacts access is flagged", () => {
  const r = check("Your credit limit increased to 1 lakh. Allow contacts and gallery access in the app to activate.");
  assert.ok(r.reasons.some((x) => x.id === "PERMISSIONS"));
  assert.notEqual(r.level, "LOW");
});
test("contacts access outside a loan message is not flagged", () => {
  assert.ok(!ids("WhatsApp backup needs contacts permission to sync").includes("PERMISSIONS"));
});
test("a 'don't worry' before an OTP request is not a safety warning", () => {
  assert.equal(level("Loan ready. Don't worry, share OTP to get the money"), "HIGH");
});
test("a second OTP request after a safety line is still caught", () => {
  assert.equal(level("Do not share OTP with strangers. For your loan, please send the OTP to agent now"), "HIGH");
});
test("Tamil negated OTP line is not a request", () => {
  assert.ok(!ids("உங்கள் ஓடிபி அனுப்ப வேண்டாம்.").includes("SECRET"));
});
test("bank name before @ is a hidden real address", () => {
  const r = check("Loan offer: https://hdfcbank.com@loan-help.xyz/apply");
  assert.ok(r.reasons.some((x) => x.id === "LINK_USERINFO"));
  assert.equal(r.level, "HIGH");
});
test("look-alike letters in a bank link are HIGH", () => {
  // Cyrillic "а" in place of Latin "a"
  assert.equal(level("Axis loan approved, login at https://\u0430xisbank.com/kyc"), "HIGH");
});
test("plain email address is not checked as a link", () => {
  assert.deepEqual(check("Mail your loan papers to ravi.kumar@gmail.com").linksFound, []);
});
test("a bad link after many good ones is still checked", () => {
  const good = Array.from({ length: 25 }, (_, i) => `https://www.hdfcbank.com/p${i}`).join(" ");
  assert.ok(ids(`Loan info ${good} http://cash-now.xyz/app.apk`).includes("APK"));
});
test("very long message is never LOW", () => {
  assert.notEqual(level("hello ".repeat(2000)), "LOW");
});
test("Tamil sentence without spaces after a full stop is not a link", () => {
  assert.deepEqual(check("கடன் ஒப்புதல்.உடனே பணம்.ok").linksFound, []);
});
test("an OTP request overlapping a negated one is still caught", () => {
  assert.equal(level("Loan ready. Never share the OTP? No, send OTP now to agent"), "HIGH");
});
test("a host written fully in Cyrillic is checked, not skipped", () => {
  // "рaурal" with Cyrillic р and у
  assert.ok(ids("Loan offer at \u0440\u0430\u0443\u0440\u0430l.com today").includes("LINK_UNICODE"));
});
