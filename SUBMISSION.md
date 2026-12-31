# Open Agentic Web Challenge — submission pack

Status: entry built, validated and packaged locally. **Not hosted, not
registered, not submitted.** The remaining steps need the entrant's
sign-ins (listed at the end); nothing below has been sent anywhere.

## Verified facts (official rules, read 29 Dec 2026)

- Deadline: **11 January 2027, 8:00 am Pacific Time (16:00 UTC)**.
- Prizes: First $5,000 USD + $1,500 Otari credits; Second $3,000 + $750;
  Third $2,000 + $500; Employee Prize $250 Otari credits (employee entrants
  only). Cash total $10,000 plus $3,000 credits.
- Eligibility: adults by local majority age. Excluded: Brazil, Quebec,
  Russia, Crimea, Cuba, Iran, North Korea and other comprehensively
  sanctioned jurisdictions. Egypt is not excluded.
- No purchase or payment is necessary to enter or win.
- Payout: monetary prizes are mailed or sent electronically to the
  winner's bank account only after winner forms are returned (within
  10 business days of being sent); delivery within 60 days of completed
  forms. Winner pays wiring/exchange fees and own taxes; non-US winners
  complete form W-8BEN.
- Submission must include: the public site URL (conforming `.json` agent
  network + browser runtime + interaction interface, optional BYOK
  interface), a text description, a demonstration video under two minutes
  showing the project in a browser with the entrant explaining it
  (publicly visible on YouTube), and one or more screenshots.
- Existing projects must have been significantly updated after
  11 Nov 2026, with the update explained (see below).
- Stage One is pass/fail conformance as an open agentic website.

## Project

**Title:** SheetMetal Agent
**Tagline:** A front agent for sheet-metal work that delegates blank
estimating, sheet nesting and 8D quality planning to specialist agents,
grounded in deterministic calculations on the page itself.

**Description (paste-ready):**

> SheetMetal Agent turns a sheet-metal calculator page into an open
> agentic website. The published network (`sheetmetal_quote_network`) has
> a front agent that delegates each request to one of three specialists:
> a quote estimator (flat blank size including kerf and bend allowance,
> area and weight per part and per order), a nesting planner (shelf-row
> layouts of identical parts on a sheet, parts per sheet, sheets needed,
> utilization), and a quality agent that drafts an 8D plan (D1–D8) for a
> stated defect without claiming a root cause.
>
> Every answer is grounded in a registered read-only site action
> (`website_estimate_blank`, `website_plan_nesting_shelf`,
> `website_draft_8d_plan`, `website_get_sheetmetal_state`) that runs the
> same deterministic code as the page's own buttons, and refuses unknown
> materials, missing dimensions or parts that cannot fit instead of
> guessing. The reference browser runtime runs the network in the
> visitor's browser with the visitor's own LLM key (hosted Otari by
> default, or any OpenAI-compatible provider in the AI model settings);
> the host pays for no inference and keys go only to the chosen router.
> Through the action bridge, other agent sites can call the same four
> reads from their own pages. Limits are
> stated on the site: estimates only, shelf layouts of identical
> rectangles without rotation, and no peer networks are linked in this
> entry.


**What changed during the submission period (existing-work rule):**
The underlying sheet-metal calculations existed earlier as local
JavaScript tools in AI Manufacturing Tools. During the submission period
they were packaged as an open agentic website: a portable multi-agent
network published as resolved JSON with a HOCON source, the reference
browser runtime, registered site actions shared by the page buttons and
the agents, an action bridge for cross-site calls, and validation with
the organisers' own build script, partner check and conformance check
(full Stage 1 PASS, scripted model).

**Peer story (honest):** No peer network is linked. `peer_policy` is
closed with an empty `allowed_peers`; the runtime's consent-gated
peer-calling is supported by the spec and runtime but not demonstrated
here. This site is callable by others through its bridge.

## Demo video script (under 2 minutes, entrant narrates)

Record the browser at the hosted URL. Enter your own provider key in
**AI model settings** first (never show a real key on camera; use a
throwaway key with a low limit, on the hosted HTTPS site).

1. (0:00–0:15) "This is SheetMetal Agent, an open agentic website for
   sheet-metal estimating." Show header and published artifacts links.
2. (0:15–0:50) Ask: "Estimate the blank size and weight for a 480 by
   320 mm part in 1.5 mm stainless steel, quantity 10, with a 3 mm
   kerf." Show the front agent delegating and the answer: 483 × 323 mm,
   1.849 kg per part. Point at the agents panel.
3. (0:50–1:20) Ask: "How many of those blanks fit on a 2000 by 1000 mm
   sheet, and how many sheets for 10 parts?" Show 12 per sheet,
   1 sheet, utilization.
4. (1:20–1:45) Ask: "Laser-cut panels arrive with burrs on one long
   edge. Draft an 8D plan." Show the D1–D8 draft and say step D4 needs
   measured evidence — no root cause is claimed.
5. (1:45–2:00) Close: "Estimates only, visitor brings their own model
   key, and the same calculations power the buttons on this page."

Upload as public (unlisted is not public) on YouTube; no copyrighted
music or third-party trademarks.

## Screenshots

In `screenshots/` (taken from the validated local build; retake on the
hosted URL if preferred):

- `01-quote-result.png` — direct quote calculation result
- `02-8d-draft.png` — 8D plan draft result
- `03-assistant.png` — assistant mounted, "4 website actions connected"

## Remaining steps (entrant sign-ins — the only blockers)

1. **Approve this exact pack** and the accounts used: GitHub `Yousif5991-max`, hosting, YouTube
   and Devpost under the entrant's existing Google/GitHub sign-ins. No new
   mail accounts are needed and none were created.
2. **Host + repo:** create a public GitHub repo (suggested name
   `sheetmetal-agent`), push this folder, enable GitHub Pages (HTTPS) —
   or any static host that serves `Access-Control-Allow-Origin: *` on
   `agent-manifest.json`, `*.network.json`, `links.json`, `agent-mcp.json`
   and `bridge/`. Keep the site live and free through judging (ends
   18 Jan 2027).
3. **Re-validate the hosted URL:**
   `node conformance/check_site.mjs https://your-host.example/`
   (needs Node 22+ and Chrome; a real-model pass needs an Otari key in
   `CONFORMANCE_OTARI_API_KEY` — optional).
4. **Demo video:** record per the script above with the entrant's own
   narration and key, upload publicly to YouTube.
5. **Devpost:** Join the hackathon and submit before
   11 Jan 2027 8:00 am PT: site URL, video URL, screenshots, description
   above. Aim to submit by 10 Jan Cairo time.

Known untested item: the live-model path against a real provider
endpoint (conformance used its scripted model). The demo recording in
step 4 is the first real-key run; use a low-limit key.
