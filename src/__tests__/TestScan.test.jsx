// @vitest-environment jsdom
// Faults the owner's own test scan turned up.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import i18n from "../i18n.js";
import CanopyGuard, { generatePDF } from "../App.jsx";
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
