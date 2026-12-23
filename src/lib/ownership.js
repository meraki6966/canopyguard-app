// Proof of ownership for the deeper checks. The engine issues a token and a
// code; the visitor publishes the code on the site and the token goes with the
// next scan. The token stays in this browser only. DNS can take a while, so it
// is kept between visits until it expires.

const KEY = "canopy-guard-ownership";
export const siteOf = (domain) => String(domain || "").toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0].replace(/:\d+$/, "").replace(/^www\./, "");

function readAll() {
  try { const v = JSON.parse(window.localStorage.getItem(KEY)); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; }
}
export function savedVerification(domain) {
  const v = readAll()[siteOf(domain)];
  return v && typeof v.token === "string" && Date.parse(v.expires_at) > Date.now() ? v : null;
}
export function saveVerification(domain, verification) {
  try {
    const all = readAll();
    for (const k of Object.keys(all)) if (!(Date.parse(all[k]?.expires_at) > Date.now())) delete all[k];
    all[siteOf(domain)] = verification;
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* storage is off: the token lasts as long as the page */ }
}

async function post(api, path, body) {
  const res = await fetch(`${api}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "That did not go through. Please try again.");
  return data;
}
export async function startVerification(api, domain) {
  const v = await post(api, "/api/verify/start", { domain });
  if (typeof v?.token !== "string" || !v.dns?.value || !v.file?.url) throw new Error("That did not go through. Please try again.");
  return v;
}
export async function checkVerification(api, domain, token) {
  return (await post(api, "/api/verify/check", { domain, token }))?.verified === true;
}
