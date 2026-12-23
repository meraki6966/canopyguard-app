import { Link } from "react-router-dom";
import "../home.css";

const DM_FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=Space+Mono:wght@400;700&display=swap";
const CALENDLY = "https://calendly.com/hello-merakislove/new-meeting";

// Standalone /privacy route — full privacy policy on its own page, styled with
// the shared cg-home design system.
export default function Privacy() {
  return (
    <div className="cg-home">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href={DM_FONTS} rel="stylesheet" />

      <nav>
        <Link to="/" className="nav-logo">Canopy <span>Guard</span></Link>
        <div className="nav-right">
          <Link to="/" className="nav-signin">Back to home</Link>
          <a href={CALENDLY} target="_blank" rel="noopener noreferrer" className="btn-gold">Book a Call</a>
        </div>
      </nav>

      <section className="privacy-section">
        <div className="section-inner">
          <div className="section-eyebrow">Legal</div>
          <h1 className="section-headline" style={{ fontSize: "2.4rem", marginBottom: 28, color: "var(--forest)" }}>Privacy Policy</h1>
          <div className="privacy-block">
            <p>Canopy Guard is operated by Adam McClarin, founder of Meraki is Love, LLC (Soulful Tech™), based in Friendswood, Texas. This policy explains what data we collect, how we use it, and what we do not do with it.</p>
            <h3>What we scan</h3>
            <p>When you submit a URL, Canopy Guard reads that page, a few public files such as robots.txt and sitemap.xml, and public records about the domain. We do not log in to anything. If you prove that you own the site, the scan also checks whether files, server settings and Supabase tables that should be private can be reached from outside. It reports what is reachable. It collects no database rows and changes nothing.</p>
            <h3>Report links</h3>
            <p>When you run a scan, we store the results for 90 days so the link to your report keeps working. The stored results describe the public website you scanned. Each link contains a long random code that cannot be guessed. Anyone who has the link can view that report, so share it only with people you want to see it. After 90 days the link stops working and the stored results are deleted.</p>
            <h3>Canopy Guard Watch</h3>
            <p>If you sign up for Watch, we store your name if you give it, your email address, the site you want watched, and whether your subscription is pending, active, or cancelled. While it is active we scan that public site once a week and keep each week's scores and findings for 26 weeks so we can tell you what changed. Weekly emails are sent through SendGrid. To stop Watch, reply to any Watch email. After you cancel we keep the signup record so we know not to scan or bill again; email hello@merakislove.com and we will delete it.</p>
            <h3>What we collect when you download a report</h3>
            <ul>
              <li>Your name and email address</li>
              <li>The domain you submitted for audit</li>
              <li>Your audit scores and findings</li>
            </ul>
            <p>This information is stored in Notion. Your report email and one follow-up a day later are sent through Resend. We delete the record from Notion 12 months after our last contact with you. If we never spoke, that means 12 months after you downloaded the report. You can ask us to delete it sooner at any time by emailing hello@merakislove.com.</p>
            <h3>AI-written content</h3>
            <p>If you press the button to generate FAQ schema or a meta description, the public text of the page you scanned is sent to Anthropic, whose model writes the draft. Your name and email address are not sent. <Link to="/ai">How Canopy Guard uses AI</Link> has the details.</p>
            <h3>Abuse protection</h3>
            <p>To stop people misusing the scanner, we count requests by IP address in memory for up to a day. Our security log keeps a scrambled code in place of the address.</p>
            <h3>Who handles this data for us</h3>
            <p>Vercel and Railway host the site and the scanner. Notion, Resend, SendGrid and Anthropic handle the data described above. The <Link to="/security">security page</Link> lists each one.</p>
            <h3>What we do not do</h3>
            <ul>
              <li>We do not sell your data</li>
              <li>We do not share your information with advertisers</li>
              <li>We do not store passwords, private site content, or payment information</li>
              <li>We do not use cookies for advertising or cross-site tracking</li>
            </ul>
            <h3>Communication</h3>
            <p>If you download a report, you may receive a follow-up from Adam regarding your findings or available services. You can opt out at any time by replying to any email with "unsubscribe."</p>
            <h3>Security</h3>
            <p>We take reasonable precautions to protect the information we collect. Adam holds a CISSP, and the same standard he applies to client systems applies to this data.</p>
            <h3>Contact</h3>
            <p>Questions about this policy? Email <strong>hello@merakislove.com</strong> or <a href={CALENDLY} target="_blank" rel="noopener noreferrer" style={{ color: "var(--mid)" }}>book a call</a>.</p>
            <div className="privacy-date">Last updated: December 2026 · Meraki is Love, LLC · Friendswood, Texas</div>
          </div>
        </div>
      </section>

      <footer>
        <div className="footer-inner">
          <div className="footer-bottom" style={{ borderTop: "none", paddingTop: 0 }}>
            <div className="footer-copy">© 2026 Meraki is Love, LLC · Friendswood, Texas · All rights reserved</div>
            <div className="footer-bottom-links">
              <Link to="/">Home</Link>
              <a href={CALENDLY} target="_blank" rel="noopener noreferrer">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
