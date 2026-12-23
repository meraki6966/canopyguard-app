import TrustPage from "./TrustPage.jsx";

const REPORT = "mailto:hello@merakislove.com?subject=Problem%20with%20Canopy%20Guard%20AI%20content";

export default function Ai() {
  return (
    <TrustPage eyebrow="Trust" title="How Canopy Guard uses AI" reviewed="December 2026">
      <p>One feature uses AI. When your site has no FAQ schema or no meta description, you can press a button and a language model drafts them from the words on your page. Scores, findings and every other fix come from fixed rules that I wrote.</p>
      <h3>The model</h3>
      <p>Claude Haiku 4.5, made by Anthropic.</p>
      <h3>What it receives</h3>
      <p>The public text of the page you scanned: its title, its headings and up to 6,000 characters of copy, along with the domain name. Your name and email address are not sent.</p>
      <h3>What it cannot do</h3>
      <p>It has no tools and no access to your site, to your report or to anyone else's data. It cannot publish anything. It writes a draft, and you decide what to do with it.</p>
      <h3>Its limits</h3>
      <p>It can be wrong. It may state a service, an hour or a price in a way your page does not support. Every draft is labeled as written by a language model. Read each answer before you put it on your site. It works best on pages in English, and I have not tested other languages.</p>
      <h3>Report a problem</h3>
      <p>If a draft is wrong, unfair or harmful, <a href={REPORT} style={{ color: "var(--mid)" }}>email me</a> with the domain and the text. I read these myself and aim to answer within three business days. Each report and what I did about it goes into a log that cannot be edited afterward.</p>
    </TrustPage>
  );
}
