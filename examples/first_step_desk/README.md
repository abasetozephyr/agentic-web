# Community Desk (fictional sample)

A clearly fictional third site for the First Step Global demo. Nothing here is a real
organization, letter service, issuance, slot or booking.

- `desk-data.js` — the fictional baseline schedule (version 1) and the fixed demo change
  request (adds a 2027-01-19 session). In memory only.
- `index.html` / `desk.js` — letter services (IDNYC-8 omit-address, IDNYC-9 care-of) and
  the published fictional signing sessions; English and Spanish.
- `desk-public.json` — public fictional schedule read by the Planner after its consent
  card.
- `help-directory.json` — public fictional sample help directory (boroughs, languages,
  services, hours) read by the Planner's Help tab after its own consent card. No real
  organizations, addresses or phone numbers.
- `confirm-change.html` / `confirm-change.js` — the desk's own confirmation window. The
  Planner can only open it (in a frame) and send the fixed change request. It shows the
  current and proposed schedules, the expected version and Cancel, rejects a stale
  expected version, and returns the revised schedule only to the open Planner session.
  Nothing is persisted and no applicant data crosses the boundary.
- Assistant: network `community_desk`, front agent `community_desk_assistant`, tools
  `website_get_desk_schedule`, `website_get_letter_services`, `website_get_guide_links`.
  The bridge shares the schedule and letters with `"*"` (fictional public data).

## Run and check

```shell
node skills/agentify-website/scripts/serve_site.mjs examples/first_step_desk --port 8083 --host ::1
node skills/agentify-website/scripts/build_network.mjs examples/first_step_desk/community_desk.hocon --manifest examples/first_step_desk/agent-manifest.json --check
node skills/agentify-website/scripts/check_partner.mjs 'http://[::1]:8083/community_desk' --origin http://127.0.0.1:8080
```

Do not block framing for `confirm-change.html` or `bridge/action-bridge.html`.
