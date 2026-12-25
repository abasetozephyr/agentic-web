# First Step Global — Planner

An unofficial, privacy-first planner for adults recovering identity documents in New York
City. Plain HTML, CSS and JavaScript modules; no build step, no server, no account and no
storage of personal selections.

## The three sites

| Folder | Site | Role |
| --- | --- | --- |
| `examples/first_step/` | Planner | IDNYC document plan, NYC birth certificate routes, visit planning, print, rehearsal, voice, Labs |
| `examples/first_step_records/` | Records Guide | Standalone issuance guide (NYC, Ireland, England and Wales, Scotland, Northern Ireland) with its own assistant |
| `examples/first_step_desk/` | Community Desk | **Fictional** sample desk with letter services, signing sessions and its own confirmation window |

Each site has its own `agent-manifest.json`, `<network>.hocon`,
`<network>.network.json`, `agent-mcp.json`, `links.json`, `.well-known/` files, `bridge/` page,
`site-actions.js`, `site.js` and an unchanged copy of the skill's `runtime/`.

## Run locally

From the repository root, serve each site with the skill's server on its own host name or port:

```shell
node skills/agentify-website/scripts/serve_site.mjs examples/first_step --port 8080 --open-as 127.0.0.1
node skills/agentify-website/scripts/serve_site.mjs examples/first_step_records --port 8081 --open-as localhost
node skills/agentify-website/scripts/serve_site.mjs examples/first_step_desk --port 8083 --host ::1
```

The Planner finds the other two sites as sibling folders (`../first_step_records/`,
`../first_step_desk/`) in `js/sites.js`. On separate origins, set absolute URLs there. The
agent network files name the hosted preview origin
(`https://agentic-web-er3d--preview.freemilk.app`) in `tools`, `link_labels` and
`allowed_peers`; replace it with your own origin before hosting elsewhere.

## Check it

In the browser, open **Lab → Run the browser checks**. It runs the rule, solver, visit,
desk, Barrier Lab, rule pack, print, handoff and voice-command checks without any AI key.

Command-line checks (Node 22+), from the repository root:

```shell
node skills/agentify-website/scripts/build_network.mjs examples/first_step/first_step_planner.hocon --manifest examples/first_step/agent-manifest.json --check
node skills/agentify-website/scripts/build_network.mjs examples/first_step_records/records_guide.hocon --manifest examples/first_step_records/agent-manifest.json --check
node skills/agentify-website/scripts/build_network.mjs examples/first_step_desk/community_desk.hocon --manifest examples/first_step_desk/agent-manifest.json --check
node skills/agentify-website/scripts/check_partner.mjs https://agentic-web-er3d--preview.freemilk.app/examples/first_step_records/records_guide --origin https://agentic-web-er3d--preview.freemilk.app
node conformance/check_site.mjs https://agentic-web-er3d--preview.freemilk.app/examples/first_step/
```

The published files in this repository were written to match the build script's output by
hand. The runtime's own parser and `AgentNetwork` validator were run in the preview browser
against all three sites (zero validation errors or warnings), and each `.network.json`,
`agent-mcp.json`, `.well-known/*`, `bridge/agent-manifest.json`, `bridge/action-bridge.html`
and `links.json` was compared with the serialization the build produces: all match. The
command-line scripts themselves have not completed yet: the workflow
`.github/workflows/verify-first-step.yml` runs the three build checks, the five partner
checks against local servers and the three `conformance/check_site.mjs` page checks on
localhost, but GitHub Actions has not started the job (the account is locked for a billing
issue). Run the commands above or re-run the workflow once that is resolved.

## Hosting headers

- `Access-Control-Allow-Origin: *` on `agent-manifest.json`, `*.network.json`, `links.json`,
  `agent-mcp.json`, `.well-known/*`, `bridge/*`, `records-public.json`, `desk-public.json` and `help-directory.json`.
- Do not send `X-Frame-Options: DENY` or a CSP `frame-ancestors` that blocks the origin on
  `bridge/action-bridge.html` or `first_step_desk/confirm-change.html`.
- HTTPS everywhere.
- Serve `.well-known/` as a real folder (some hosts hide dot folders).
- The private FreeMilk preview (`*.freemilk.app`) is not a substitute for this hosting: it
  answers 404 to signed-out requests, sends no `Access-Control-Allow-Origin` header on the
  public files, and because the runtime fetches `agent-manifest.json` with
  `credentials: "omit"`, the assistant cannot load there (“manifest fetch 404”). Publish to
  a host that sends these headers (GitHub Pages sends `Access-Control-Allow-Origin: *` on
  its files; `serve_site.mjs` sends them locally).
- After the public HTTPS origin is chosen, update the partner URL in
  `first_step_planner.hocon` (its `tools` and `link_labels`), rebuild its
  `.network.json`, and set that origin in `allowed_peers` in `agent-manifest.json`; then
  rerun the checks on the public URL.

## Agents and actions

**Planner** — network `first_step_planner`, front agent `first_step_planner_assistant`.
Read-only tools: `website_get_idnyc_rules`, `website_get_issuance_rules`,
`website_get_visit_locations`, `website_get_guide_links`. Each returns published rule data
only; the visitor's form selections, documents and visit dates are never exposed. Its
bridge shares `get_guide_links` only. It can ask the Records Guide network
(`records_guide`) after the visitor agrees on the runtime consent card, and its
instructions tell it to send issuance-only requests with no personal details.

**Records Guide** — network `records_guide`, front agent `records_guide_assistant`.
Tools `website_get_issuance_rules`, `website_get_guide_links`; bridge shares both with
`"*"` because they return only public reviewed data.

**Community Desk** — network `community_desk`, front agent `community_desk_assistant`.
Tools `website_get_desk_schedule`, `website_get_letter_services`, `website_get_guide_links`;
bridge shares the schedule and letters with `"*"`. All data is fictional.

## What the Planner does

- **Plan**: document checklist for IDNYC with points, photo and date-of-birth checks; the
  IDNYC-8 (omit address) and IDNYC-9 (care-of) routes with the 15-day, 30-day, 60-day and
  14-day windows; a second goal for a NYC birth certificate (Category 1 or two Category 2
  proofs, mail access, payment without cash, fees $17.75 / $22.50 / $24.30, optional
  consent-based City records lookup that never counts as success).
- **Missing requirements**: a pure solver shows the smallest missing proof, why it matters,
  a source link per requirement, ranked alternatives (missing proofs, visits, then known
  fees in the same currency), cycle-safe dependency resolution and a question for staff and
  311 instead of an eligibility verdict.
- **Route**: the recovery path as a map and as an equivalent ordered list, with held,
  missing, requested and received states. Requested certificates earn no points until
  marked received. Previews (failed lookup, lost proof, found document) apply or discard
  without touching the current plan. No AI key needed.
- **Visit**: backward from a proposed date using published enrollment center hours,
  walk-in days and closures; flags stale bills at 61 days with a replacement date; never
  labels a proposed date as booked. NYC Health visits are kept separate from IDNYC.
- **Print**: full checklist or discreet next-step-only sheet in English or Spanish, with
  what to bring, unresolved questions, a staff script, official links and the review date.
- **Rehearse**: a labeled text simulation for IDNYC or NYC birth records with one question
  at a time, skip/repeat/stop, and a readiness checklist that turns a missed proof into a
  next step. Practice changes the plan only after an explicit confirmation.
- **Push-to-talk and spoken guidance**: opt-in microphone use with an explained consent,
  verified on-device recognition preferred, separate opt-in for remote processing,
  editable transcripts and text fallback. Captioned generic prompts in English and Spanish
  cover navigation (every tab), rehearsal and next steps, with play, pause, slower (0.75×),
  replay and stop; captions stay visible, prompts never include personal answers, and
  playback stops on reset and on a language switch. A Sound plugin available to the host
  page can register its engine through `window.FirstStepSound.register({ speak({ text,
  lang, rate, onStart, onEnd, onError }) { return { pause, resume, stop }; } })`; the
  panel shows which engine is in use (`Sound plugin`, browser speech synthesis, or text
  only). **The Sound plugin is not part of this static build**, so the panel reports it as
  unavailable and falls back to browser speech synthesis with captions. On an iPhone
  (iOS 18.7, WebKit) Play, Pause/Resume, Slower while playing, Replay, Stop, Spanish
  prompts and captions, and stopping on reset were confirmed through the speech API state
  in the in-app preview browser; audible output was not measured, and Android playback has
  not been confirmed.
- **Records**: local issuance data, link to the standalone Records Guide, and a consent
  card showing the destination and the full fixed public request before any contact. The
  reply is compared with reviewed data; conflicts direct to staff; failure or refusal
  shows a labeled local snapshot. No personal data is sent.
- **Lab**: the Barrier Lab (12 fixed fictional cases before and after the fictional desk
  change) and the isolated Rule Pack Lab with the reusable kit in `kit/`.
- **Bilingual**: English and Spanish throughout; switching language keeps selections and
  keeps the fictional sample separate from a personal session. Additional draft languages
  (Arabic, Chinese, French and Bengali) cover the navigation, Help Finder, rules replay,
  reminders and print headings, with Arabic in right-to-left layout. Detailed rule text
  falls back to English and the UI labels these as draft translations until human review.
- **Community Help Finder**: a separate Help tab reads the fictional Community Desk's
  public `help-directory.json` only after a consent card shows the destination and fixed
  request. Filters by borough, language and need run in the browser and are not sent.
  Every entry is labelled fictional; no real organizations, addresses or phone numbers.
- **Rules-change replay**: a separate Replay tab compares the current rules with two
  clearly illustrative utility-bill window changes (45 or 75 days) on five fixed fictional
  cases. It shows reopened, closed and unchanged routes, never mutates the Planner pack or
  session, and states that any real adoption needs an official source and human review.
- **Expiry reminders**: the Visit tab can download a small `.ics` calendar file with
  generic reminders before a dated proof or signing letter window ends. It contains no
  document names or personal details and creates no server notifications.
- **Installable and offline**: web app manifest, standalone layout, platform install
  instructions, and a service worker that caches only the allowlist in `sw.js` — never
  selections, chat, audio, keys or partner replies. Offline mode disables remote actions
  and offers updates without silently changing an active route.

## Privacy and limits

- Selections live in page memory only. No `localStorage`, no cookies, no uploads.
- The assistant reads published rules through read-only tools; it cannot see the forms.
- Cross-site reads happen only after the consent card; the fixed requests are in
  `js/sites.js`.
- This is an unofficial hackathon guide. The agency makes the final decision. No route
  promises approval or savings.
- **Not verified while authoring**: live model calls, `build_network.mjs --check`,
  `check_partner.mjs`, `conformance/check_site.mjs`, real iOS/Android install, audible
  speech playback and Android speech playback, Letter/A4 print previews and the two-origin
  hosted setup.
