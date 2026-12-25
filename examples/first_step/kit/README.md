# First Step Global — reusable kit

This folder exposes the data-only rule pack format and its sample tests so another
team can describe a new certificate-issuing region without editing any code.

## Files

| File | What it is |
| --- | --- |
| `rule-pack.template.json` | The data-only template. Edit the values; no code changes. |
| `sample-tests.json` | Fixed sample cases: a valid pack, a malformed pack, and the expected results. |
| `../js/lab.js` | `validateRulePack()` (validation rules) and `previewRulePack()` (the isolated preview). |
| `../js/solver.js` | The pure rule solver used by the Planner and the sandbox. |

## Required fields

A rule pack is valid only when it declares all of these:

- `jurisdiction` — the region the pack covers.
- `purpose` — what the pack is for (for example, birth certificate issuance).
- `certification` — `"certified"` or `"uncertified"`.
- `officialSource` — an `https://` link to the official service.
- `reviewDate` — a real `YYYY-MM-DD` date.
- `version` — a version string such as `ew-2026.12.24`.
- `currency` — a three-letter code such as `GBP` or `EUR`; amounts are never converted.
- `issuer` — who issues the document.
- `fees` — at least one fee with `id`, `label`, a numeric `amount` of 0 or more, and a `dispatch` sentence.
- `examples` — at least one example outcome with `input`, `expectedOutcome` and `expectedAmount` that matches one of the pack's fee amounts.

## Previewing

1. Open the Planner's **Lab** tab, then **Rule Pack Lab**.
2. Paste or edit the JSON.
3. Select **Validate and preview**. The preview shows the pack's fees in its own
   currency next to the Ireland baseline (EUR) without converting either side.
4. Errors name the field that needs fixing.
5. **Exit sandbox** restores the Planner unchanged: no previewed data enters a real plan.

The same checks run in the browser from **Lab → Run the browser checks**.
