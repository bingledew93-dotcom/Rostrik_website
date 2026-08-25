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

privacy-policy/         Redirects to /privacy/  (old Google Sites URLs)
terms-of-use/           Redirects to /terms/
terms-of-service/       Redirects to /terms/

assets/css/site.css     All styling
assets/js/site.js       Nav, scroll reveal, hero canvas, screen cycling
assets/js/planner.js    The interactive rotation planner in the "Try it" section
assets/img/             Web-optimised images (logo mark, favicons, app screens)
assets/brand/           Original full-size source images, kept for future edits

CNAME                   Custom domain for GitHub Pages
site.webmanifest        PWA manifest / home-screen icons
robots.txt, sitemap.xml SEO
.github/workflows/      Auto-deploy to GitHub Pages on push to main
```

---

## Before this goes live

1. **Paste the legal text.** `privacy/index.html` and `terms/index.html` have the
   section headings in place and a `[Paste ... here]` line under each. Replace those
   lines with the text from the current Google Sites site, set the **Last updated**
   date near the top, then delete the orange "For the site owner" box.
2. **Point the domain at GitHub Pages** (see below).
3. **Check the Google Play listing.** Its privacy policy URL should be
   `https://rostrik.com.au/privacy/`.

---

## Deploying

The site deploys automatically. Every push to `main` runs
`.github/workflows/deploy.yml`, which publishes the repository root to GitHub Pages.

**One-time setup:**

1. In the repo, go to **Settings → Pages** and set **Source** to *GitHub Actions*.
2. Under the same page, set the **Custom domain** to `rostrik.com.au` and tick
   **Enforce HTTPS** once the certificate is issued (that can take an hour or so).
3. At your domain registrar, replace the Google Sites DNS records with:

   | Type  | Name  | Value                  |
   |-------|-------|------------------------|
   | A     | `@`   | `185.199.108.153`      |
   | A     | `@`   | `185.199.109.153`      |
   | A     | `@`   | `185.199.110.153`      |
   | A     | `@`   | `185.199.111.153`      |
   | CNAME | `www` | `<username>.github.io.` |

   (Those four A records are GitHub's published Pages addresses. Check
   [GitHub's docs](https://docs.github.com/pages/configuring-a-custom-domain-for-your-github-pages-site)
   if they ever change.)

DNS can take a few hours to propagate. Until it does, the site is reachable at the
`github.io` URL shown in the Actions run summary.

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
- The site is dark-only by design, matching the app.
- Animations respect `prefers-reduced-motion`: the hero canvas, screen cycling and
  all reveal transitions switch off for anyone who has that set.
