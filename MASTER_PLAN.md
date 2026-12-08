# Photon Mountain · Master Plan

*Rewritten 2026-09-22 in the project's own terms. The 2026-07-14 version was written under an external orchestration system and used its PT/DS/UA vocabulary, which does not match this project's `00_project_system/task_protocol.md`, and it referenced a repository that is not part of this one. Plan only; nothing here builds anything. `00_project_system/tasks.md` remains the source of truth for the queue. This file is the phase-level narrative that a flat queue cannot carry: what order the work goes in, and why.*

## Mission

Photon Mountain is the identity for Colorado's computing-with-light corridor: the Front Range stretch from Boulder through Golden and Arvada to Denver, where the state builds the next computing era on the photon. Silicon Valley was named for the material of the last era. Photon Mountain is named for the medium of the next one.

The project turns that idea into shippable corridor doctrine: a locked brand, verified substance, honest deliverables, and eventually a public presence. Everything ships through the project's own gates, so the corridor's credibility rests on its honesty. It was spun out of Colorado AI on 2026-06-22 and carries none of that project's motto, pillars, logo, or palette.

## Where things actually stand (verified 2026-09-22)

- **Brand: locked and now applied.** `01_doctrine/brand_identity.md` is canonical and carries its own origin record. Tagline "Build with light." Mark: Summit Sun. Palette: Summit Night, Alpenglow, Laser Violet. Type: Space Grotesk, Inter, Space Mono.
- **Substance: reframed, not seeds.** The four Colorado AI seeds became corridor substance on 2026-07-06, each with per-document honesty guardrails and a dated source block.
- **Corridor map: done, and now machine-checked.** 53 markers across four files, with `04_tools/marker_parity.py` enforcing the roster invariant that used to be confirmed by hand.
- **Build pipeline: on-brand.** Closed 2026-09-22. Every color and font comes from `04_tools/brand_tokens.py`.
- **Tooling:** three gate scripts, all standard library, all with self-tests: `voice_lint.py`, `brand_tokens.py`, `marker_parity.py`.
- **Repo: in progress.** Private `photon-mountain` under Colorado-Startups. Plan: `00_project_system/github_setup_plan.md`.
- **Roster verification: done.** Row-by-row re-verification closed 2026-10-08 across all 58 rows, with a delta pass on 2026-11-12 before going public.
- **Deliverable cadence and public presence: undecided.** Nothing in the project files commits to either.

## The phases, in order

### Phase A · Version control (active)

**Goal.** The project under git, with the doctrine gates running locally and in CI.
**Why first now.** It was scheduled last, on the reasoning that the tooling should exist before the repo captured it. That reasoning held until the tooling did exist. Once the build pipeline closed, every further change to the project was a change nobody could review or revert. Paul moved this forward on 2026-09-21.
**Exit.** Repo live and private under Colorado-Startups, full tree pushed, pre-commit hook firing, `local/` and `.venv/` absent from the remote, status recorded in `tasks.md` and `CLAUDE.md`.
**Detail.** `00_project_system/github_setup_plan.md`.

### Phase B · Substance verification closeout

**Goal.** Clear the standing verification debt so every substance document is publication-eligible on demand.
**Exit.** All seven documents in `02_substance/` pass a fresh fact-guardrails run dated within this phase. The company roster has a completed row-by-row re-verification with a dated record in the file. `02_substance/README.md` reflects the new dates.

The roster check is the real work: every row verified by search, confirming the company exists, does what the row says, at the location stated. Rows that fail get corrected or explicitly flagged, never silently kept. This phase gates Phase D.

### Phase C · Deliverable cadence

**Goal.** A repeatable rhythm of corridor deliverables, drawn only from verified substance, each shipped through the gates.
**Exit.** A cadence definition exists in `00_project_system/`, with the open choices resolved: which deliverable types, what frequency, which channels. At least one full cycle has shipped end to end.

Nothing decides this today. Candidate types from existing assets: the corridor one-pager, the launch infographic, map excerpts, substance-doc briefs. The standing rule to write into the definition: every ship re-runs the fact gate that day. Cadence claims about the corridor are re-verified per ship, never recalled.

### Phase D · Go public (done 2026-11-12)

**Goal.** The repo public, and the corridor's materials citable.
**Gated on.** Phase B. Publishing an unverified roster would violate the project's own honesty rule, and once public it can be cited by anyone.
**What it unlocks.** Required checks on pull requests, GitHub's free secret scanning and push protection, private vulnerability reporting, and unmetered standard runners. Protected `main` arrived earlier, through an org ruleset on 2026-11-02.
**Also in scope.** `CODE_OF_CONDUCT.md`, and confirming the license files and OpenStreetMap attribution, since ODbL obligations attach on distribution.

### Phase E · Packaging (optional)

**Goal.** Bundle the pm- skills as an installable plugin, if reuse justifies it.
**Exit.** Either a working plugin, exercised once, or a recorded decision to skip with the reason.

Research on 2026-09-21 weakened the case: `claude-code-action` runs a repository skill directly after a checkout, so the plugin is not needed for CI. Its only remaining value is installability outside this repo. If no second project wants these skills, skip it and record that.

### Phase F · Public presence: photonmountain.co (drafted 2026-11-16)

**Goal.** photonmountain.co live as a static site for people and for AI assistants, drawn only from this repo's own data, with a public scorecard.
**Why now.** The domain photonmountain.co was registered on 2026-11-16 (`01_doctrine/brand_identity.md`). This phase was drafted the same day, ahead of Phase C, because the site reads the same verified substance a cadence would.
**Exit.** The apex loads over HTTPS, `www` redirects, the old Pages map redirects to the new one, and the scorecard reads the live origin. The domain did not resolve on 2026-12-08 (a `curl` from the maintainer's session).

```mermaid
flowchart LR
  W0[Wave 0<br/>CI, scorecard, brand, facts] --> W1[Wave 1<br/>skeleton, data, deploy]
  W1 --> W2[Wave 2<br/>sections]
  W1 --> W3[Wave 3<br/>art and motion]
  W2 --> W4[Wave 4<br/>to goal]
  W3 --> W4
  W4 --> P[Preview] --> Y{Sign-off} --> L[Live]
```

| Decision | Basis |
|---|---|
| Astro static site in `site/`, served by a Cloudflare Worker | Matches the sibling sites; the scorecard reads `.astro` and vitest coverage |
| The repo's files stay the one source for data | `04_tools/marker_parity.py` guards four copies; no fifth |
| No forms, cookies or accounts. Cloudflare Web Analytics only | An information site |
| Preview first on an unlisted, noindex workers.dev link. One sign-off, then the domain attaches | External-facing work needs sign-off (Dependencies, below) |
| Art is AI-made paintings from the brand's art system, imported at a pinned commit, each labeled AI-made with provenance kept. No drawn vector art | Charts, maps and diagrams stay data, not art |
| Footer line 1: "a Colorado Startups project". Line 2: "A joint effort with Colorado Compute" | `01_doctrine/brand_guidelines.md`, section 3 |
| No election, candidate or lobbying content | The brand bars its marks from political material |
| MapLibre bundled from npm, loaded on first touch | Version 6 is ESM only |
| No Markdown content negotiation | It needs a plan tier this project does not use |

| Wave | Steps | State, read from merged pull requests on 2026-12-08 |
|---|---|---|
| 0 Foundations | Workflow timeouts, the CI standard, Dependabot, docs map and health files, scorecard and Process configs, Pages, issue forms, Claude setup, gold and a type scale, a fact pass, zone and repo hardening | Merged: #35, #38, #40, #41, #44, #45, #49, #51, #54, #63, and fact passes #46, #48, #50, #55, #56, #57. Zone and repo hardening are settings, with no pull request |
| 1 Skeleton, data, deploy | Astro scaffold, the data build (53 sites, 58 company rows, 13 anchors), the Worker config, page checks (Playwright, axe, name gate, web tab) | Merged: #59, #65, #69, #72 |
| 2 Sections | Hero and counters, light diagram, town cards, map page, explorer, clocks and versus, the AI layer and `/data/`, a read-only `/mcp` | Merged: #77, #79, #81, #91, #93, #96, #98, #100, #102, #106 |
| 3 Art and motion | Import paintings, crest and loop; render the region art; a hero loop; the world page; depth-layer motion | Merged: #75, #83, #87. Region art, hero loop and motion: no merged pull request found |
| 4 To goal, then live | Split long self-tests; docs to goal; launch-day gates on every page; preview check, then sign-off; cutover | Merged: #110, #111, #112. The rest is open |

| Step rule | Metric it moves |
|---|---|
| Issue filed when the step starts, closed by its pull request within a day | Oldest open issue |
| Pull request says `Closes #n`, a table body under 150 words | Linked issue share, body words |
| 200 changed lines or fewer, lockfiles aside | Pull request size |
| Reviewed at the head commit, merged soon after green | Review at head, green to merge |

| Launch check | How |
|---|---|
| Data whole | vitest: 53 sites, 58 rows, 13 anchors, every figure sourced; `marker_parity.py` passes |
| Site works and is accessible | Playwright and axe in cloud CI at phone and desktop widths; a reduced-motion run shows stills |
| Honest | `pm-fact-guardrails` on launch day, three clocks kept apart |
| AI can use it | `/llms.txt` and a Markdown twin fetch; an MCP client lists the `/mcp` tools and reads one site |
| Live | The apex over HTTPS, the `www` redirect and the old map redirect, read with `dig` and `curl` |

## Dependencies and standing constraints

- **Colorado AI.** The two projects share subject matter with a locked boundary: photonic quantum lives here, the broad quantum-for-materials story and statewide AI policy stay with Colorado AI. Any substance edit that moves a claim across that boundary needs a check against the other project first.
- **Honesty gates.** Every step closes through pm-voice-check and, for anything carrying current-status claims, pm-fact-guardrails. No step is done until its gates pass. External-facing work also needs Paul's sign-off.
- **Server-side gates.** An org ruleset protects `main`, and from Phase D the required checks gate every pull request. The pre-commit hook stays the early, local half of the same gate.
- **Three clocks.** Operating today, opening in 2026, on the horizon. Blurring them is the fastest way to lose a technical audience, and it is the failure mode every gate in this project exists to catch.

## Open questions for Paul

1. **Cadence shape.** Which deliverable types, what frequency, which channels? Phase C cannot start without this.
2. **Roster timing.** Run the row-by-row verification as its own phase, as planned here, or defer it to the first real publication event?
3. **Packaging.** Is there a second project that would use the pm- skills? If not, Phase E is a recorded skip.
4. **Public presence.** Settled 2026-11-16: Phase F is drafted above, ahead of the cadence.
