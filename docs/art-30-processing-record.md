# Verzeichnis von Verarbeitungstätigkeiten

Record of processing activities under Art. 30(1) GDPR for **crosslex.app**.

> **Internal document.** Art. 30(4) requires it to be made available to the
> supervisory authority **on request** — it is not published, and nothing here
> needs to appear on the site. It lives in the repository so it stays in sync
> with what the code actually does; move it out if you would rather it were not
> in a public repo.
>
> **Language:** written in English to match the rest of `docs/`. BayLDA may
> expect German if it is ever actually requested, so budget for a translation
> at that point rather than assuming this suffices as-is.

**Last reviewed:** 22 December 2026
**Review trigger:** any new third-party script, any new network request, any
new stored field, or the introduction of accounts. Not a calendar date — this
document is wrong the moment the code changes, not the moment a year passes.

## Why this exists despite being a one-person project

The Art. 30(5) exemption for organisations under 250 people **does not apply
here.** It lapses when processing is "not occasional", and counting every
visitor is continuous by construction. This is the most commonly missed
obligation for solo operators, which is precisely why it is written down.

## Controller — Art. 30(1)(a)

| | |
|---|---|
| Controller | Akshay Choudhry |
| Address | Pfarrfeldstr. 5, 96050 Bamberg, Germany |
| Contact | aky97567@gmail.com |
| Joint controllers | None |
| Representative (Art. 27) | Not applicable — controller is established in the EU |
| Data protection officer | **None appointed.** Thresholds in Art. 37 GDPR and § 38 BDSG are not met: no large-scale processing, no special categories, no regular systematic monitoring, and fewer than 20 persons involved in processing |

---

## Activity 1 — Delivery of the website

| Art. 30(1) | |
|---|---|
| **(b) Purpose** | Serving the static site so it can be viewed at all |
| **(b) Legal basis** | Art. 6(1)(f) — legitimate interest in making a requested page available. Delivering a page cannot be done without processing the request that asked for it |
| **(c) Data subjects** | Visitors to crosslex.app |
| **(c) Data categories** | IP address, user agent, requested URL, referrer, timestamp — i.e. ordinary HTTP request metadata |
| **(d) Recipients** | GitHub, Inc. (GitHub Pages), as processor |
| **(e) Third country** | USA. Covered by GitHub's Data Protection Agreement and its standard contractual clauses / Data Privacy Framework participation — **see open item 2 below** |
| **(f) Erasure** | Determined by GitHub's own log retention. **The controller has no access to these logs at any point** and cannot delete individual entries |
| **(g) Security** | See "Technical and organisational measures" |

---

## Activity 2 — Counting visits

| Art. 30(1) | |
|---|---|
| **(b) Purpose** | Audience measurement — establishing whether and how much the site is used |
| **(b) Legal basis** | Art. 6(1)(f) — legitimate interest in knowing usage. No consent is required because nothing is stored on or read from the device, so § 25 TDDDG is not engaged |
| **(c) Data subjects** | Visitors to crosslex.app |
| **(c) Data categories** | Page URL, referrer, country (derived from IP), coarse device/browser class, page-load timings. **No identifier is assigned**, so page views cannot be linked to each other or to a person |
| **(d) Recipients** | Cloudflare, Inc. (Web Analytics), as processor |
| **(e) Third country** | USA. Covered by Cloudflare's DPA and SCCs — **see open item 2 below** |
| **(f) Erasure** | **Unknown.** Neither Cloudflare's marketing page nor its developer documentation states a retention window (verified 14 December 2026). Because the data carries no identifier, individual erasure is impossible by design — there is nothing to match a request against |
| **(g) Security** | See below. The beacon is loaded over TLS from `static.cloudflareinsights.com` |

**Scope limit worth recording:** this activity sees only page requests. It has
no visibility into anything inside the app — not words studied, answers, CEFR
level, streak or settings.

---

## Activity 3 — Learning progress stored on the user's own device

| Art. 30(1) | |
|---|---|
| **(b) Purpose** | Remembering progress between sessions so the app functions as a spaced-repetition trainer |
| **(b) Legal basis** | Art. 6(1)(b)/(f) for any processing that occurs, and § 25(2) No. 2 TDDDG for the device storage itself — **strictly necessary** for a service the user explicitly requested. A vocabulary trainer that forgets your progress is not the service |
| **(c) Data subjects** | Users of the app |
| **(c) Data categories** | Words seen and answer accuracy, an append-only exercise log, streak and badges, and settings (level, session length, learning rate, filters, auto-advance timings, display preferences). **No name, email or identifier.** Full list in `public/privacy.html` |
| **(d) Recipients** | **None.** The data is never transmitted |
| **(e) Third country** | Not applicable — no transfer occurs |
| **(f) Erasure** | Entirely under the user's control: the storage controls in Settings, or clearing site data. Immediate and complete |
| **(g) Security** | Browser origin isolation. Nothing is held server-side, so there is no server-side breach surface for it |

**Recorded with a caveat.** Whether writing to a user's own `localStorage`
constitutes processing *by the controller* is genuinely arguable, given the
controller never receives or can access the data. It is listed for
completeness rather than because the answer is settled. If it is processing,
every right in Chapter III is satisfied more directly by the user holding the
data than by any request process the controller could offer.

---

## Activity 4 — Email correspondence

| Art. 30(1) | |
|---|---|
| **(b) Purpose** | Responding to enquiries sent to the address published in the Impressum |
| **(b) Legal basis** | Art. 6(1)(f), or Art. 6(1)(b) where the message concerns a prospective agreement |
| **(c) Data subjects** | People who choose to write |
| **(c) Data categories** | Email address, name if given, and whatever the sender puts in the message — i.e. not within the controller's control |
| **(d) Recipients** | Google Ireland Ltd. / Google LLC (Gmail), as processor |
| **(e) Third country** | USA, under Google's DPA and Data Privacy Framework participation |
| **(f) Erasure** | Deleted once the correspondence is concluded and no retention duty applies. No fixed schedule; handled case by case |
| **(g) Security** | Account protected by a strong unique password and two-factor authentication; TLS in transit |

**Note:** publishing an email address in an Impressum creates this activity. It
is easy to overlook because it feels like correspondence rather than
processing. If a dedicated `kontakt@crosslex.app` address replaces the personal
one, the processor named here changes with it.

---

## Technical and organisational measures — Art. 30(1)(g), Art. 32(1)

Proportionate to a static site that holds no personal data at rest.

| Measure | Detail |
|---|---|
| Transport encryption | HTTPS/TLS enforced on crosslex.app and every third-party request |
| Minimised attack surface | **Static hosting only.** No application server, no database, no user accounts, no credentials, no sessions, no file uploads |
| No personal data at rest | The operator holds no visitor or user data whatsoever. There is no store to breach, exfiltrate or ransom |
| Data minimisation by design | No identifiers assigned; no analytics cookie or device storage; learning data deliberately kept on-device rather than collected |
| Third-party minimisation | Exactly two external recipients (GitHub, Cloudflare). **No web fonts, no CDNs, no tag managers, no advertising or social scripts.** Verified against the built bundle, not assumed |
| Supply-chain maintenance | Dependabot on npm and GitHub Actions, grouped weekly; majors reviewed individually |
| Change control | Branch-and-PR with required CI; formatting, ESLint, Tailwind class validity and the full test suite gate every merge |
| Account security | Two-factor authentication on GitHub, Cloudflare and Google |
| Breach readiness | With no data at rest, a reportable breach would realistically mean a compromise at a processor, which falls to that processor's own notification duty under Art. 33(2) |

## Open items

1. **Cloudflare retention is undocumented.** Activity 2's erasure period cannot
   be stated. Establish it from the dashboard or support and record it here.
2. **Processor agreements not confirmed.** GitHub, Cloudflare and Google all
   publish Art. 28 DPAs accepted through their self-serve terms, so this is
   very likely satisfied — but it has not been verified, and "very likely" is
   not the standard. Confirm and link each.
3. **Accounts would change this materially.** `privacy.html` already commits to
   updating before any sign-in ships. Activity 3 would stop being device-only
   and would need a full rewrite here, with real retention periods and a
   genuine data-subject request process.

## Not legal advice

Assembled from what the code demonstrably does. It has not been reviewed by a
Fachanwalt für IT-Recht, and should be before anything is monetised.
