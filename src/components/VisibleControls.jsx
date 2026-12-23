import { useTranslation } from "react-i18next";
import { actionText } from "../lib/topActions.js";
import { getAiCrawlers, getBotProtection, botProtectionText, getSecurityFindings } from "../lib/findings.js";

const C = { card: "#163824", border: "rgba(237,244,239,0.12)", white: "#F8FAF9", gray: "rgba(237,244,239,0.70)", gold: "#C8A96E", green: "#7BC8A4", amber: "#E0B15A" };
const SEVERITY = { critical: "#F0907F", high: "#E8A06F", medium: "#E0B15A", low: "#A9C4B4" };
const mono = "'Space Mono','SF Mono',monospace";
const card = { background: C.card, border: `1px solid ${C.border}`, padding: 24, borderRadius: 6 };
const heading = { margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: C.gold, fontFamily: "'DM Serif Display',Georgia,serif", textTransform: "uppercase", letterSpacing: 1 };
const note = { margin: "0 0 14px", fontSize: 13, color: C.gray, lineHeight: 1.6 };
const pill = (color) => ({ fontFamily: mono, fontSize: 10, fontWeight: 700, letterSpacing: 0.5, padding: "2px 8px", color, border: `1px solid ${color}55`, borderRadius: 3, whiteSpace: "nowrap" });

export function FindingLabels({ severity, owasp }) {
  return (
    <>
      <span data-severity={severity} style={{ ...pill(SEVERITY[severity]), textTransform: "uppercase" }}>{severity}</span>
      {owasp && <span title={owasp.name} style={pill("#C5D3CA")}>OWASP {owasp.code}</span>}
    </>
  );
}

export function SecurityFindings({ report, scores }) {
  const { t } = useTranslation();
  const findings = getSecurityFindings(report, scores);
  if (!findings.length) return null;
  return (
    <section data-testid="security-findings" style={{ ...card, margin: "20px 0" }}>
      <h3 style={heading}>{t("dashboard.findings.title")}</h3>
      <p style={note}>{t("dashboard.findings.note")}</p>
      <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 14 }}>
        {findings.map((f) => {
          const text = actionText(f, t);
          return (
            <li key={f.key} data-finding={f.key}>
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                <FindingLabels severity={f.severity} owasp={f.owasp} />
                <span style={{ fontSize: 14, fontWeight: 700, color: C.white }}>{text.title}</span>
              </div>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: C.gray, lineHeight: 1.6, overflowWrap: "anywhere" }}>{text.desc}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function VisibleControls({ report }) {
  const { t } = useTranslation();
  const crawlers = getAiCrawlers(report);
  const bots = getBotProtection(report);
  if (!crawlers && !bots) return null;
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 16, marginBottom: 20 }}>
      {crawlers && (
        <section data-testid="ai-crawlers" style={card}>
          <h3 style={heading}>{t("dashboard.crawlers.title")}</h3>
          <p style={note}>{t("dashboard.crawlers.note")}</p>
          {["search", "training"].map((use) => (
            <div key={use} style={{ marginTop: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.white, marginBottom: 4 }}>{t(`dashboard.crawlers.${use}`)}</div>
              {crawlers.filter((c) => c.use === use).map((c) => (
                <div key={c.token} data-crawler={c.token} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderBottom: `1px solid ${C.border}`, fontSize: 13, color: C.gray }}>
                  <span>{c.token} <span style={{ opacity: 0.75 }}>({c.owner})</span></span>
                  <span style={{ fontFamily: mono, fontWeight: 700, color: c.allowed ? C.green : use === "search" ? C.amber : C.white }}>{t(c.allowed ? "dashboard.crawlers.allowed" : "dashboard.crawlers.blocked")}</span>
                </div>
              ))}
            </div>
          ))}
        </section>
      )}
      {bots && (
        <section data-testid="bot-protection" style={card}>
          <h3 style={heading}>{t("dashboard.bots.title")}</h3>
          <p style={note}>{t("dashboard.bots.note")}</p>
          {botProtectionText(bots).map((line) => <p key={line} style={{ margin: "0 0 8px", fontSize: 14, color: C.white, lineHeight: 1.6 }}>{line}</p>)}
        </section>
      )}
    </div>
  );
}
