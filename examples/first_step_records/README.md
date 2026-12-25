# First Step Records Guide

A standalone, static issuance guide and its own browser assistant. Issuance is kept
separate from IDNYC acceptance points.

- **Regions**: New York City (five boroughs), Republic of Ireland, England and Wales,
  Scotland, Northern Ireland.
- **Reviewed data** (`issuance.js`, version `issuance-2026.12.24`, reviewed 2026-12-24):
  - Ireland HSE: €5 uncertified research copy, €20 certified full standard certificate,
    €10 optional authentication; postage €3 Ireland, €5 Great Britain/Europe/rest of world;
    certified copy to New York City = €20 + €5 = €25.
  - England and Wales GRO: £12.50 standard (sent 4 days after applying), £16 without a GRO
    index reference (£12.50 + £3.50 search, sent 15 working days after applying), £38.50
    priority; postage and delivery to the US are unknown extras. Scotland and Northern
    Ireland have their own processes and do not get the England and Wales route.
  - NYC Health: in person $17.75, by mail $22.50, online VitalChek $24.30; no cash.
- No currencies are converted; nothing is ordered and nothing is marked received.

The page is bilingual (English and Spanish), has no personal data and no storage.

## Agent

- Network `records_guide`, front agent `records_guide_assistant`.
- Read-only tools `website_get_issuance_rules`, `website_get_guide_links`.
- The bridge shares both actions with `"*"`: they return only public reviewed data.
- `records-public.json` holds the public issuance snapshot the Planner fetches after its
  consent card. It contains no personal data.

## Run and check

```shell
node skills/agentify-website/scripts/serve_site.mjs examples/first_step_records --port 8081 --open-as localhost
node skills/agentify-website/scripts/build_network.mjs examples/first_step_records/records_guide.hocon --manifest examples/first_step_records/agent-manifest.json --check
node skills/agentify-website/scripts/check_partner.mjs http://localhost:8081/records_guide --origin http://127.0.0.1:8080
```

The published `records_guide.network.json`, discovery files and `bridge/` were written to
match the build script and were not checked with Node while authoring.
