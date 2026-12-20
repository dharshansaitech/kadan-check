// Find links in a message and check them as text. Nothing is fetched or opened.
import { SHORTENERS, RISKY_TLDS, BRANDS } from "./rules.js";

// scheme optional, so "bit.ly/x" and "www.abc.xyz" are found too.
// Host labels may use any letters (so look-alike "аxis" in Cyrillic is caught),
// but the last part (TLD) must be ASCII letters, so "Rs.5000" and Tamil sentences are not links.
// userinfo ("anything@") may contain dots, so "https://hdfcbank.com@evil.xyz" is read as one link.
const LABEL = "[\\p{L}\\p{N}\\p{M}_-]{1,63}";
const DOT = "[.\\uFF0E\\u3002]";
const LINK_RE = new RegExp(
  "(?<![\\p{L}\\p{N}\\p{M}@._-])(?:https?:\\/\\/)?(?:[^\\s\\/@<>\"']+@)?" +
    `(?:(?:${LABEL}${DOT}){1,10}[a-z]{2,24}|\\d{1,3}(?:\\.\\d{1,3}){3}(?=[:/]))` +
    "(?::\\d{1,5})?(?:\\/[^\\s<>\"']*)?",
  "giu"
);
const TRAILING = /[.,;:!?)\]}'"]+$/;
const COMMON_WORD_DOTS = /^(e\.g|i\.e|a\.m|p\.m|etc)$/i;
// userinfo that itself looks like a website ("hdfcbank.com@...") is a disguise, not an email name
const SITE_LIKE = /\.(com|in|net|org|co|bank|gov)$/i;

// Every link is checked (input is already capped by the checker), so a bad link can't hide behind many good ones.
export function findLinks(text) {
  const out = [];
  for (const m of text.matchAll(LINK_RE)) {
    const raw = m[0].replace(TRAILING, "");
    if (COMMON_WORD_DOTS.test(raw)) continue;
    // a plain email address is not a link we check
    const at = raw.indexOf("@");
    if (at >= 0 && !/^https?:/i.test(raw) && !/\//.test(raw) && !SITE_LIKE.test(raw.slice(0, at))) continue;
    // "பணம்.ok" in a Tamil sentence: only Tamil-script words, no scheme, no path -> not a link.
    // Tamil can't pass for Latin letters, so this can't hide a look-alike (Cyrillic, Greek) host.
    const host = hostPart(raw);
    const labels = host.replace(/\.[a-z]+$/i, "");
    if (!/^https?:/i.test(raw) && host === raw && /^[\p{Script=Tamil}\s.\uFF0E\u3002_-]+$/u.test(labels)) continue;
    const parsed = parseLink(raw);
    if (parsed) out.push({ raw, start: m.index, end: m.index + raw.length, ...parsed });
  }
  return out;
}

// the part of a raw link before its path: "https://аxis.com/kyc" -> "https://аxis.com"
function hostPart(raw) {
  const from = /^https?:\/\//i.test(raw) ? raw.indexOf("//") + 2 : 0;
  const slash = raw.indexOf("/", from);
  return slash < 0 ? raw : raw.slice(0, slash);
}

export function parseLink(raw) {
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : "http://" + raw);
  } catch {
    return null;
  }
  return {
    host: url.hostname.toLowerCase().replace(/\.$/, ""),
    scheme: /^https:\/\//i.test(raw) ? "https" : /^http:\/\//i.test(raw) ? "http" : "none",
    hasUserInfo: url.username !== "" || url.password !== "",
    nonAscii: /[^\x00-\x7f]/.test(hostPart(raw)),
    path: url.pathname,
  };
}

function endsWithDomain(host, domain) {
  return host === domain || host.endsWith("." + domain);
}

// returns a list of {id, weight, critical} for one link
export function checkLink(link) {
  const flags = [];
  const { host } = link;
  const labels = host.split(".");
  const tld = labels[labels.length - 1];

  if (link.hasUserInfo) flags.push({ id: "LINK_USERINFO", weight: 4, critical: true });
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) flags.push({ id: "LINK_IP", weight: 3 });
  // URL() turns Unicode hosts into "xn--" form, so both checks see the real host
  if (labels.some((l) => l.startsWith("xn--"))) flags.push({ id: "LINK_PUNYCODE", weight: 3 });
  if (link.nonAscii) flags.push({ id: "LINK_UNICODE", weight: 4, critical: true });
  if (SHORTENERS.some((s) => endsWithDomain(host, s))) flags.push({ id: "LINK_SHORT", weight: 2 });
  if (RISKY_TLDS.includes(tld)) flags.push({ id: "LINK_TLD", weight: 2 });
  if (/\.apk$/i.test(link.path)) flags.push({ id: "APK", weight: 4, critical: true });

  // brand name inside a host that is not the brand's own domain: "sbi-loan-help.in"
  // match brand at the start or end of a host part, so "taxisoft.com" is not "axis"
  const isBankIn = host.endsWith(".bank.in");
  const parts = host.split(/[.-]/);
  for (const [brand, domains] of Object.entries(BRANDS)) {
    if (!parts.some((p) => p.startsWith(brand) || p.endsWith(brand))) continue;
    if (domains.some((d) => endsWithDomain(host, d)) || isBankIn) continue;
    flags.push({ id: "LINK_LOOKALIKE", weight: 4, critical: true, brand });
    break;
  }
  if (link.scheme === "http" && flags.length) flags.push({ id: "LINK_HTTP", weight: 1 });
  return flags;
}
