// Warning-sign rules for fake loan messages.
// Each rule has English regexes, Tamil phrases (plain substring match) and
// Tanglish regexes (Tamil written in English letters, common in SMS/WhatsApp).
// weight: points added to the score. critical: forces HIGH on its own.
// Keep regexes simple (no nested repeats) so long input can't make them slow.

export const LOAN_WORDS = {
  en: [/\bloans?\b/i, /\bcredit limit\b/i, /\bemi\b/i, /\bcash advance\b/i, /\bborrow/i],
  ta: ["கடன்", "லோன்"],
  tl: [/\bkadan\b/i, /\blone\b/i],
};

export const RULES = [
  {
    id: "FEE",
    weight: 4,
    criticalWithLoan: true,
    en: [
      /\b(processing|file|registration|insurance|verification|approval|documentation|legal|stamp ?duty|gst|transfer|release|activation)\s+(fee|fees|charge|charges|amount)\b/i,
      /\b(advance|token|security)\s+(fee|amount|deposit|payment)\b/i,
      /\bpay\b.{0,40}\b(to|for|before)\b.{0,25}\b(get|receive|release|disburse|approve|credit|activate)/i,
      /\brefundable\s+(fee|deposit|amount)\b/i,
    ],
    ta: ["செயலாக்க கட்டணம்", "பதிவு கட்டணம்", "முன்பணம்", "கட்டணம் செலுத்த", "கட்டணத்தை செலுத்த", "டெபாசிட் செலுத்த"],
    tl: [/\b(fees?|charges?|amount)\s+(kattu|katti|kattunga|pay\s+pannunga)/i, /\bmunpanam\b/i],
  },
  {
    id: "TOO_GOOD",
    weight: 2,
    en: [
      /\binstant\s+(loan|approval|cash|disburs)/i,
      /\bpre-?approved\b/i,
      /\b100\s?%\s+(approval|approved|guaranteed)/i,
      /\bguaranteed\s+(loan|approval)\b/i,
      /\bno\s+(cibil|credit\s+score|credit\s+check|documents?|income\s+proof|salary\s+slip)\b/i,
      /\bwithout\s+(cibil|credit\s+score|credit\s+check|documents?|income\s+proof|any\s+documents?)\b/i,
      /\b(0|zero)\s?%\s+interest\b/i,
      /\bapproved\s+in\s+\d+\s+(min|mins|minutes|seconds)\b/i,
    ],
    ta: ["உடனடி கடன்", "ஆவணம் இல்லாமல்", "ஆவணங்கள் இல்லாமல்", "சிபில் இல்லாமல்", "சிபில் தேவையில்லை", "வட்டி இல்லா"],
    tl: [/\bcibil\s+(illa|venam|vendam|thevai\s+illa)/i, /\bdocuments?\s+(illa|venam|vendam|thevai\s+illa)/i],
  },
  {
    id: "URGENCY",
    weight: 1,
    en: [
      /\btoday\s+only\b/i,
      /\bwithin\s+\d+\s+(hour|hours|hrs|min|mins|minutes)\b/i,
      /\blast\s+(chance|day|date)\b/i,
      /\blimited\s+(time|offer|slots?|period)\b/i,
      /\b(offer|link)\s+(expires?|valid\s+till)\s+(today|tonight|in)\b/i,
      /\b(hurry|urgent|immediately|act\s+now)\b/i,
    ],
    ta: ["இன்று மட்டும்", "உடனே", "கடைசி வாய்ப்பு", "அவசரம்"],
    tl: [/\binniki\s+mattum\b/i, /\budane\b/i],
  },
  {
    id: "SECRET",
    weight: 5,
    critical: true,
    // asking for OTP / PIN / CVV / password. "Do not share OTP" warnings are skipped (see NEGATION).
    en: [
      /\b(share|send|tell|give|forward|enter|provide|reply\s+with)\b.{0,30}\b(otp|upi\s+pin|atm\s+pin|pin|cvv|password|mpin)\b/i,
      /\b(otp|upi\s+pin|cvv|mpin)\b.{0,25}\b(share|send|tell|give|forward|reply)\b/i,
    ],
    ta: ["ஓடிபி அனுப்ப", "ஓடிபியை அனுப்ப", "ஓடிபி சொல்", "ஓடிபியை சொல்", "ஓடிபி பகிர", "பின் நம்பர் அனுப்ப", "கடவுச்சொல் அனுப்ப"],
    tl: [/\botp\s+(sollunga|anuppunga|share\s+pannunga|kudunga)/i],
  },
  {
    id: "DOCS",
    weight: 2,
    en: [
      /\b(send|share|upload|whatsapp)\b.{0,30}\b(aadhaa?r|pan\s?card|pan|selfie|photo|bank\s+statement|cheque)\b/i,
    ],
    ta: ["ஆதார் அனுப்ப", "ஆதாரை அனுப்ப", "பான் கார்டு அனுப்ப", "செல்ஃபி அனுப்ப"],
    tl: [/\b(aadhaa?r|pan|selfie|photo)\s+(anuppunga|send\s+pannunga)/i],
  },
  {
    id: "PERMISSIONS",
    weight: 3,
    needsLoan: true,
    // loan apps that read contacts / photos later use them for recovery harassment
    en: [
      /\ballow\b.{0,30}\b(contacts?|gallery|photos?|sms|messages)\b.{0,20}\b(access|permission)/i,
      /\b(contacts?|gallery|photos?|sms)\s+(access|permission)\b/i,
      /\b(contact\s+list|phone\s+contacts)\b/i,
    ],
    ta: ["தொடர்பு பட்டியல்", "தொடர்புகளுக்கு அனுமதி", "கேலரி அனுமதி"],
    tl: [/\b(contacts?|gallery)\s+(access|permission)\s+(kudunga|allow\s+pannunga)/i],
  },
  {
    id: "APK",
    weight: 4,
    critical: true,
    en: [
      /\.apk\b/i,
      /\b(download|install)\b.{0,30}\bapp\b.{0,30}\b(from\s+this\s+link|from\s+the\s+link|below\s+link|using\s+this\s+link)/i,
      /\bnot\s+(on|in|available\s+on)\s+(the\s+)?(play\s?store|app\s?store)\b/i,
    ],
    ta: ["இந்த லிங்கில் இருந்து செயலியை", "லிங்க் மூலம் ஆப்"],
    tl: [/\bapp\s+(download|install)\s+pannunga\b.{0,30}\blink\b/i],
  },
  {
    id: "PERSONAL_CONTACT",
    weight: 2,
    needsLoan: true,
    // loan offered through a private mobile / WhatsApp number
    en: [
      /\b(whatsapp|call|contact|msg|message|ping)\b.{0,25}(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/i,
      /(\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b.{0,25}\b(whatsapp|call\s+now|contact)\b/i,
    ],
    ta: ["வாட்ஸ்அப் செய்யவும்", "இந்த எண்ணுக்கு அழைக்கவும்"],
    tl: [/\b(call|whatsapp)\s+pannunga\b/i],
  },
  {
    id: "FAKE_AUTHORITY",
    weight: 1,
    needsLoan: true,
    en: [
      /\b(rbi|reserve\s+bank)\s+(approved|registered|certified|authori[sz]ed)\b/i,
      /\b(govt|government)\s+(approved|scheme|subsidy)\b/i,
      /\bpm\s+loan\b/i,
      /\bpradhan\s+mantri\b.{0,20}\bloan\b/i,
    ],
    ta: ["ஆர்பிஐ அங்கீகரித்த", "அரசு திட்ட கடன்"],
    tl: [],
  },
  {
    id: "THREAT",
    weight: 4,
    critical: true,
    // illegal recovery harassment by loan apps
    en: [
      /\b(photos?|pictures?|images?)\b.{0,40}\b(contacts|relatives|friends|family|social\s+media)\b/i,
      /\b(we\s+will|will\s+be)\s+(send|share|inform|call|message)\w*\b.{0,30}\b(contacts|relatives|friends|family|office)\b/i,
      /\b(legal\s+action|police\s+case|fir\s+will|arrest\s+warrant|you\s+will\s+be\s+arrested|morphed)\b/i,
    ],
    ta: ["உறவினர்களுக்கு அனுப்புவோம்", "நண்பர்களுக்கு அனுப்புவோம்", "சட்ட நடவடிக்கை", "போலீஸ் வழக்கு", "கைது"],
    tl: [/\b(relatives|friends|contacts)\s*(ku|kku)\s+(anuppuvom|send\s+pannuvom)/i],
  },
];

// A SECRET match right after these words is a safety warning, not a request.
// The negation must sit right before the verb: "do not share", "never ever send".
export const NEGATION = /\b(do\s+not|don'?t|never|not\s+to|must\s+not|should\s+not|will\s+never)\s+(ever\s+)?$/i;
// Tamil: the negative ending comes right after the verb ("அனுப்ப வேண்டாம்").
export const NEGATION_TA = /^\s*(வேண்டாம்|கூடாது|வேணாம்)/;

// Link checks (links are only read as text, never opened).
export const SHORTENERS = [
  "bit.ly", "tinyurl.com", "t.co", "goo.gl", "is.gd", "cutt.ly", "rb.gy", "shorturl.at",
  "tiny.cc", "ow.ly", "s.id", "rebrand.ly", "t.ly", "v.gd", "shorturl.gg",
];
export const RISKY_TLDS = [
  "xyz", "top", "click", "online", "site", "live", "buzz", "icu", "shop", "fun", "loan",
  "work", "rest", "cyou", "sbs", "cfd", "monster", "lol", "info", "vip", "win",
];
// brand token -> official domains (host must equal or end with ".<domain>")
export const BRANDS = {
  sbi: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in", "sbicard.com"],
  hdfc: ["hdfcbank.com", "hdfc.bank.in", "hdfc.com"],
  icici: ["icicibank.com", "icici.bank.in"],
  axis: ["axisbank.com", "axis.bank.in"],
  kotak: ["kotak.com", "kotak.bank.in"],
  bajaj: ["bajajfinserv.in"],
  paytm: ["paytm.com"],
  canara: ["canarabank.com", "canarabank.bank.in"],
  indianbank: ["indianbank.in", "indianbank.bank.in"],
  rbi: ["rbi.org.in"],
};
