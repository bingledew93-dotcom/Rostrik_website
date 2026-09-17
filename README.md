# rostrik.com.au

Marketing site for **Rostrik — Alarm & Shift Planner**, the roster-aware alarm app
for shift workers.

Plain static HTML, CSS and JavaScript. No build step, no dependencies, no
framework — open `index.html` in a browser and it works.

---

## Contents

```
index.html              Home page
privacy/index.html      Privacy Policy      <- needs your text pasted in
terms/index.html        Terms of Use        <- needs your text pasted in
404.html                Not-found page (GitHub Pages serves this automatically)

home/                   Redirects to /  (old Google Sites home page)
privacy-policy/         Redirects to /privacy/
terms-of-use/           Redirects to /terms/
terms-of-service/       Redirects to /terms/

assets/css/site.css     All styling
assets/js/site.js       Nav, scroll reveal, hero canvas, screen cycling
assets/js/planner.js    The interactive rotation planner in the "Try it" section
assets/fonts/           Manrope, self-hosted (SIL Open Font License in OFL.txt)
assets/img/             Web-optimised images (logo mark, favicons, app screens)
assets/brand/           Original full-size source images, kept for future edits

CNAME                   Custom domain for GitHub Pages
site.webmanifest        PWA manifest / home-screen icons
robots.txt, sitemap.xml SEO
.github/workflows/      Auto-deploy to GitHub Pages on push to main
```

---

## Old Google Sites URLs

The Play Store listing links its privacy policy to
`https://www.rostrik.com.au/home/privacy-policy`. The deploy workflow publishes full copies
of `/privacy/` and `/terms/` at `/home/privacy-policy/` and `/home/terms-of-use/`, so those
old addresses keep showing the real documents. The copies are generated on every deploy, so
only ever edit `privacy/index.html` and `terms/index.html`.

Once the Play Console privacy policy URL has been updated to `https://rostrik.com.au/privacy/`,
the copies can stay as a safety net or be removed from the workflow.

---

## Deploying

Every push to `main` runs `.github/workflows/deploy.yml`, which assembles the public files
into `_site/` (leaving out this README and `assets/brand/`) and publishes them to GitHub Pages.
It can also be run by hand from the **Actions** tab.

GitHub Pages is set to deploy from GitHub Actions, with the custom domain `rostrik.com.au`.

### DNS (VentraIP)

| Action | Type  | Host  | Value                          |
|--------|-------|-------|--------------------------------|
| Add    | A     | `@`   | `185.199.108.153`              |
| Add    | A     | `@`   | `185.199.109.153`              |
| Add    | A     | `@`   | `185.199.110.153`              |
| Add    | A     | `@`   | `185.199.111.153`              |
| Add    | AAAA  | `@`   | `2606:50c0:8000::153`          |
| Add    | AAAA  | `@`   | `2606:50c0:8001::153`          |
| Add    | AAAA  | `@`   | `2606:50c0:8002::153`          |
| Add    | AAAA  | `@`   | `2606:50c0:8003::153`          |
| Change | CNAME | `www` | `bingledew93-dotcom.github.io` (was `ghs.googlehosted.com`) |

**Leave the MX records and the `v=spf1` TXT record alone** — they run the domain's email.
The `google-site-verification` TXT record is harmless; keep it if Google Search Console
uses it.

GitHub's published Pages addresses are in
[GitHub's docs](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
if they ever change. `www.rostrik.com.au` redirects to `rostrik.com.au` automatically.
After DNS propagates, GitHub issues the HTTPS certificate; then tick **Enforce HTTPS** under
**Settings → Pages**.

---

## Working on it locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Use a server rather than opening the file directly — the pages link assets with
absolute paths (`/assets/...`), which only resolve over HTTP.

---

## Common edits

**Add the App Store link when iOS ships.** In `index.html`, find the comment
`When the iOS build is live` and follow it: swap the `<div class="store-badge
store-badge--soon">` for an `<a href="…" class="store-badge" target="_blank"
rel="noopener">`, and delete the `<span class="pill-soon">Soon</span>`. Also update
the "iOS in development" line in the hero badge and the FAQ answer.

**Change a link or social handle.** Social links live in the footer of every page —
`index.html`, `privacy/index.html`, `terms/index.html` and `404.html` each have their
own copy, so update all four. They're also listed in the `sameAs` array of the
JSON-LD block at the top of `index.html`.

**Swap a screenshot.** Drop the new full-size image in `assets/brand/`, then crop the
phone screen to 312 × 683 and save it into `assets/img/screens/`. The crop used for
the current set is `(358, 145) → (670, 828)` out of the 1024 × 1024 originals.

**Update the share image.** `assets/img/og-image.jpg` is what Facebook, X, iMessage etc. show
when someone shares a link. It must be 1200 × 630. The current one is made from
`assets/brand/rostrik-banner.png`, with the dark sky at the top extended slightly to fit that
shape. After changing it, re-scrape the URL in Facebook's Sharing Debugger so its cache updates.

**Adjust the rotation planner.** Patterns are defined in the `PATTERNS` object at the
top of `assets/js/planner.js` — each is a list with one entry per day
(`'day'`, `'arvo'`, `'night'` or `'off'`). Add a pattern there and a matching
`<button class="chip" data-pattern="…">` in the "Try it" section of `index.html`.

**Change the brand colours.** Everything comes from the custom properties in the
`:root` block at the top of `assets/css/site.css`.

---

## Notes

- The Google Play badge is a custom-styled button rather than Google's official
  artwork. If you'd prefer the official badge, download it from the
  [Google Play brand guidelines](https://play.google.com/intl/en_us/badges/) and
  swap it in.
- The site makes no third-party requests, sets no cookies and stores nothing in the
  browser: the font is self-hosted, and there are no forms, embeds, analytics or
  tracking scripts. The **Website privacy notice** at the bottom of `/privacy/` states
  this publicly. Before adding a form, embed, analytics, a CDN-hosted script or font,
  or putting the domain behind Cloudflare's proxy, update that notice and its date.
- The site is dark-only by design, matching the app.
- Animations respect `prefers-reduced-motion`: the hero canvas, screen cycling and
  all reveal transitions switch off for anyone who has that set.
