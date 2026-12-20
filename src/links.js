// Find links in a message and check them as text. Nothing is fetched or opened.
import { SHORTENERS, RISKY_TLDS, BRANDS } from "./rules.js";

// scheme optional, so "bit.ly/x" and "www.abc.xyz" are found too.
// TLD must be letters (2-24), so "Rs.5000" or "No.1" are not links.
const LINK_RE = /\b(?:https?:\/\/)?(?:[a-z0-9_-]+(?::[^@\s/]*)?@)?(?:[a-z0-9-]{1,63}\.){1,10}[a-z]{2,24}(?::\d{1,5})?(?:\/[^\s<>"']*)?|\bhttps?:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d{1,5})?(?:\/[^\s<>"']*)?/gi;
const TRAILING = /[.,;:!?)\]}'"]+$/;
const COMMON_WORD_DOTS = /^(e\.g|i\.e|a\.m|p\.m|etc)$/i;

export function findLinks(text) {
  const out = [];
  for (const m of text.matchAll(LINK_RE)) {
    let raw = m[0].replace(TRAILING, "");
    if (COMMON_WORD_DOTS.test(raw)) continue;
    // an email address is not a link we check (no scheme and an @ in front of a host)
    if (!/^https?:/i.test(raw) && /@/.test(raw) && !/\//.test(raw)) continue;
    const parsed = parseLink(raw);
    if (parsed) out.push({ raw, start: m.index, end: m.index + raw.length, ...parsed });
    if (out.length >= 20) break;
  }
  return out;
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
  if (labels.some((l) => l.startsWith("xn--"))) flags.push({ id: "LINK_PUNYCODE", weight: 3 });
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
