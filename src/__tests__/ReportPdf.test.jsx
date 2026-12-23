// @vitest-environment jsdom
import { describe, it, expect } from "vitest";
import i18n from "../i18n.js";
import { generatePDF } from "../App.jsx";
import { lostPoints } from "../lib/reportPdf.js";
import measured from "../lib/__fixtures__/current-engine-measured.json";
import tlsMismatch from "../lib/__fixtures__/tls-mismatch-no-dmarc.json";
import exposedBackups from "../lib/__fixtures__/exposed-backups-no-h1.json";
import legacyUnmeasured from "../lib/__fixtures__/current-engine-unmeasured.json";
import newUnmeasured from "../lib/__fixtures__/new-engine-unmeasured.json";

const t = i18n.t.bind(i18n);
const pdf = (report) => new DOMParser().parseFromString(generatePDF(report, "reader@example.com", t), "text/html");
const actionTitles = (doc) => [...doc.querySelectorAll(".action-box strong")].map((s) => s.textContent);
const scoreVals = (doc) => [...doc.querySelectorAll(".score-val")].map((s) => s.textContent);

describe("generatePDF", () => {
  it("uses the ranked top actions, so fixtures 1, 2 and 3 lead differently", () => {
    const firsts = [measured, tlsMismatch, exposedBackups].map((f) => actionTitles(pdf(f))[0]);
    expect(firsts).toEqual(["Add an llms.txt file to your domain root", "Fix your TLS certificate", "Remove exposed files from your web server"]);
  });

  it("prints the same scores as computeScores, overall first", () => {
    expect(scoreVals(pdf(measured))).toEqual(["65", "81", "51", "58", "71"]);
  });

  it.each([
    ["new-engine-unmeasured (fixture 5)", newUnmeasured],
    ["current-engine-unmeasured (fixture 4)", legacyUnmeasured],
  ])("follows the not-measured rules for %s", (_name, fx) => {
    const doc = pdf(fx);
    const text = doc.body.textContent;
    for (const word of ["NaN", "undefined", "null"]) expect(text).not.toContain(word);
    expect(doc.querySelector(".unmeasured-banner").textContent).toMatch(/^We could not load this page from our scanner, so SEO, AEO, /);
    // SEO, AEO and GEO blocks: N/A, never a number.
    expect(scoreVals(doc).slice(1, 4)).toEqual(["N/A", "N/A", "N/A"]);
    expect(doc.querySelector(".measured-line").textContent).toContain("Not measured: SEO, AEO, GEO");
    // Content risk boxes cannot be claimed secured or critical without the page.
    const blind = [...doc.querySelectorAll(".risk-box")].find((b) => b.textContent.includes("Hard for AI assistants to cite"));
    expect(blind.className).toContain("unmeasured");
    expect(actionTitles(doc).every((title) => !/H1|meta description|llms\.txt|FAQ|Organization/i.test(title))).toBe(true);
  });

  it("marks a security layer the engine returned nothing for as not measured", () => {
    const text = pdf(newUnmeasured).body.textContent;
    expect(text).toContain("TLS / Certificate");
    for (const claim of ["All hashed", "No cookies", "No sensitive files exposed", "No sensitive paths exposed"]) expect(text).not.toContain(claim);
  });
});

describe("the report's layout and claims", () => {
  const css = (doc) => doc.querySelector("style").textContent;
  it("keeps its own margins and colors whatever the print settings", () => {
    const doc = pdf(measured);
    expect(css(doc)).toMatch(/@page \{ size: letter; margin: 0 \}/);
    expect(css(doc)).toContain("print-color-adjust: exact");
    expect(css(doc)).toMatch(/tbody > tr > td \{ padding: 0 52px \}/);
    expect(doc.querySelector("table.sheet > thead .head-space")).toBeTruthy();
    expect(doc.querySelector("table.sheet > tfoot").textContent).toContain(measured.target_domain);
    expect(css(doc)).not.toMatch(/#E53935|text-transform: uppercase/i);
  });
  it("draws a colored ring only for a measured score", () => {
    expect(pdf(measured).querySelectorAll(".rings circle").length).toBe(8);
    const none = [...pdf(newUnmeasured).querySelectorAll(".rings circle")];
    expect(none.length).toBe(4);
    expect(none.every((c) => c.getAttribute("stroke-dasharray") === "3 5")).toBe(true);
  });
  it("shows where points went only when nothing is urgent", () => {
    const clean = structuredClone(measured);
    clean.security_enhanced.http.rationale = ["Small thing (-3)", "Big thing (-8)", "A note with no points"];
    expect(lostPoints([{ title: "HTTP Headers", notes: clean.security_enhanced.http.rationale }]).map((x) => [x.text, x.points])).toEqual([["Big thing", 8], ["Small thing", 3]]);
    expect(pdf(measured).querySelector(".action-box")).toBeTruthy();
    expect(pdf(measured).querySelector(".lost")).toBeNull();
  });
  it("never says no exposed path while another layer lists one", () => {
    const doc = pdf(exposedBackups);
    expect([...doc.querySelectorAll(".risk-box")][2].className).toContain("active-critical");
    expect([...doc.querySelectorAll(".quick div")].find((d) => d.textContent.startsWith("No Exposed Endpoints")).textContent).toContain("No Exposed EndpointsNo");
  });
  it("carries the Meraki is Love logo, drawn in the page", () => {
    const logo = pdf(measured).querySelector(".maker svg");
    expect(logo.getAttribute("aria-label")).toBe("Meraki is Love, Soulful Tech");
    expect(logo.querySelectorAll("path").length).toBe(4);
  });
  it("names every layer that was not measured", () => {
    expect(pdf(newUnmeasured).querySelector(".se-unmeasured").textContent).toContain("TLS / Certificate");
  });
  it("escapes text from the scanned site", () => {
    const r = structuredClone(measured);
    r.target_domain = '<img src=x onerror=alert(1)>.com';
    r.security_enhanced.http.rationale = ["<script>alert(1)</script> (-5)"];
    r.security_enhanced.dns.dkim_selectors_found = ["<b onclick=x>"];
    const doc = pdf(r);
    expect(doc.querySelectorAll("img, script, b[onclick]").length).toBe(0);
  });
});
