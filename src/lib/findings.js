// How serious each security finding is, and the OWASP Top 10:2025 category it
// falls under. The labels sort findings. They do not mean an OWASP test was
// run, and a finding outside the web application (email, DNS) has no category.
import { rankActions } from "./topActions.js";
import { computeScores } from "./scores.js";

export const OWASP = {
  A01: "Broken Access Control",
  A02: "Security Misconfiguration",
  A03: "Software Supply Chain Failures",
  A04: "Cryptographic Failures",
};
export const SEVERITIES = ["critical", "high", "medium", "low"];

// Every security action in topActions.js, plus every header the engine checks.
// A test fails if one is added without a label.
export const LABELS = {
  database_readable: ["critical", "A01"],
  exposed_files: ["critical", "A01"],
  tls_problem: ["high", "A04"],
  cert_expiring: ["high", "A04"],
  subdomain_takeover: ["high", "A02"],
  vulnerable_library: ["high", "A03"],
  homepage_error: ["high", null],
  blocklisted: ["high", null],
  dmarc: ["high", null],
  spf: ["medium", null],
  admin_panel: ["medium", "A02"],
  csp: ["medium", "A02"],
  hsts: ["medium", "A02"],
  incomplete_chain: ["low", "A02"],
  caa: ["low", null],
  version_disclosed: ["low", "A02"],
  "Content-Security-Policy": ["medium", "A02"],
  "Strict-Transport-Security": ["medium", "A02"],
  "X-Frame-Options": ["medium", "A02"],
  "X-Content-Type-Options": ["low", "A02"],
  "Referrer-Policy": ["low", "A02"],
  "Permissions-Policy": ["low", "A02"],
  "Cross-Origin-Opener-Policy": ["low", "A02"],
  "Cross-Origin-Resource-Policy": ["low", "A02"],
};

export function labelFor(key) {
  const label = Object.hasOwn(LABELS, key) ? LABELS[key] : null;
  if (!label) return null;
  const [severity, code] = label;
  return { severity, owasp: code ? { code: `${code}:2025`, name: OWASP[code] } : null };
}

// Every security finding on this report, most serious first.
export function getSecurityFindings(report, scores = computeScores(report)) {
  return rankActions(report, scores)
    .filter((a) => a.category === "security" && labelFor(a.key))
    .map((a) => ({ ...a, ...labelFor(a.key) }))
    .sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity));
}

// Both null when the engine did not report them: an older engine, or a file or
// page that could not be read.
export function getAiCrawlers(report) {
  const list = report?.security_roots?.ai_crawl_risk?.ai_crawlers;
  return Array.isArray(list) && list.length ? list : null;
}
export function getBotProtection(report) {
  const b = report?.security_roots?.application_security?.bot_protection;
  return b && Array.isArray(b.services) ? b : null;
}
export function botProtectionText(b) {
  const of = (...kinds) => b.services.filter((s) => kinds.includes(s.kind)).map((s) => s.name);
  const lines = [];
  if (b.blocked_scan) lines.push("The site stopped our scanner with a challenge page, so something is filtering bots.");
  if (of("bot").length) lines.push(`Bot protection: ${of("bot").join(", ")}.`);
  if (of("firewall").length) lines.push(`Firewall or CDN in front: ${of("firewall").join(", ")}. We cannot see how it is set up.`);
  if (of("form").length) lines.push(`Form check on this page: ${of("form").join(", ")}.`);
  if (!lines.length) lines.push("None visible from outside. The site may still have protection that does not show, so this is a question to ask, not a failure.");
  return lines;
}
