# Sites hero: faster cinematic video, mobile A/B test, and experiment dashboard

## What I found (checked today)

- The Sites hero film is four 5-second clips, each in a wide and a phone version, plus matching still images. They are already light: 0.27–0.48 MB per clip, 24 fps, H.264, no audio track. All four phone clips together are about 1.7 MB.
- On arrival the hero loads the first clip in full and also starts fetching the second clip right away. That is the "two videos at once" seen earlier.
- The first still image is not shown ahead of the video as its own fast-loading picture; it is only attached to the video as a poster.
- The film already pauses when the hero scrolls away, when the tab is hidden, and for visitors who ask for reduced motion. It has a pause/play button.
- Visits in the last 14 days: 292 phone visits to /sites, 25 desktop. In the last 30 days roughly 320 /sites visits produced 1 new site.
- Guest building already exists: the setup flow saves a draft before sign-up.
- There is no "Analytics" sub-menu under Loumilab Sites in admin today; the group is a flat list.

## One thing I need you to know

The brief refers to "previously requested conversion improvements" (section 13). I searched the whole chat and no such brief reached me. The only earlier items are the three suggestions from my review: a smaller cookie banner on phones, a faster hero, and showing a sample website sooner. This plan covers the cookie banner and the earlier sample website, and checks (rather than rebuilds) the sign-up, publishing and checkout path. If you have a separate brief for onboarding, upgrades or checkout changes, send it and I will add it before the test starts.

## Build order

### 1. Faster cinematic hero (everyone, desktop included)
- Show the first still image immediately as a normal high-priority picture, so the headline, text and button appear over a finished-looking hero with no black frame and no layout movement.
- Start loading the first clip only after the page content has rendered, then fade from the still into the moving clip once enough has loaded to play.
- Load one clip at a time: the next clip is requested only shortly before its turn, never alongside the current one.
- Keep the still image (no video at all) when: reduced motion is on, data saver is on, the connection reports itself as slow, autoplay is blocked, or the clip fails. Unknown connection speed is treated as normal, not slow.
- Keep pause/play, off-screen pause and hidden-tab pause.
- Audit all eight clips and re-encode phone versions only where it is a real saving (smaller phone resolution, tighter compression, fast-start). Originals stay untouched; new files sit beside them. No paid video service.

### 2. Conversion fixes applied to both variants before the test
- Phone cookie banner: a compact bar that no longer covers the hero text and button, and that appears after a short delay rather than instantly. Same choices, same consent rules.
- A sample website preview visible sooner on phones, directly under the hero text, so visitors see a real example without a long scroll.
- Walk the full path (hero button, guest build, sign-up, publish, plan checkout) on a phone and fix anything broken. No pricing, design or wording overhaul.

### 3. The A/B test (phones on /sites only)
- Variant A: the optimized cinematic hero from step 1.
- Variant B: the same hero with the same first still, overlays, text and button, and no video requested at all.
- 50/50 random split, remembered on the visitor's device so they keep the same version on return visits. Because both versions open on the identical still, there is no flicker while the choice is made.
- Desktop stays on the cinematic hero and outside the test.
- Not included: signed-in staff, preview addresses, and known automated traffic.
- Privacy: visitors in the UK, EU and Switzerland who have not accepted cookies get the default cinematic hero and are not enrolled or measured. No fingerprinting, no names, emails or IP addresses.
- The assigned version is recorded separately from whether video actually played, so a Variant A visitor who fell back to the still remains Variant A.
- The visitor's test version follows them through setup, sign-up and checkout, and each conversion counts once.

### 4. Measurement
- Browser-side events (hero viewed, still loaded, video started/failed/fell back, button click, designs viewed, builder started, sign-up started, pricing viewed, plan selected, checkout started) plus loading speed, responsiveness, layout stability, time until the button works, video start time and download size.
- Verified results come from the real records, not the browser: account created, website created, website published, trial started, subscription active, payment received and revenue. A trial is never counted as a paying customer.
- Existing event names are reused where they already exist; the new `sites_hero_*` names are added to the same consent-gated tracking.

### 5. Admin: Loumilab Sites → Experiments
- Side-by-side comparison of the two versions with every figure in the brief, a funnel for each, relative differences, and performance averages and 75th-percentile values.
- Filters: date range, country, device, browser, traffic source, campaign, new vs returning.
- Status label: Collecting data, Insufficient data, Directional improvement, Statistically significant, Completed, Paused. "Statistically significant" appears only when the planned sample size has been reached and a proper two-group test passes; it is not re-declared from daily peeking.
- Controls (admins only): start, pause, resume, end, set the split before launch, preview each version, choose the default, apply a version permanently, view past experiments, and one-click return to the cinematic hero. Nothing is applied automatically.
- The test is created in "not started" state. You start it from this page.

### 6. Verification and report
- Checks on a 393×706 phone screen and other common sizes, plus desktop: Variant B requests no hero video; Variant A never loads two clips together; assignment stays stable; consent behaviour; attribution through sign-up; admin controls.
- A report saved to your Files with before/after video sizes, measured before/after load figures, screenshots of both versions, the events confirmed, the test settings, sample-size figures, limits and costs. Only measured results are reported.

## Sample size: what to expect

With about 1 site created per 320 visits (roughly 0.3%), detecting even a doubling at 95% confidence and 80% power needs about 7,800 phone visitors per version. At the recent pace of about 80 phone visits a day, less those not enrolled for consent reasons, that is well over six months. The 30-day checkpoint will almost certainly read "Insufficient data" for websites created. The dashboard will keep websites created as the primary measure, and show builder starts as an early signal (about 2,300 per version to detect a doubling from ~1%), clearly labelled as secondary. Exact figures will be recalculated from live numbers at launch.

## Limits to know now
- Video savings will be modest because the clips are already small; the main gain is one clip at a time and the instant still.
- In-app Facebook and Instagram browsers cannot be driven from my test browser; I will test with their browser signatures, and real-device confirmation will need your phone.
- Revenue figures depend on how plan payments are recorded today; I will confirm that first and report any gap rather than estimate.
- No new paid services are needed.

## Technical details
- Hero: `CinematicOrdersHero.tsx` gets an `<img>` first-paint layer (`fetchPriority="high"`), deferred `<video>` mount after first paint/idle, `preload="none"` for upcoming scenes with src set one scene ahead only, `canplay` crossfade, `navigator.connection.saveData/effectiveType` and `play()` rejection fallbacks, and a `videoMode: "auto" | "off"` prop for Variant B. Phone encodes via ffmpeg (H.264 baseline-compatible, `+faststart`, no audio), uploaded as new assets; pointers added in `src/data/ordersHero.ts`.
- Experiment data (new migration, staff-only tables, access only through security-definer RPCs): `sites_experiments` (key, status, allocation, default/applied variant, plan: baseline, MDE, target n, dates), `sites_experiment_assignments` (random visitor id, variant, country from `/cdn-cgi/trace`, device, browser family, source, campaign, returning flag, nullable `user_id` set after sign-in), `sites_experiment_events` (allowlisted event names, numeric metrics, unique per visitor+once-only event). Public RPCs: `sites_experiment_config`, `sites_experiment_assign`, `sites_experiment_event`, authenticated `sites_experiment_link`. Admin RPCs: `admin_sites_experiment_report(filters)`, `admin_sites_experiment_set(...)`, gated like other admin RPCs.
- Verified conversions are derived in the report RPC by joining linked `user_id` to `merchants`, `merchant_storefronts` (created / `is_published`), `sites_trials`, `merchant_subscriptions` and recorded plan payments.
- Client: `src/lib/experiments/sitesHero.ts` (assignment, storage, consent gate, staff/bot/preview exclusion reusing `isLikelyBot`), pure `stats.ts` (sample size, two-proportion z-test, status rule) with unit tests; web-vitals via the `web-vitals` package; GTM mirror through new `trackSitesHero()` in `src/lib/tracking`.
- Admin: `src/pages/admin/SitesExperiments.tsx`, registered in `adminNav.ts` as `sites.experiments` ("Experiments", keywords: analytics, a/b, test); preview via `/sites?hero=a|b` for staff only, never recorded.
- Tests: assignment stability and split, exclusion rules, stats and status rules, trial-is-not-paying rule.
- AGENTS.md: one rule that experiment assignment and reporting go only through the experiment RPCs.
