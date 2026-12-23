import { Link } from "react-router-dom";
import "../home.css";

const DM_FONTS =
  "https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&family=Space+Mono:wght@400;700&display=swap";
const CALENDLY = "https://calendly.com/hello-merakislove/new-meeting";

// Shared frame for /security and /ai, matching /privacy.
export default function TrustPage({ eyebrow, title, reviewed, children }) {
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
          <div className="section-eyebrow">{eyebrow}</div>
          <h1 className="section-headline" style={{ fontSize: "2.4rem", marginBottom: 28, color: "var(--forest)" }}>{title}</h1>
          <div className="privacy-block">
            {children}
            <div className="privacy-date">Last reviewed: {reviewed} · Meraki is Love, LLC · Friendswood, Texas</div>
          </div>
        </div>
      </section>
      <footer>
        <div className="footer-inner">
          <div className="footer-bottom" style={{ borderTop: "none", paddingTop: 0 }}>
            <div className="footer-copy">© 2026 Meraki is Love, LLC · Friendswood, Texas · All rights reserved</div>
            <div className="footer-bottom-links">
              <Link to="/">Home</Link>
              <Link to="/privacy">Privacy</Link>
              <Link to="/security">Security</Link>
              <Link to="/ai">AI</Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
