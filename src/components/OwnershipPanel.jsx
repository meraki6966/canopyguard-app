import { useState } from "react";
import { API } from "../lib/api";
import { checkVerification, savedVerification, saveVerification, startVerification } from "../lib/ownership";

// Shown under a report whose deeper checks did not run. Those checks send a
// site more than a visitor's browser would, so they wait for the owner's say.

const C = { card: "#163824", border: "rgba(237,244,239,0.12)", field: "#0C2117", white: "#F8FAF9", gray: "rgba(237,244,239,0.70)", gold: "#C8A96E", goldBorder: "rgba(200,169,110,0.40)", red: "#E8826F" };
const heading = "'DM Serif Display',Georgia,serif";
const mono = "'Space Mono','SF Mono',monospace";
const button = { background: C.gold, color: "#0C2117", border: "none", fontWeight: 700, fontSize: 14, padding: "14px 28px", borderRadius: 4, cursor: "pointer" };

function Value({ label, children }) {
  return (
    <div style={{ display: "grid", gap: 4, marginTop: 10 }}>
      <span style={{ fontSize: 11, color: C.gray }}>{label}</span>
      <code style={{ background: C.field, border: `1px solid ${C.border}`, borderRadius: 4, padding: "9px 11px", fontFamily: mono, fontSize: 12, color: C.white, overflowWrap: "anywhere" }}>{children}</code>
    </div>
  );
}

export function OwnershipPanel({ domain, onVerified }) {
  const [v, setV] = useState(() => savedVerification(domain));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try { await work(); } catch (e) { setMessage(e.message || "That did not go through. Please try again."); }
    setBusy(false);
  }
  const start = () => run(async () => { const next = await startVerification(API, domain); saveVerification(domain, next); setV(next); });
  const check = () => run(async () => {
    if (await checkVerification(API, domain, v.token)) onVerified(v.token);
    else setMessage("The code is not showing yet. A new DNS record can take up to an hour. The file works as soon as it is live.");
  });

  return (
    <section data-testid="ownership-panel" style={{ background: C.card, border: `1px solid ${C.goldBorder}`, borderRadius: 6, padding: 28, margin: "24px 0" }}>
      <h2 style={{ margin: 0, fontFamily: heading, fontSize: 24, fontWeight: 400, color: C.white }}>Is this your site? Run the deeper checks</h2>
      <p style={{ color: C.gray, fontSize: 14, lineHeight: 1.7, margin: "10px 0 0", maxWidth: 640 }}>
        This scan read your public pages and records. Looking for exposed files, open database tables, weak ciphers and risky
        server settings means knocking on doors, so Canopy Guard does that only for the owner. Those checks are left out of your score until then.
      </p>
      {!v ? (
        <button type="button" onClick={start} disabled={busy} style={{ ...button, marginTop: 18, opacity: busy ? 0.6 : 1 }}>{busy ? "One moment" : "Prove I own this site"}</button>
      ) : (
        <>
          <p style={{ color: C.white, fontSize: 14, fontWeight: 700, margin: "20px 0 0" }}>Do one of these, then press Check.</p>
          <p style={{ color: C.gold, fontSize: 13, fontWeight: 700, margin: "16px 0 0" }}>Add a DNS record</p>
          <Value label="Type">TXT</Value>
          <Value label="Name">{v.dns.name}</Value>
          <Value label="Value">{v.dns.value}</Value>
          <p style={{ color: C.gold, fontSize: 13, fontWeight: 700, margin: "20px 0 0" }}>Or put a file on the site</p>
          <Value label="Address">{v.file.url}</Value>
          <Value label="Contents, and nothing else">{v.file.content}</Value>
          <button type="button" onClick={check} disabled={busy} style={{ ...button, marginTop: 20, opacity: busy ? 0.6 : 1 }}>{busy ? "Checking" : "Check and rescan"}</button>
        </>
      )}
      {message && <p role="alert" style={{ color: C.red, fontSize: 13, lineHeight: 1.6, margin: "14px 0 0" }}>{message}</p>}
    </section>
  );
}
