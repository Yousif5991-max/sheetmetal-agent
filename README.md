# SheetMetal Agent

**Live demo:** https://yousif5991-max.github.io/sheetmetal-agent/ (GitHub Pages, HTTPS)

![SheetMetal Agent live site](screenshots/01-live-home.png)

An open agentic website (Open Agentic Web Challenge entry) for sheet-metal
work. A front agent delegates to three specialists:

| Agent | Job | Grounded action |
| --- | --- | --- |
| `sheetmetal_front` | Routes the request to one specialist | — |
| `quote_estimator` | Blank size and weight estimates | `website_estimate_blank` |
| `nesting_planner` | Shelf-row sheet layouts | `website_plan_nesting_shelf` |
| `quality_8d_agent` | Draft 8D quality plans | `website_draft_8d_plan` |

Each specialist can also read the calculator form's current values with
`website_get_sheetmetal_state`. The page's own buttons call the same
`App.page` methods (`script.js`), so the assistant and the manual UI share
one set of calculation rules. All actions only read and compute.

The browser runtime in `runtime/` is the reference runtime from
[cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web)
(`skills/agentify-website/runtime/`), copied unchanged, plus the files the
reference build generates for this network. Inference is visitor-funded:
the manifest's default router is hosted Otari, and visitors can instead
bring their own key at another provider in the AI model settings. The host
pays for no inference and no key is ever sent anywhere but the visitor's
chosen router.

## Run it locally

Any static server works for the page itself:

```shell
python3 -m http.server 8080
# open http://127.0.0.1:8080/
```

For cross-origin calling (another site loading this network), the host must
send `Access-Control-Allow-Origin: *` on the public agent files
(`agent-manifest.json`, the `.network.json`, `links.json`, `agent-mcp.json`,
`bridge/`). The reference server does this:

```shell
node SKILL_DIR/scripts/serve_site.mjs . --host 127.0.0.1 --port 8080
```

Production hosting must be HTTPS. On GitHub Pages, commit an empty
`.nojekyll` file at the site root; otherwise Pages runs Jekyll, which does
not publish dot-folders such as `.well-known/`. The action bridge
(`bridge/bridge-actions.js`) shares the four read actions with any calling
origin; they compute only from public inputs and stated defaults.

## Build, test, validate

`sheetmetal_quote_network.hocon` is the source of truth for the published
network JSON. Clone the reference repo for its scripts (`SKILL_DIR`):

```shell
node SKILL_DIR/scripts/build_network.mjs sheetmetal_quote_network.hocon --manifest agent-manifest.json --check
node --test "tests/*.test.mjs"
node SKILL_DIR/scripts/check_partner.mjs http://127.0.0.1:8080/sheetmetal_quote_network
node SKILL_DIR/conformance/check_site.mjs https://your-host.example/
```

Never edit generated files by hand (`*.network.json`, `agent-mcp.json`,
`.well-known/`, `bridge/action-bridge.html`, `bridge/agent-manifest.json`,
`runtime/generated/`): change the `.hocon` or the manifest and rebuild.

Validation state at packaging (29 Dec 2026, local loopback site):

- Reference build and `--check`: OK, no errors or warnings.
- Node tests: 11/11 pass (calculations, refusals, bridge sharing, manifest
  and network agreement, mount).
- `check_partner.mjs` as any other site: OK, network callable cross-origin.
- Official conformance check (`conformance/check_site.mjs`), full run with
  the scripted model: **PASS** — every Stage 1 file and page rule passes.
  The one real-model request was skipped because no provider key was set
  for the check, so a live model answering is scripted-tested, not tested
  against a real endpoint. The only warning is loopback HTTP; HTTPS
  hosting removes it.

## Honest limits

- Estimates only: confirm alloy, grain direction, bend deduction and
  machine limits before any production quote. No prices, ordering,
  supplier contact or firm delivery claims.
- Nesting is shelf rows of identical rectangles, parts not rotated. Mixed
  shapes, rotation and part-in-part nesting need a real optimizer.
- The 8D tool drafts steps D1–D8 and states no root cause; D4 needs the
  visitor's measured evidence.
- No peer sites are linked (`peer_policy: closed`, `allowed_peers: []`).
  The runtime supports calling peer networks after visitor consent, and
  this site's bridge lets other sites call it, but peer-calling is not
  demonstrated in this entry.
- Published network instructions are public by design. Keep credentials
  and customer data out of them.

## Files

- `index.html` — page, calculator form, assistant mount
- `script.js` — `App.page` calculations + form wiring (page object)
- `site-actions.js` — registers the four `website_*` actions on this page
- `bridge/bridge-actions.js` — same reads shared with calling sites
- `sheetmetal_quote_network.hocon` — network source (build input)
- `agent-manifest.json`, `links.json` — site manifest and peer-link map
- `site.js` — assistant boot mount; `runtime/` — reference browser runtime
- `tests/site.test.mjs` — Node tests
- `screenshots/` — submission screenshots from this build
- `SUBMISSION.md` — Devpost submission text, demo script and remaining steps
- `LICENSE` — MIT
