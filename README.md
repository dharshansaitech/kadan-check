# Kadan Check

**Is this loan message fake?** Paste an SMS or WhatsApp message and Kadan Check finds the warning signs, explains each one in simple English or Tamil, and tells you what to do next.

**Live demo:** https://dharshansaitech.github.io/kadan-check/ (runs in your browser; nothing is sent anywhere)

Built for HACKDAY 2.0, problem statement **FIN07: Regional-Language Fake-Loan Message and Link Checker (On-Device)**.

- **On-device.** The check runs in your browser. The message is never sent anywhere, and links are read as text, never opened.
- **Three ways people write.** English, Tamil script, and Tanglish (Tamil typed in English letters, common in SMS and WhatsApp).
- **Explainable.** Every warning shows the words from the message that triggered it, why it matters, and safe next steps (RBI lender check, Sanchar Saathi / Chakshu, 1930 helpline, cybercrime.gov.in).
- **No dependencies.** Plain JavaScript (ES modules), Node 18+ for tests.

## Run it

```bash
npm start        # demo at http://localhost:5173
npm test         # 29 unit tests
npm run eval     # accuracy on the synthetic message set
```

Browsers block ES modules opened straight from a file, so use `npm start` (or any static server, or GitHub Pages).

## What it looks for

| Sign | Example | Weight |
|---|---|---|
| Fee before the loan | "Pay processing fee Rs 999 to release the amount" | 4, critical in a loan message |
| Asks for OTP / PIN / password | "Share the OTP to get your loan" | 5, critical |
| App from a link (.apk) | "Download app: http://…/loan.apk" | 4, critical |
| Recovery threats | "We will send your photos to your contacts" | 4, critical |
| Contacts / gallery access | "Allow contacts and gallery access to activate" | 3 |
| Too good to be true | "Instant approval, no CIBIL, 0% interest" | 2 |
| ID documents over chat | "Send Aadhaar and PAN photo on WhatsApp" | 2 |
| Personal mobile / WhatsApp number | "WhatsApp 98765 43210 for loan" | 2 |
| Urgency | "Today only", "within 1 hour" | 1 |
| Fake authority | "RBI approved loan scheme" | 1 |

**Link checks (text only):** bank name on a site that isn't the bank's (`sbi-kyc-loan.in`), a real address hidden after `@` (`https://hdfcbank.com@evil.xyz`), look-alike letters from other alphabets (`аxisbank.com` with a Cyrillic "а"), short links, bare IP addresses, risky endings like `.xyz` and `.top`, and plain `http`.

**Verdict:** any critical sign, or a score of 6 or more, gives **High**. A score of 3–5 gives **Medium**. Anything else is **Low**, which the app says "does not prove it is safe". Safety warnings like "Do not share your OTP" are recognised and not flagged.

## How well it does

`npm run eval` runs the checker on [testing/messages.json](testing/messages.json): 44 made-up messages (26 fake, 18 real) across English, Tamil and Tanglish.

| Set | Fake caught | Real left alone |
|---|---|---|
| English | 14/14 | 10/10 |
| Tamil | 6/6 | 4/4 |
| Tanglish | 6/6 | 4/4 |

**Read this with care.** The set is small and was written by the same people who wrote the rules, so a perfect score here says the rules cover the cases we thought of, not that it will catch every real scam. The next step is testing on a larger set written independently.

## Project layout

```
src/rules.js      warning-sign patterns (English, Tamil, Tanglish) and link lists
src/links.js      finds links in text and checks them without opening them
src/checker.js    scores the signs and builds the result
src/explain.js    plain-language reasons and next steps in English and Tamil
index.html        the demo page
test/             unit tests (node --test)
testing/          synthetic message set
scripts/          eval and the local demo server
```

Use it from code:

```js
import { check } from "./src/checker.js";
const r = check("Loan approved! Pay processing fee Rs 999 today only.");
r.level;      // "HIGH"
r.reasons;    // [{ id: "FEE", evidence: "…", title: {en, ta}, why: {en, ta} }, …]
r.nextSteps;  // [{ en, ta }, …]
```

## Limits

- Rule-based: new scam wording that matches no rule gets through. A Low result is never a promise of safety.
- The Tamil text needs a review by a native speaker before real use.
- Lender names are not checked against the RBI list (that needs a bundled, regularly updated copy of the list).
- All sample messages are synthetic. No real messages, numbers or personal data were used.

## License

MIT
