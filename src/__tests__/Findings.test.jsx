// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import i18n from "../i18n.js";
import CanopyGuard, { generatePDF } from "../App.jsx";
import { LABELS, OWASP, SEVERITIES, getSecurityFindings, labelFor } from "../lib/findings.js";
import fs from "node:fs";
import exposed from "../lib/__fixtures__/exposed-backups-no-h1.json";
import measured from "../lib/__fixtures__/current-engine-measured.json";
import unmeasured from "../lib/__fixtures__/new-engine-unmeasured.json";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const quiet = () => vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
const CRAWLERS = [
  { token: "OAI-SearchBot", owner: "ChatGPT search", use: "search", allowed: false },
  { token: "GPTBot", owner: "OpenAI", use: "training", allowed: true },
];
const withNew = (bots = { services: [], blocked_scan: false }) => {
  const r = structuredClone(measured);
  r.security_roots.ai_crawl_risk.ai_crawlers = CRAWLERS;
  r.security_roots.application_security.bot_protection = bots;
  return r;
};
const pdfText = (r) => new DOMParser().parseFromString(generatePDF(r, "a@example.com", i18n.t.bind(i18n)), "text/html").body.textContent;

describe("severity and OWASP labels", () => {
  it("every security action has a label", () => {
    const src = fs.readFileSync(`${import.meta.dirname}/../lib/topActions.js`, "utf8");
    const keys = [...src.matchAll(/key: "(\w+)", tier: \d, category: "security"/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(12);
    expect(keys.filter((k) => !labelFor(k))).toEqual([]);
  });
  it("uses only known severities and categories", () => {
    for (const [severity, code] of Object.values(LABELS)) {
      expect(SEVERITIES).toContain(severity);
      expect(code === null || code in OWASP).toBe(true);
    }
  });
  it("gives email and DNS findings no OWASP category", () => {
    for (const k of ["dmarc", "spf", "caa", "blocklisted"]) expect(labelFor(k).owasp).toBeNull();
    expect(labelFor("toString")).toBeNull();
  });
  it("lists the most serious first, and only security", () => {
    const f = getSecurityFindings(exposed);
    expect(f[0].key).toBe("exposed_files");
    expect(f[0].owasp.code).toBe("A01:2025");
    const order = f.map((x) => SEVERITIES.indexOf(x.severity));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(f.every((x) => x.category === "security")).toBe(true);
  });
  it("shows in the report and the PDF, without claiming an OWASP test", () => {
    quiet();
    render(<CanopyGuard initialReport={exposed} />);
    const card = screen.getByTestId("security-findings");
    expect(within(card).getByText("OWASP A01:2025")).toBeTruthy();
    expect(card.textContent).toContain("do not mean a full OWASP test was run");
    expect(pdfText(exposed)).toContain("OWASP A01:2025 Broken Access Control");
  });
});

describe("AI crawlers and bot protection", () => {
  it("shows each crawler and says when nothing is visible, without failing the site", () => {
    quiet();
    const r = withNew();
    const { container } = render(<CanopyGuard initialReport={r} />);
    expect(container.querySelector('[data-crawler="OAI-SearchBot"]').textContent).toContain("Blocked");
    expect(container.querySelector('[data-crawler="GPTBot"]').textContent).toContain("Allowed");
    const bots = screen.getByTestId("bot-protection").textContent;
    expect(bots).toContain("None visible from outside");
    expect(bots).not.toMatch(/fail:|vulnerable|unprotected/i);
    expect(pdfText(r)).toContain("OAI-SearchBot: Blocked");
  });
  it("does not call a CDN bot protection", () => {
    const text = pdfText(withNew({ services: [{ name: "Cloudflare", kind: "firewall", evidence: "header cf-ray" }], blocked_scan: false }));
    expect(text).toContain("Firewall or CDN in front: Cloudflare. We cannot see how it is set up.");
    expect(text).not.toContain("Bot protection: Cloudflare");
  });
  it("stays out of reports that did not measure them", () => {
    quiet();
    for (const r of [measured, unmeasured]) {
      render(<CanopyGuard initialReport={r} />);
      expect(screen.queryByTestId("ai-crawlers")).toBeNull();
      expect(screen.queryByTestId("bot-protection")).toBeNull();
      cleanup();
    }
  });
});
