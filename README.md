# Canopy Guard app

The website and report view for [Canopy Guard](https://thecanopyguard.com): React and Vite, prerendered to static pages, on Vercel. The scanner itself is a separate private service.

```
npm ci
npm run dev      # local site
npm test         # tests
npm run build    # static pages in dist/
```

Node 22. The build moves inline scripts into files because the site's Content-Security-Policy allows none.

`api/send-report.js` is the one server function. It sends a report email only after the engine confirms the token it issued for that address and site.

Environment variables, set in Vercel and never committed: `RESEND_API_KEY`, and optionally `RESEND_REPORTS_FROM`, `RESEND_FOLLOWUP_FROM`, `RESEND_REPLY_TO`, `CALENDLY_URL`, `SITE_URL`, `ENGINE_URL`, `VITE_API_URL`.

Security reports: see [SECURITY.md](SECURITY.md).
