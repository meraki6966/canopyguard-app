// @vitest-environment jsdom
// Faults the owner's own test scan turned up.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import i18n from "../i18n.js";
import CanopyGuard, { generatePDF } from "../App.jsx";
import { rankActions } from "../lib/topActions.js";
import measured from "../lib/__fixtures__/current-engine-measured.json";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const copy = (change) => { const r = structuredClone(measured); change(r); return r; };
const show = (r) => { vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: false, status: 503, json: async () => ({}) }); return render(<CanopyGuard initialReport={r} />).container; };
const boxes = (r) => [...new DOMParser().parseFromString(generatePDF(r, "a@example.com", i18n.t.bind(i18n)), "text/html").querySelectorAll(".risk-box")];

describe("the owner's test scan", () => {
  it("never describes a problem in a box marked secured", () => {
    const r = copy((x) => {
      x.security_roots.application_security.exposed_endpoints = [];
      x.security_roots.application_security.missing_secure_headers = [];
      x.security_roots.tls.valid = true; x.security_roots.tls.hsts = true;
      x.visibility_canopy.geo_branch.llms_txt_status = "PRESENT_ROOT";
      x.visibility_canopy.aeo_branch.schema_validation.has_faq_json_ld = true;
      x.visibility_canopy.aeo_branch.schema_validation.has_any_json_ld = true;
      x.security_roots.ai_crawl_risk.robots_policy = "BALANCED";
    });
    const secured = boxes(r).filter((b) => b.classList.contains("secured"));
    expect(secured.length).toBe(4);
    for (const b of secured) expect(b.querySelector(".risk-desc").textContent).not.toMatch(/missing|leaves the site open|without linking|pdf\.risks/i);
  });
  it("has wording for every box in every state", () => {
    for (const k of ["traffic_leak", "blind_assistants", "exposed_endpoints", "foundation_crack"]) for (const s of ["desc", "ok", "unmeasured"]) expect(i18n.exists(`pdf.risks.${k}_${s}`)).toBe(true);
    const exposed = boxes(copy((x) => { x.security_roots.application_security.exposed_endpoints = ["/.env"]; }))[2];
    expect(exposed.textContent).toContain("answered a request from the public web");
  });
  it("calls missing headers what they are, and names the ones that are missing", () => {
    const box = (change) => boxes(copy((x) => { x.security_roots.tls.valid = true; x.security_roots.application_security.missing_secure_headers = []; change(x); }))[3];
    const headers = box((x) => { x.security_roots.application_security.missing_secure_headers = ["Content-Security-Policy", "Strict-Transport-Security", "Permissions-Policy"]; });
    expect(headers.classList.contains("active-warning")).toBe(true);
    expect(headers.textContent).toContain("Content-Security-Policy, Strict-Transport-Security.");
    expect(headers.textContent).not.toMatch(/critical|X-Frame-Options|TLS|\{\{/i);
    expect(box((x) => { x.security_roots.application_security.missing_secure_headers = ["Permissions-Policy"]; }).classList.contains("secured")).toBe(true);
    const cert = box((x) => { x.security_roots.tls.valid = false; });
    expect(cert.classList.contains("active-critical")).toBe(true);
    expect(cert.textContent).toContain("do not accept this site's certificate");
  });
  it("says not measured, and lists no fix, when the engine could not read a record", () => {
    const r = copy((x) => {
      Object.assign(x.security_enhanced.dns, { spf_present: null, spf_policy: null, dmarc_present: null, dmarc_policy: null, caa_present: null });
      Object.assign(x.security_enhanced.domain_email, { spf: { present: null, raw: null, mechanisms: [], all_qualifier: null, all_strength: null }, dmarc: { present: null, raw: null, policy: null } });
    });
    const doc = new DOMParser().parseFromString(generatePDF(r, "a@example.com", i18n.t.bind(i18n)), "text/html");
    const rows = [...doc.querySelectorAll(".se-row")].filter((e) => /^(SPF|DMARC|CAA)/.test(e.textContent)).map((e) => e.textContent);
    expect(rows.length).toBeGreaterThanOrEqual(5);
    for (const row of rows) expect(row).toContain("Not measured");
    expect(rankActions(r).map((a) => a.key).filter((k) => ["spf", "dmarc", "caa"].includes(k))).toEqual([]);
  });
  it("names the registered domain for mail records, and leaves a healthy short certificate alone", () => {
    const r = copy((x) => {
      x.target_domain = "www.example.com"; x.security_enhanced.dns.mail_domain = "example.com";
      x.security_enhanced.domain_email.dmarc = { present: false, raw: null, policy: "absent" };
      Object.assign(x.security_enhanced.tls, { cert_expiry_days: 4, cert_expiry_status: "healthy" });
    });
    const actions = rankActions(r);
    expect(actions.find((a) => a.key === "dmarc").params.domain).toBe("example.com");
    expect(actions.some((a) => a.key === "cert_expiring")).toBe(false);
  });
  it("opens every finding on a layer card", () => {
    const text = show(copy((x) => { x.security_enhanced.http.rationale = ["one", "two", "three", "fourth finding", "fifth finding"]; }));
    const more = [...text.querySelectorAll("details")].find((d) => d.textContent.includes("fourth finding"));
    expect(more.querySelector("summary").textContent).toBe("2 more findings");
    expect(more.textContent).toContain("fifth finding");
  });
  it("says 1 click and 2 clicks", () => {
    for (const [n, words] of [[1, "1 click"], [2, "2 clicks"]]) {
      const c = show(copy((x) => { x.visibility_canopy.seo_branch.internal_linking_depth = n; }));
      expect(c.querySelector('[data-row="link_depth"]').textContent).toBe(`Link Depth${words}`);
      cleanup();
    }
  });
});
