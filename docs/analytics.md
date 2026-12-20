# Analytics

## What is collected, and what is deliberately not

Two different things, kept separate on purpose, because they are not the same
sensitivity:

| | Where it goes | Why it is treated this way |
|---|---|---|
| **Traffic** — page views, referrer, country, page-speed timings | Cloudflare Web Analytics | Aggregate and low-sensitivity. Knowing "40 people visited" tells you nothing about a person. |
| **Learning behaviour** — words seen, accuracy, streak, level, settings | **Nowhere. Stays on the device.** | A learning profile is close to personal data. Sending it to a third party is categorically different from counting a page view. |

The behavioural data already exists locally — `crosslex:exercise_log` and the
other `crosslex:*` keys (see `docs/session-loop.md`). Nothing ships it
anywhere, and the privacy notice says so.

## Why Cloudflare Web Analytics

Plausible was removed in #175 because the free trial expired, not for any
privacy reason, so paid-with-a-trial is the failure mode to avoid repeating.

| Requirement | How it is met |
|---|---|
| Free with no usage cap | Cloudflare states "Available on all plans", no quota documented |
| Works on GitHub Pages | Beacon script only — needs no DNS change and no proxy, which matters because **GitHub Pages gives no access logs**, ruling out server-side log analysis entirely |
| No cookie banner | Sets no cookie and writes nothing to the device, so TDDDG § 25 is not engaged. IP processing is covered in the privacy notice under legitimate interest |
| Cheap exit | **The deciding factor.** One `<script>` tag. If it ever goes paid, removal is a one-line revert plus a privacy-notice edit — no data migration, no self-hosted database, no SDK threaded through the app |

Do **not** build anything on top of it that assumes permanence. "Free forever"
is not a promise anyone can make; the mitigation is that walking away costs
nothing, not that it will never happen.

**Known limitation: no custom events.** It covers traffic only. Anything about
in-app behaviour needs either a different tool or the first-party route above.

**Unverified: the data retention window.** Neither Cloudflare's marketing page
nor its developer docs state one. Establish it before relying on
year-over-year comparisons.

## How it is wired

`sites/crosslex-react/vite.config.ts` injects the beacon via
`transformIndexHtml`, **only when `VITE_CF_BEACON_TOKEN` is set**:

- local dev and preview builds send no beacon and make no third-party request
- CI supplies it from the repository **variable** `CF_BEACON_TOKEN`
  (Settings → Secrets and variables → Actions → Variables)
- a variable rather than a secret because the token is served in the page HTML
  and is public by construction
- if the variable is unset the site simply ships without analytics — no broken
  script tag, no build failure

It is a conditional injection rather than a `%VITE_%` placeholder in
`index.html` precisely because an unsubstituted placeholder would ship a script
tag with a broken token.

## Compliance notes

Not legal advice. For anything load-bearing, get a Fachanwalt to review.

- **Privacy notice** (`public/privacy.html`) is the only one of the three legal
  artefacts this affects. It names Cloudflare as processor, states the purpose
  and the Art. 6(1)(f) basis, and says what the counter cannot see.
- **Cookie banner** — still none, correctly. § 25 TDDDG governs *storing or
  accessing information on a device*, whatever the mechanism; nothing is
  stored. The app's own `localStorage` stays exempt as strictly necessary for a
  vocabulary trainer that remembers your progress. **Adding any analytics that
  writes to the device would break that and require real consent** — reject as
  easy as accept, nothing loaded before it.
- **Impressum** — unaffected by analytics entirely; it identifies the operator,
  not the tooling. Worth noting separately that **there is still no Impressum**,
  which is its own gap for a `.app` domain aimed at people in Germany.
