import TrustPage from "./TrustPage.jsx";

export default function Security() {
  return (
    <TrustPage eyebrow="Trust" title="Security" reviewed="December 2026">
      <p>I run Canopy Guard myself, and I hold it to the same standard I use on client systems. This page covers what the scanner does to a site, how to keep it off yours, and how to tell me when something is wrong.</p>
      <h3>What a scan does</h3>
      <p>A free scan reads the page you enter, its robots.txt, sitemap.xml, llms.txt and security.txt, and public records about the domain. It sends no passwords, no form data and nothing that asks a server to change or delete anything.</p>
      <p>Some checks look for exposed files, open database tables, weak ciphers and risky server settings. Those run only after somebody proves they control the site, with a DNS record or a file. They still only ask and read.</p>
      <h3>What a score does not tell you</h3>
      <p>A scan sees a site from the outside. It says nothing about how a company protects its own systems, trains its people or handles its data. A low score on a marketing site is a list of things to fix on that site.</p>
      <h3>Keeping the scanner off your site</h3>
      <p>Every request it makes to your site calls itself CanopyGuardBot, so you can block that name at your host or firewall. You can also email <a href="mailto:hello@merakislove.com?subject=Canopy%20Guard%20scan%20opt-out" style={{ color: "var(--mid)" }}>hello@merakislove.com</a> with your domain. No site can be scanned more than a few times in 15 minutes, whoever asks.</p>
      <h3>Reporting a security problem</h3>
      <p>Email <a href="mailto:hello@merakislove.com?subject=Canopy%20Guard%20security%20report" style={{ color: "var(--mid)" }}>hello@merakislove.com</a> with what you found and how to repeat it. I aim to answer within three business days. Please give me a fair chance to fix it before you share it, leave other people's data alone, and avoid tests that slow the service down. I will not pursue anyone who reports in good faith and stays inside those lines.</p>
      <h3>Companies that handle data for Canopy Guard</h3>
      <ul>
        <li>Vercel hosts the website and measures page visits</li>
        <li>Railway hosts the scanner and its database</li>
        <li>Notion holds the names, emails and scores of people who ask for a report</li>
        <li>Resend sends report emails, and SendGrid sends Canopy Guard Watch emails</li>
        <li>Anthropic receives public page text when you press the button to generate content</li>
        <li>Google and public domain and certificate registries receive the domain name being scanned</li>
      </ul>
    </TrustPage>
  );
}
