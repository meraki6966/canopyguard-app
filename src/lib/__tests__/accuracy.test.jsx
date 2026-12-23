// @vitest-environment jsdom
// Claims the report once made without having checked them.
import { describe, expect, it } from "vitest";
import i18n from "../../i18n.js";
import { generatePDF } from "../../App.jsx";
import { getChecks, getRows } from "../checks.js";
import measured from "../__fixtures__/current-engine-measured.json";
import en from "../../locales/en.json";

const copy = (change) => { const r = structuredClone(measured); change(r); return r; };
const row = (r, key) => getRows(r).find((x) => x.key === key);
const pdf = (r) => new DOMParser().parseFromString(generatePDF(r, "a@example.com", i18n.t.bind(i18n)), "text/html");
const box = (doc, title) => [...doc.querySelectorAll(".risk-box")].find((b) => b.querySelector(".risk-title").textContent === title);

describe("the report claims only what was checked", () => {
  it("does not count a server name as a vulnerability", () => {
    const r = copy((x) => {
      x.security_roots.application_security.vulnerabilities = [{ cve_id: "INFO-004", severity: "LOW", description: "Server header discloses software: LiteSpeed" }];
      x.security_enhanced.html.vulnerable_libraries = [];
    });
    expect(row(r, "vulnerable_libs").value).toBe(0);
    expect(getRows(r).some((x) => /CVE/.test(x.label))).toBe(false);
    r.security_enhanced.html.vulnerable_libraries = [{ lib: "jQuery", version: "1.9.0", cve: "CVE-2020-11022" }];
    expect(row(r, "vulnerable_libs").value).toBe(1);
  });

  it("reports robots.txt lines as facts, never as a pass or a fail", () => {
    const r = copy((x) => { x.security_roots.ai_crawl_risk.rate_limiting_active = false; x.security_roots.ai_crawl_risk.spoofed_agent_vulnerability = true; });
    expect([row(r, "ai_bot_rules"), row(r, "crawl_delay")].map((x) => [x.kind, x.value])).toEqual([["metric", "None"], ["metric", "None"]]);
    expect(getChecks(r).filter((c) => /spoof|rate/i.test(c.label + c.key))).toEqual([]);
  });

  it("raises the exposed-paths risk only for an exposed path", () => {
    const title = en.pdf.risks.exposed_endpoints_title;
    const at = (eps) => box(pdf(copy((x) => { x.security_roots.ai_crawl_risk.rate_limiting_active = false; x.security_roots.application_security.exposed_endpoints = eps; })), title).className;
    expect(at([])).toContain("secured");
    expect(at(null)).toContain("unmeasured");
    expect(at(["/.env"])).toContain("active-critical");
  });

  it("shows no market share, certified audit or missing-certificate claim", () => {
    const r = copy((x) => { x.security_enhanced.footprint = { ...x.security_enhanced.footprint, certificate_transparency: { checked: false, present: false, logged_certificates: 0, note: null } }; });
    const text = pdf(r).body.textContent + JSON.stringify(getRows(r)) + JSON.stringify(en);
    expect(text).not.toMatch(/market share|certified audit|weak rate limits|Not configured/i);
  });
});
