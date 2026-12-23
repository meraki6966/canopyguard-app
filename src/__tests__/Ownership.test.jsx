// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "../i18n.js";
import CanopyGuard from "../App.jsx";
import { OwnershipPanel } from "../components/OwnershipPanel";
import { savedVerification, saveVerification, siteOf } from "../lib/ownership";
import fixture from "../lib/__fixtures__/current-engine-measured.json";

const V = { token: "tok", host: "example.com", expires_at: new Date(Date.now() + 1e7).toISOString(), dns: { type: "TXT", name: "_canopyguard.example.com", value: "canopy-guard-verify=abc" }, file: { url: "https://example.com/.well-known/canopy-guard.txt", content: "canopy-guard-verify=abc" } };
beforeEach(() => window.localStorage.clear());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.history.replaceState({}, "", "/"); });
const answers = (map) => { const calls = []; vi.stubGlobal("fetch", async (u, o) => { const path = new URL(u, "https://x").pathname; calls.push([path, JSON.parse(o.body)]); return map[path](); }); return calls; };

describe("ownership panel", () => {
  it("shows the code to publish, then rescans with the token once it is found", async () => {
    let live = false;
    const calls = answers({ "/api/verify/start": () => Response.json(V), "/api/verify/check": () => Response.json({ verified: live }) });
    const onVerified = vi.fn();
    render(<OwnershipPanel domain="www.example.com/about" onVerified={onVerified} />);
    fireEvent.click(screen.getByText("Prove I own this site"));
    await screen.findByText("_canopyguard.example.com");
    expect(screen.queryByText("tok")).toBe(null);
    fireEvent.click(screen.getByText("Check and rescan"));
    await screen.findByRole("alert");
    expect(onVerified).not.toHaveBeenCalled();
    live = true;
    fireEvent.click(screen.getByText("Check and rescan"));
    await vi.waitFor(() => expect(onVerified).toHaveBeenCalledWith("tok"));
    expect(calls.at(-1)).toEqual(["/api/verify/check", { domain: "www.example.com/about", token: "tok" }]);
  });
  it("keeps the code between visits until it expires", () => {
    saveVerification("example.com", V);
    expect(savedVerification("https://www.Example.com/x")?.token).toBe("tok");
    expect(savedVerification("other.com")).toBe(null);
    saveVerification("old.com", { ...V, expires_at: "2020-01-01T00:00:00Z" });
    expect(savedVerification("old.com")).toBe(null);
    expect(siteOf("https://www.a.com:8080/p?q")).toBe("a.com");
  });
  it("survives storage that throws", () => {
    vi.stubGlobal("localStorage", { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } });
    expect(() => saveVerification("example.com", V)).not.toThrow();
  });
});

describe("report view", () => {
  const unverified = { ...fixture, ownership: { verified: false, checks_not_run: [] }, security_enhanced: { ...fixture.security_enhanced, paths: null, sensitive_files: null, supabase_exposure: null, footprint: { ...fixture.security_enhanced?.footprint, tls_ciphers: null }, http: { ...fixture.security_enhanced?.http, cors_wildcard: null, cors_credentialed_wildcard: null, dangerous_methods: null } } };
  it("offers the deeper checks on a scan just run, and shows skipped layers as not measured", async () => {
    window.history.replaceState({}, "", "/?domain=example.com");
    answers({ "/api/scan": () => Response.json({ ...unverified, share: null }) });
    const { container } = render(<MemoryRouter><CanopyGuard /></MemoryRouter>);
    await screen.findByTestId("ownership-panel", {}, { timeout: 4000 });
    for (const layer of ["Path Exposure", "Sensitive Files", "Supabase Exposure"]) expect(container.querySelector(`[data-layer-unmeasured="${layer}"]`)).not.toBe(null);
  });
  it("does not offer them on a shared report", () => {
    render(<MemoryRouter><CanopyGuard initialReport={unverified} /></MemoryRouter>);
    expect(screen.queryByTestId("ownership-panel")).toBe(null);
  });
});
