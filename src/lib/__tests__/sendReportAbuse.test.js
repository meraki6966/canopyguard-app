import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import handler, { buildReportEmail, cleanTarget, isEmail } from "../../../api/send-report.js";

// The email route used the way an abuser would. The engine and Resend are
// stand-ins that record what reaches them.
let engineSays, mails, asked, n = 0;
beforeEach(() => {
  engineSays = () => Response.json({ allowed: true });
  mails = []; asked = [];
  vi.stubEnv("RESEND_API_KEY", "fake");
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (u, o) => {
    if (String(u).includes("resend.com")) { mails.push(JSON.parse(o.body)); return Response.json({ id: "1" }); }
    asked.push([String(u), JSON.parse(o.body)]); return engineSays();
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const good = { email: "pat@example.com", name: "Pat Lee", domain: "example.com", token: "t", scores: { overall: 80 } };
async function call(body, headers = { origin: "https://thecanopyguard.com" }) {
  const out = { headers: {} };
  const res = { setHeader: (k, v) => { out.headers[k] = v; }, status(s) { out.status = s; return this; }, json(j) { out.body = j; return this; } };
  await handler({ method: "POST", headers: { "x-forwarded-for": `10.0.0.${++n}`, ...headers }, body }, res);
  return out;
}

describe("api/send-report", () => {
  it("sends when the engine allows the token, for the same email and site", async () => {
    expect((await call(good)).status).toBe(200);
    expect(asked[0][0]).toMatch(/\/api\/canopyguard\/report-email\/authorise$/);
    expect(asked[0][1]).toEqual({ email: "pat@example.com", domain: "example.com", token: "t" });
    expect(mails.map((m) => m.to)).toEqual([["pat@example.com"], ["pat@example.com"]]);
  });
  it("sends nothing on a forged Origin alone", async () => {
    engineSays = () => Response.json({ allowed: false }, { status: 401 });
    expect((await call({ ...good, token: undefined })).status).toBe(403);
    expect(mails).toEqual([]);
  });
  it("sends nothing when the engine cannot be asked", async () => {
    engineSays = () => { throw new Error("down"); };
    expect((await call(good)).status).toBe(503);
    engineSays = () => new Response("{}", { status: 200 });
    expect((await call(good)).status).toBe(403);
    expect(mails).toEqual([]);
  });
  it("refuses anything that is not one plain address or one web address", async () => {
    for (const email of ["a@b", "a@b.com, c@d.com", "a@b.com\nBcc: x@y.com", "X <a@b.com>", { a: 1 }]) {
      expect(isEmail(email)).toBe(false);
      expect((await call({ ...good, email })).status).toBe(400);
    }
    for (const domain of ["ACTION REQUIRED", "you have won http://evil.example", "a@evil.example", "localhost", "<b>x</b>.com", 7]) {
      expect(cleanTarget(domain)).toBe(null);
      expect((await call({ ...good, domain })).status).toBe(400);
    }
    expect(cleanTarget("https://Example.com/About/")).toBe("example.com/About");
    expect(mails).toEqual([]);
    expect(asked).toEqual([]);
  });
  it("leaves a name out when it is not a name", () => {
    const text = (name) => buildReportEmail({ name, domain: "example.com", scores: {}, reportUrl: "https://x" }).text.split("\n")[0];
    expect(text("Zoë O'Neil")).toBe("Hi Zoë,");
    for (const name of ["evil.example/pay", "<a", "https://x.y", "x".repeat(60)]) expect(text(name)).toBe("Hi,");
  });
  it("keeps the mail provider's answer out of the response", async () => {
    vi.stubGlobal("fetch", async (u) => (String(u).includes("resend.com") ? Response.json({ name: "x", message: "INTERNAL DETAIL" }, { status: 422 }) : Response.json({ allowed: true })));
    const r = await call(good);
    expect(r.status).toBe(502);
    expect(JSON.stringify(r.body)).not.toContain("INTERNAL");
  });
});
