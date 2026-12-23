// The look of the PDF report. generatePDF in App.jsx decides what it says.
//
// The page margin is zero and the space around the text comes from a table
// whose head and foot repeat on every sheet. A browser set to print without
// margins used to run the text off the paper. Colors are forced to print, and
// nothing depends on a background to be readable, because some printers still
// drop them.

const FONTS = "https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap";

export const scoreInk = (v) => (v >= 70 ? "#1F6B50" : v >= 40 ? "#8A5A0B" : "#A8321F");

// A tree's rings, one per category, outermost first. The colored length of a
// ring is its score. A dashed ring was not measured.
export function ringsSvg(values) {
  const rings = values.map((v, i) => {
    const r = 92 - i * 13;
    const around = 2 * Math.PI * r;
    if (typeof v !== "number") return `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#9FB3A7" stroke-width="1.5" stroke-dasharray="3 5"/>`;
    return `<circle cx="100" cy="100" r="${r}" fill="none" stroke="#DCE6E0" stroke-width="8"/><circle cx="100" cy="100" r="${r}" fill="none" stroke="${scoreInk(v)}" stroke-width="8" stroke-dasharray="${(around * Math.min(100, Math.max(0, v)) / 100).toFixed(1)} ${around.toFixed(1)}" transform="rotate(-90 100 100)"/>`;
  }).join("");
  return `<svg class="rings" viewBox="0 0 200 200" aria-hidden="true">${rings}</svg>`;
}

// Every note that took points off a security layer, largest first.
export function lostPoints(layers) {
  return layers
    .flatMap(({ title, notes }) => (notes || []).map((n) => ({ title, m: /^(.*?)\s*\(-(\d+)\)$/.exec(String(n ?? "")) })))
    .filter((x) => x.m)
    .map((x) => ({ title: x.title, text: x.m[1], points: Number(x.m[2]) }))
    .sort((a, b) => b.points - a.points);
}

const CSS = `
@page { size: letter; margin: 0 }
* { margin: 0; padding: 0; box-sizing: border-box }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact }
body { font-family: 'DM Sans', 'Helvetica Neue', Arial, sans-serif; color: #1C2B23; background: #fff; font-size: 10.5pt; line-height: 1.5 }
h1, h2 { font-family: 'DM Serif Display', Georgia, serif; font-weight: 400 }
.cover { background: #0F2A1C; color: #fff; padding: 34px 52px 30px; border-bottom: 5px solid #C8A96E }
.cover .brand { font-size: 11pt; font-weight: 700; color: #E3CB9A }
.cover h1 { font-size: 31pt; line-height: 1.12; margin-top: 16px; overflow-wrap: anywhere }
.cover p { font-size: 10pt; color: #D5E1DA; margin-top: 8px }
table.sheet { width: 100%; border-collapse: collapse; table-layout: fixed }
table.sheet > tbody > tr > td { padding: 0 52px }
.head-space { height: 30px }
.foot td { height: 46px; padding: 0 52px; vertical-align: middle; font-size: 8.5pt; color: #53665B }
.foot div { display: flex; justify-content: space-between; border-top: 1px solid #C9D6CE; padding-top: 7px }
section { margin-bottom: 22px }
h2 { font-size: 17pt; line-height: 1.2; color: #0F2A1C; margin-bottom: 9px; break-after: avoid }
.lead { color: #42564A; margin-bottom: 10px; max-width: 66ch; break-after: avoid }
.keep { break-inside: avoid }

.overview { display: grid; grid-template-columns: 214px 1fr; gap: 34px; align-items: center }
.ring-box { position: relative; width: 214px; height: 214px }
.rings { width: 100%; height: 100% }
.ring-center { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center }
.ring-center .score-val { font-family: 'DM Serif Display', Georgia, serif; font-size: 27pt; line-height: 1 }
.ring-center .score-label { font-size: 7.5pt; color: #42564A }
.verdict { font-family: 'DM Serif Display', Georgia, serif; font-size: 16pt; line-height: 1.25; color: #0F2A1C; margin-bottom: 10px }
.score-row { display: grid; grid-template-columns: 1fr auto; align-items: baseline; padding: 6px 0; border-bottom: 1px solid #DCE6E0 }
.score-row .score-val { font-size: 14pt; font-weight: 700 }
.measured-line { font-size: 8.5pt; color: #53665B; margin-top: 7px }
.unmeasured-banner { border-left: 4px solid #C8A96E; background: #FAF5E9; padding: 11px 15px; margin-bottom: 20px }

.action-box { display: grid; grid-template-columns: 30px 1fr; padding: 11px 0; border-bottom: 1px solid #DCE6E0; break-inside: avoid }
.action-num { font-family: 'DM Serif Display', Georgia, serif; font-size: 17pt; line-height: 1.1; color: #8A6A2C }
.action-box p, .finding p { color: #42564A; font-size: 10pt }
.lost { display: grid; grid-template-columns: 1fr auto; gap: 16px; padding: 7px 0; border-bottom: 1px solid #DCE6E0; break-inside: avoid }
.lost small { display: block; font-size: 8.5pt; color: #53665B }
.lost b { white-space: nowrap; color: #8A5A0B }
.finding { padding: 9px 0; border-bottom: 1px solid #DCE6E0; break-inside: avoid }
.finding-tag { font-size: 8.5pt; color: #53665B; margin-left: 6px }
.sev { font-weight: 700 }
.sev-critical, .sev-high { color: #A8321F } .sev-medium { color: #8A5A0B } .sev-low { color: #42564A }

.quick { display: grid; grid-template-columns: 1fr 1fr; column-gap: 34px }
.quick div { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #DCE6E0 }
.pass { color: #1F6B50; font-weight: 700 } .fail { color: #A8321F; font-weight: 700 } .nm { color: #53665B }

.risks { display: grid; grid-template-columns: 1fr 1fr; gap: 14px }
.risk-box { border: 1px solid #C9D6CE; border-top: 4px solid #1F6B50; padding: 12px 15px 14px; break-inside: avoid }
.risk-box.active-critical { border-top-color: #A8321F } .risk-box.active-warning { border-top-color: #C08A24 } .risk-box.unmeasured { border-top-color: #9FB3A7 }
.risk-title { font-weight: 700; font-size: 11pt; display: block }
.risk-badge { font-weight: 700; font-size: 9pt; color: #1F6B50 }
.risk-badge.critical { color: #A8321F } .risk-badge.warning { color: #8A5A0B } .risk-badge.unmeasured { color: #53665B }
.risk-desc { font-size: 9.5pt; color: #42564A; margin-top: 4px }
.insight { padding: 9px 0; border-bottom: 1px solid #DCE6E0; break-inside: avoid }
.insight-body { font-size: 10pt; color: #42564A }

.crawl-cols { display: grid; grid-template-columns: 1fr 1fr; column-gap: 34px }
.crawl-use { font-weight: 700; margin-top: 8px }
.crawl { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px solid #DCE6E0; font-size: 9.5pt }

.se-card { display: grid; grid-template-columns: 138px 1fr; gap: 22px; padding: 10px 0; border-top: 1px solid #C9D6CE; break-inside: avoid }
.se-card-title { font-weight: 700; line-height: 1.3 }
.se-score { font-family: 'DM Serif Display', Georgia, serif; font-size: 18pt; line-height: 1.2; margin-top: 2px }
.se-bar { background: #DCE6E0; height: 5px; margin-top: 3px }
.se-bar-fill { height: 100% }
.se-rows { display: grid; grid-template-columns: 1fr 1fr; column-gap: 24px }
.se-row { display: flex; justify-content: space-between; gap: 10px; font-size: 9.5pt; padding: 2px 0 }
.se-row-label { color: #53665B }
.se-row-val { font-weight: 500; text-align: right; overflow-wrap: anywhere }
.mitre-tag { display: block; font-size: 8pt; font-weight: 400; color: #53665B }
.se-notes { margin-top: 5px; font-size: 9pt; color: #42564A; padding-left: 14px }
.se-unmeasured { border-top: 1px solid #C9D6CE; padding-top: 11px; font-size: 9.5pt; color: #42564A }
.se-xref { border-left: 4px solid #C08A24; padding: 7px 13px; margin-bottom: 9px; break-inside: avoid }
.se-xref.critical, .se-xref.high { border-left-color: #A8321F }
.se-xref-sev { font-weight: 700 }

.cta { background: #0F2A1C; color: #fff; padding: 18px 24px; break-inside: avoid; display: grid; grid-template-columns: 1fr auto; gap: 28px; align-items: center }
.cta h2 { color: #fff; margin-bottom: 4px }
.cta p { color: #D5E1DA }
.cta a { display: block; text-align: center; background: #C8A96E; color: #0F2A1C; font-weight: 700; padding: 9px 20px; text-decoration: none }
.maker { display: grid; grid-template-columns: 172px 1fr; gap: 24px; align-items: center; padding: 14px 0 10px; break-inside: avoid; font-size: 8.5pt; color: #53665B }
.meraki { display: block; width: 100%; height: auto }
.cta small { display: block; margin-top: 6px; font-size: 8.5pt; color: #D5E1DA }
`;

// title, foot and body are HTML the caller has already escaped.
export const reportShell = ({ title, cover, foot, body }) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${title}</title>
<link rel="stylesheet" href="${FONTS}">
<style>${CSS}</style></head><body>
<div class="cover">${cover}</div>
<table class="sheet" role="presentation">
<thead><tr><td class="head-space"></td></tr></thead>
<tfoot><tr class="foot"><td><div>${foot}</div></td></tr></tfoot>
<tbody><tr><td>${body}</td></tr></tbody>
</table>
</body></html>`;

// Prints once the lettering has loaded, or after three seconds without it.
export function printWhenReady(w) {
  let done = false;
  const go = () => { if (!done) { done = true; w.print(); } };
  setTimeout(go, 3000);
  const settle = () => { const f = w.document.fonts; (f ? f.ready : Promise.resolve()).then(() => setTimeout(go, 100), go); };
  if (w.document.readyState === "complete") settle(); else w.addEventListener("load", settle);
}
