// Vercel serverless function: transactional email via Resend.
//
// Two flows, triggered when a user submits their email to download the report:
//   1. Report delivery email, sent immediately from reports@thecanopyguard.com
//   2. Lead follow-up email, scheduled 24h later from adam@thecanopyguard.com
//      using Resend's native `scheduled_at` (no cron / no second invocation).
//
// Emails are plain-text-style HTML (system font, left aligned, no marketing
// chrome) to match the direct practitioner tone of the site. A text/plain
// alternative is included for deliverability.

const ENGINE_URL = process.env.ENGINE_URL || "https://canopyguard-engine-production.up.railway.app";
const RESEND_ENDPOINT = "https://api.resend.com/emails";

const REPORTS_FROM = process.env.RESEND_REPORTS_FROM || "Canopy Guard <reports@thecanopyguard.com>";
const FOLLOWUP_FROM = process.env.RESEND_FOLLOWUP_FROM || "Adam McClarin <adam@thecanopyguard.com>";
const REPLY_TO = process.env.RESEND_REPLY_TO || "adam@thecanopyguard.com";
const CALENDLY_URL = process.env.CALENDLY_URL || "https://calendly.com/hello-merakislove/new-meeting";
const SITE_URL = process.env.SITE_URL || "https://thecanopyguard.com";

// ── Origin / Referer allowlist ──
// Only browser requests originating from the production site are accepted.
const ALLOWED_HOSTS = new Set(["thecanopyguard.com", "www.thecanopyguard.com"]);

function hostFromUrl(u) {
  if (!u) return null;
  try { return new URL(u).host.toLowerCase(); } catch { return null; }
}

// Accept only when the request carries an allowlisted Origin/Referer and no
// present provenance header points elsewhere. Missing both -> reject (e.g. curl).
function isAllowedOrigin(req) {
  const originHost = hostFromUrl(req.headers.origin);
  const refererHost = hostFromUrl(req.headers.referer);
  if (originHost && !ALLOWED_HOSTS.has(originHost)) return false;
  if (refererHost && !ALLOWED_HOSTS.has(refererHost)) return false;
  return Boolean((originHost && ALLOWED_HOSTS.has(originHost)) || (refererHost && ALLOWED_HOSTS.has(refererHost)));
}

// ── Per-IP rate limit (mirrors the engine's in-memory scan limiter) ──
// NOTE: in-memory state is per warm serverless instance and resets on cold
// starts, so this is best-effort, identical behaviour to the engine limiter.
const SEND_LIMIT = 5;
const sendLimiter = Object.create(null);

function checkRateLimit(ip) {
  const now = Date.now();
  if (!sendLimiter[ip] || sendLimiter[ip].resetAt < now) {
    sendLimiter[ip] = { count: 1, resetAt: now + 3600000 };
    return true;
  }
  if (sendLimiter[ip].count >= SEND_LIMIT) return false;
  sendLimiter[ip].count++;
  return true;
}

function clientIp(req) {
  return req.headers["x-forwarded-for"]?.toString().split(",")[0].trim()
    || req.headers["x-real-ip"]?.toString()
    || req.socket?.remoteAddress
    || "unknown";
}

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Minimal, email-safe wrapper. Left-aligned, system font, readable line length,
// deliberately not a designed template.
function plainWrap(innerHtml) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#ffffff;">
<div style="max-width:560px;margin:0 auto;padding:24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a;">
${innerHtml}
</div></body></html>`;
}

async function sendEmail(apiKey, payload) {
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// An address, and only one: no display name, list or line break.
const EMAIL = /^[^@\s<>"(),;:\\]+@[^@\s<>"(),;:\\]+\.[^@\s<>"(),;:\\]+$/;
export const isEmail = (v) => typeof v === "string" && v.length <= 254 && EMAIL.test(v);

// The site the report is about, as host plus path, or null. It goes into the
// subject and the body, so it has to be a web address and nothing else.
export function cleanTarget(v) {
  if (typeof v !== "string" || v.length > 300 || /\s/.test(v.trim())) return null;
  let url;
  try { url = new URL(`https://${v.trim().replace(/^https?:\/\//i, "")}`); } catch { return null; }
  if (url.username || url.password || !/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(url.hostname)) return null;
  return url.host + url.pathname.replace(/\/+$/, "");
}

// The engine issued the token when it stored this lead, for this email and this
// site, and allows one email per token. No answer from it means no email.
async function mayEmail(email, domain, token) {
  try {
    const res = await fetch(`${ENGINE_URL}/api/canopyguard/report-email/authorise`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, domain, token }),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json().catch(() => null);
    return res.ok && data?.allowed === true ? "yes" : res.status >= 500 ? "unavailable" : "no";
  } catch { return "unavailable"; }
}

function firstName(name) {
  // Letters, marks, apostrophes and hyphens. A name with an address or a
  // sentence in it is left out of the greeting.
  const n = String(name || "").trim().split(/\s+/)[0] || "";
  return /^[\p{L}\p{M}'\u2019-]{1,40}$/u.test(n) ? n : "";
}

// A category the scan could not measure arrives as null and is printed as
// such. It is never shown as 0/100, which would read as a measured failure.
const NOT_MEASURED = "Not measured";
const scoreText = (val) => (val === null ? NOT_MEASURED : `${val}/100`);

// null, undefined, "" and anything non-numeric are unmeasured. Note that
// Number.isFinite(+null) is true, because +null is 0, so null is checked
// before coercing.
function cleanScore(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : null;
}

function buildReportEmail({ name, domain, scores, reportUrl }) {
  const greeting = firstName(name) ? `Hi ${escapeHtml(firstName(name))},` : "Hi,";
  const d = escapeHtml(domain);
  const scoreLine = (label, val) => `<tr>
    <td style="padding:4px 16px 4px 0;color:#555;">${label}</td>
    <td style="padding:4px 0;font-weight:700;font-family:'SF Mono',Menlo,Consolas,monospace;">${scoreText(val)}</td>
  </tr>`;

  const html = plainWrap(`
<p style="margin:0 0 16px;">${greeting}</p>
<p style="margin:0 0 16px;">Here is your Canopy Guard audit report for <strong>${d}</strong>.</p>
<p style="margin:0 0 8px;">Your scores:</p>
<table style="margin:0 0 16px;border-collapse:collapse;">
  <tr>
    <td style="padding:4px 16px 4px 0;color:#555;">Overall</td>
    <td style="padding:4px 0;font-weight:700;font-family:'SF Mono',Menlo,Consolas,monospace;font-size:18px;">${scoreText(scores.overall)}</td>
  </tr>
  ${scoreLine("SEO", scores.seo)}
  ${scoreLine("AEO", scores.aeo)}
  ${scoreLine("GEO", scores.geo)}
  ${scoreLine("Security", scores.security)}
</table>
<p style="margin:0 0 16px;">
  <a href="${escapeHtml(reportUrl)}" style="color:#0b66c3;">Download your full PDF report</a>.
  It lists every finding with the exact fix for each one.
</p>
<p style="margin:0 0 4px;">Adam McClarin, CISSP</p>
<p style="margin:0;color:#555;">Canopy Guard</p>
`);

  const text = `${greeting}

Here is your Canopy Guard audit report for ${domain}.

Your scores:
Overall: ${scoreText(scores.overall)}
SEO: ${scoreText(scores.seo)}
AEO: ${scoreText(scores.aeo)}
GEO: ${scoreText(scores.geo)}
Security: ${scoreText(scores.security)}

Download your full PDF report: ${reportUrl}
It lists every finding with the exact fix for each one.

Adam McClarin, CISSP
Canopy Guard`;

  return { html, text };
}

function buildFollowUpEmail({ name, domain }) {
  const greeting = firstName(name) ? `Hi ${escapeHtml(firstName(name))},` : "Hi,";
  const d = escapeHtml(domain);

  const html = plainWrap(`
<p style="margin:0 0 16px;">${greeting}</p>
<p style="margin:0 0 16px;">I sent over your Canopy Guard report for ${d} yesterday. I wanted to check in.</p>
<p style="margin:0 0 16px;">If any of the findings were unclear, or you want a hand figuring out what to fix first, I am happy to walk through it with you. I will answer your questions, and there is no pitch.</p>
<p style="margin:0 0 16px;">You can grab a time here: <a href="${escapeHtml(CALENDLY_URL)}" style="color:#0b66c3;">${escapeHtml(CALENDLY_URL)}</a></p>
<p style="margin:0 0 16px;">Or just reply to this email.</p>
<p style="margin:0 0 4px;">Adam McClarin, CISSP</p>
<p style="margin:0;color:#555;">Canopy Guard</p>
`);

  const text = `${greeting}

I sent over your Canopy Guard report for ${domain} yesterday. I wanted to check in.

If any of the findings were unclear, or you want a hand figuring out what to fix first, I am happy to walk through it with you. I will answer your questions, and there is no pitch.

You can grab a time here: ${CALENDLY_URL}

Or just reply to this email.

Adam McClarin, CISSP
Canopy Guard`;

  return { html, text };
}

// Exported for the tests in src/lib/__tests__; the handler below is the route.
export { buildReportEmail, cleanScore };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  // Origin / Referer allowlist, a first filter only: a script can send any
  // Origin it likes. The engine's token check below is what decides.
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ error: "Forbidden", reason: "origin_not_allowed" });
  }

  // Per-IP rate limit, 5 sends/hour, mirroring the engine's scan limiter.
  const ip = clientIp(req);
  if (!checkRateLimit(ip)) {
    return res.status(403).json({ error: "Forbidden", reason: "rate_limited", limit: SEND_LIMIT });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("[send-report] RESEND_API_KEY not set");
    return res.status(500).json({ error: "Email not configured" });
  }

  // Vercel parses JSON bodies automatically; guard against string bodies too.
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = {}; } }
  const { email, name = "", domain, scores, token } = body || {};

  if (!isEmail(email)) return res.status(400).json({ error: "valid email is required" });
  const cleanDomain = cleanTarget(domain);
  if (!cleanDomain) return res.status(400).json({ error: "domain is required" });
  const allowed = await mayEmail(email, domain, token);
  if (allowed === "unavailable") return res.status(503).json({ error: "Email is unavailable right now. Please try again." });
  if (allowed !== "yes") return res.status(403).json({ error: "Forbidden", reason: "not_authorised" });

  const s = scores || {};
  const safeScores = {
    overall: cleanScore(s.overall),
    seo: cleanScore(s.seo),
    aeo: cleanScore(s.aeo),
    geo: cleanScore(s.geo),
    security: cleanScore(s.security),
  };

  const reportUrl = `${SITE_URL}/?domain=${encodeURIComponent(cleanDomain)}`;

  // ── 1. Report delivery email (immediate) ──
  const report = buildReportEmail({ name, domain: cleanDomain, scores: safeScores, reportUrl });
  const reportSend = await sendEmail(apiKey, {
    from: REPORTS_FROM,
    to: [email],
    reply_to: REPLY_TO,
    subject: `Your Canopy Guard Audit Report for ${cleanDomain}`,
    html: report.html,
    text: report.text,
  });

  if (!reportSend.ok) {
    // The provider's answer stays in the server log.
    console.error("[send-report] report email failed:", reportSend.status, reportSend.data?.name);
    return res.status(502).json({ error: "Report email failed" });
  }

  // ── 2. Lead follow-up email (scheduled +24h) ──
  // Scheduled natively by Resend; a failure here must not fail report delivery.
  let followUpScheduled = false;
  try {
    const scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const followUp = buildFollowUpEmail({ name, domain: cleanDomain });
    const followSend = await sendEmail(apiKey, {
      from: FOLLOWUP_FROM,
      to: [email],
      reply_to: REPLY_TO,
      subject: "Any questions about your audit?",
      html: followUp.html,
      text: followUp.text,
      scheduled_at: scheduledAt,
    });
    if (followSend.ok) {
      followUpScheduled = true;
    } else {
      console.error("[send-report] follow-up schedule failed:", followSend.status, followSend.data?.name);
    }
  } catch (err) {
    console.error("[send-report] follow-up schedule error:", err);
  }

  return res.status(200).json({ ok: true, follow_up_scheduled: followUpScheduled });
}
