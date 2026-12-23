import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "../../..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const files = (dir) => fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map((f) => path.join(dir, f)).filter((f) => /\.(jsx?|tsx?|json|txt|html)$/.test(f) && !/__/.test(f));

describe("what the site says about a scan", () => {
  const all = ["index.html", ...files("src"), ...files("public")];
  it.each([/every check is passive/i, /all checks are passive/i, /same (data|information) any search engine/i, /zero impact/i, /do(es)? not touch your server/i])("no page claims %s", (claim) => {
    expect(all.filter((f) => claim.test(read(f)))).toEqual([]);
  });
});
describe("headers", () => {
  const csp = (f) => read(f).match(/default-src[^"]*/)[0];
  it("allow no inline or evaluated script", () => {
    const scripts = csp("vercel.json").match(/script-src ([^;]*)/)[1];
    expect(scripts).toBe("'self'");
  });
  it("are the same in both server configs", () => expect(csp("serve.json")).toBe(csp("vercel.json")));
  it("the build moves inline scripts out", () => expect(JSON.parse(read("package.json")).scripts.build).toMatch(/externalize-inline/));
});
describe("security.txt", () => {
  const txt = read("public/.well-known/security.txt");
  it("has a contact and a policy", () => { expect(txt).toMatch(/^Contact: mailto:/m); expect(txt).toMatch(/^Policy: https:\/\/thecanopyguard\.com\/security$/m); });
  it("has more than 30 days left", () => expect(Date.parse(txt.match(/^Expires: (.*)$/m)[1]) - Date.now()).toBeGreaterThan(30 * 864e5));
});
