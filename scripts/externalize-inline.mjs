// The static build writes two small inline scripts into every page. The site's
// Content-Security-Policy allows no inline script, so each is moved to its own
// file, named by its content. JSON-LD blocks are data and stay where they are.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.argv[2] || "dist");
const pages = fs.readdirSync(DIST, { recursive: true }).filter((f) => f.endsWith(".html"));
let moved = 0;
for (const page of pages) {
  const file = path.join(DIST, page);
  const html = fs.readFileSync(file, "utf8").replace(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g, (whole, attrs = "", body) => {
    if (/\bsrc=/.test(attrs) || /application\/ld\+json/.test(attrs) || !body.trim()) return whole;
    if (attrs.trim()) throw new Error(`${page}: an inline script with attributes needs a decision:${attrs}`);
    const name = `inline-${crypto.createHash("sha256").update(body).digest("hex").slice(0, 16)}.js`;
    fs.writeFileSync(path.join(DIST, "assets", name), body);
    moved++;
    return `<script src="/assets/${name}"></script>`;
  });
  fs.writeFileSync(file, html);
}
if (!pages.length) throw new Error("no pages found");
console.log(`externalize-inline: ${moved} inline scripts moved out of ${pages.length} pages`);
