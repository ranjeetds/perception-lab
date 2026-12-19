# Perception Lab

[Try the hosted lab](https://perception-lab.ranjeetrdhumal.workers.dev/) · [Open the comparison editor](https://perception-lab.ranjeetrdhumal.workers.dev/wind-tunnel) · [Read the guide](https://perception-lab.ranjeetrdhumal.workers.dev/guide)

What does an AI reader get wrong about a page, and does an edit help? Perception Lab turns that question into a paired experiment. It runs independently with no parent application or customer account required.

## Start with one decision

[Replay the full-page benchmark](https://perception-lab.ranjeetrdhumal.workers.dev/benchmark) without an account. One edit earned 18 of 18 shortlist entries on a buyer question and still failed the release check. Inspect the sources and lost ranks, then try a live comparison below.

[Protocol, architecture and limitations](BENCHMARK.md) · [Three-model CLI](PORTFOLIO.md) · Run `node replay.test.mjs` with Node 22 for a free offline check.

## Run a comparison

1. In **AI Observatory**, enter https://www.sqlite.org/about.html and select **Analyze page**. The lab extracts reference claims and generates buyer questions. Inspect the quoted passages first.
2. Select a model verdict to compare its answer and rationale with the reference. Missing evidence, unsupported quotes and model failures are visible.
3. Choose **Write and test revisions** to run **AI Wind Tunnel**. It tests the original and revised samples using the same questions. Check regressions even when the aggregate score looks good.
4. Try the fictional **Pricing regression** preset to isolate a single change. Export JSON for inspection or print a report. Use the workspace to opt into browser-local saves.

In manual fact checks, a scored match requires a value supported by the page excerpt and agreement with the reference under limited normalization. Different wording may require review even when it means the same thing. A page can itself be wrong. These are single-sample comprehension tests, not consumer search rankings or independent verification of a product.

## Fireworks Ultra-fast Buildathon

This standalone project was built during the December 2026 event. A pre-existing commercial workflow motivated the problem. Its separate integration, proprietary application code and client data are outside this entry. The public project includes both tools, scoring, UI, fetch logic, tests and deployment code. No external private code is needed to run it.

Development used AI coding assistance including Codex and Claude Code with **Fireworks Nexus Auto**. Nexus Auto produced the initial disagreement summarizer. We corrected its distinct-value count into a boolean flag and added tests. The local experiment adapter also invokes two Ultra-fast model selections through Nexus, with tool access disabled and separate inputs per version. The reading prompt omits the reference answers. No model weights are distributed.

| Runtime | Readers | URL workflow |
| --- | --- | --- |
| Local Nexus CLI | DeepSeek V4.1 Flash Ultra-fast and Kimi K3.1 Pro Ultra-fast | 6,800 characters, model-assisted editorial suggestions with source sentence highlights as fallback |
| Live Fireworks serverless | DeepSeek V4.1 Flash and GLM 5.3 Flash | 4,000 characters, up to four questions and repeated comparisons |
| Optional Cloudflare Workers AI | Mistral Small 3.1 and Llama 3.1 | 4,000 characters, up to four reference questions and source sentence highlights |

The hosted demo uses its own bounded inference service so visitors never need the builder’s credentials. The two runtimes share the input protocol, grading and UI. Results can differ. Built with Llama. See [Llama 3.1 terms](https://www.llama.com/llama3_1/license/) and [model documentation](https://developers.cloudflare.com/workers-ai/models/). Provider terms apply.

## Local development

Use Node 22 or later. Install Claude Code and follow the [Nexus setup guide](https://docs.fireworks.ai/nexus/quickstart) to connect it to your own account. Confirm the model IDs in engine.mjs are available with your plan. Run in a dedicated environment if you also use other agents.

```sh
npm ci --ignore-scripts
npm test
nexus claude status
npm start
```

Open http://127.0.0.1:8098/. The local runner needs the claude executable on PATH. Use the default unset LAB_TOKEN for this server. The optional service mode is for loopback API calls only. Do not expose it to the internet. Never commit keys, exported reports or local configuration.

## Reproduce the checks

The offline tests cover scoring, uncertainty, duplicates, URL validation and HTML extraction. For a browser test, install Playwright locally and start the server first.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node live-check.cjs https://www.sqlite.org/about.html
```

This uses actual model quota. Set LAB_URL to the hosted origin to test that runtime. The check rejects a loopback target, scans the page, verifies quotes, runs selected revisions, exports evidence, opens history and checks mobile width. Results go into the ignored private directory. Running verify.mjs separately checks the fictional ambiguous, clear and price-regression fixtures with Nexus.

## Observed results · December 18, 2026

These counts are from paired retests. A is the fresh control run, which can differ from the first inspection. Different questions can be generated in each session.

| Runtime | Page | A matches | B matches |
| --- | --- | ---: | ---: |
| Nexus | SQLite About | 4/12 | 4/12 |
| Nexus | Python About | 8/12 | 7/12 |
| Workers AI | SQLite About | 6/8 | 6/8 |
| Workers AI | PostgreSQL About | 2/6 | 0/6 |

On the hosted SQLite test, one gained match and one lost match cancelled out. The PostgreSQL comparison included unsupported quotes and overlapping answer spans. Zero exact matches does not mean all answers were factually wrong. Python's crawler rules could not be checked from the hosted runtime, so we skipped that hosted page. The local Nexus run succeeded.

### Follow-up accuracy audit

With the revised prompts and scoring, paired browser tests gave 12/12 → 12/12 on Python About via Nexus and 7/8 → 7/8 on SQLite About via Workers AI. The SQLite question incorrectly asked about typical size when the page described a possible size. Discovery now filters that unsupported assumption. Repeating six older SQLite questions on the saved page through Nexus gave 8/12 → 8/12.

For PostgreSQL About we corrected the extracted reference to preserve “at least” and replayed both versions with the same three questions. Hosted results went from 4/6 to 5/6. Adding full source statements restored a verifiable PostGIS citation for Llama. Mistral still dropped the lower-bound qualifier. Keep the original pending review. On the identical pair through Nexus, rescoring the saved replies with quoted denominators accepted gave 6/6 on both versions. The apparent gain from shortening a count was purely wording.

These are small paired observations. Changes in questions or scoring across experiments cannot establish copy improvement. The recommendation requires a confirmed gain, complete paired results and all revised readings supported. Check every reference against its context before relying on a score.

## Deployment and boundaries

Use `LAB_PROVIDER=fireworks node build.mjs` when deploying with a Fireworks secret. For the optional Workers AI version run `node build.mjs` and deploy with `npx wrangler deploy -c wrangler.jsonc` to a Cloudflare account with Workers AI and SQLite Durable Objects available. Use a unique Worker name and rate-limit namespace. See worker.mjs for the shared daily budget, per-IP throttling, origin checks and request limits. The budget conservatively estimates usage and is independent of other applications' usage on the account. Calls can time out or encounter provider limits. The hosted service accepts public HTML or plain text, checks robots rules, restricts redirects and never runs scripts from submitted pages. It cannot read login-only or JavaScript-only pages.

Results stream as newline-separated JSON over POST /api/v1/observe and /api/v1/experiments. See client.mjs and protocol.mjs. Model output is untrusted. The lab does not publish edits. Use public material only. Text and questions are processed by the chosen provider. Browser history is opt-in for persisted storage. The hosted counter stores the day and usage total, not submitted content.

## Optimisation and cost reporting

Choose **Write and test revisions** after a URL audit. One model authors new buyer scenarios directly from the page and another solves them without seeing proposed answers. The writer receives no answer key. It replaces unique passages at their original offsets. Overlapping edits, changed numeric expressions, missing bounds and rejected claims are discarded. The second model checks replacements for lost information. Inspect each passage in context before publishing.

The first two readers diagnose the original on development cases. If a complete decision only lacks price evidence, a blind source extraction checks the excerpts separately. A verified extraction is labelled separately and never overwrites the first score. A mismatch with both operands present triggers a calculator comparison. Missing units or an unclear passage can trigger an edit. These diagnoses are heuristics. A draft must improve development answers without losing a supported result. If development reveals no copy problem, or no draft improves the page, two verification trials evaluate only the original. The first draft gets source passages and guidance based on development failures. Later drafts use development cases and reader feedback. The final half of cases (rounded up) is reserved for validation. Refinement stops after a perfect development score or three attempts. Each version is evaluated independently. Readers receive only the page and buyer situations. Each decision needs the correct outcome, an exact passage and a rationale applying the relevant constraints. A model checks the rationale and passage against the reference rule without reader names or version labels. This reviewer is also one of the two model families, so correlated errors remain possible.

When a draft qualifies, two fresh trials test the original and finalist. The recommendation requires zero losses, a fully supported revised score and a repeat gain on the same reserved question and model. An explanation moving from review to supported alone cannot qualify. A hosted scan plus optimisation uses up to 33 calls before retries. The system does not publish page changes.

### Previous summary-based engine

On December 18, 2026 the Nexus pricing-page tests gave Buffer 9/12 vs 9/12 and 8/12 vs 8/12, and Basecamp 8/12 vs 8/12 twice. Buffer lost two previously supported readings across the trials despite unchanged totals. Both originals were retained.

The Worker selects Fireworks serverless when the FIREWORKS_API_KEY secret is present. Without it the Worker uses Workers AI. Provider errors never trigger a silent fallback. Use a dedicated inference-only credential, set a provider-side budget and verify model availability. The Fireworks path reserves up to 600 lifetime attempts with an additional $0.43 usage allowance from the introduction of metering. Each request reserves $0.011, with unused allowance released on measured usage and failed requests retaining their reservation. The usage panel multiplies returned prompt and completion counts by published model rates. This omits any discounts, other fees or billing adjustments. Reconcile against the provider ledger before quoting an actual price.

### Business-page evaluation · December 18, 2026

We took 15 public business-page excerpts and completed two validation trials on 11. Nine used DeepSeek and GLM on Fireworks serverless. Two used the local DeepSeek and Kimi adapter after the hosted provider throttled requests. Four sites lacked complete results. Each trial used two readers and four questions, of which two were reserved. The unedited pages scored 146/176 and the finalists scored 132/176 under the run-time scoring rules. Basecamp gained one supported answer twice. No draft passed the full publication check.

A subsequent replay of the same answers with billing-period, punctuation and unit normalization gave 155/176 and 154/176 respectively. This is a sensitivity check. We have no evidence of a consistent overall lift. The tests measure comprehension of sampled text only. The field runs used saved captures with the model adapters. The separate public browser run completed the original audit but encountered a Fireworks throttle before the comparison finished.

### In-place buyer test · 15 saved business excerpts

We reused the same 15 public-page captures and generated four scenarios per site before editing. On Nexus, Kimi proposed buyer cases and DeepSeek checked the answer key. Both read the original and revision twice. DeepSeek assessed anonymised explanations, so the grading model was also a reader. The live Fireworks serverless configuration uses DeepSeek for scenario generation and GLM for key review. Model judgments are fallible and these are frozen snapshots.

| Measure | Original | Edited |
| --- | ---: | ---: |
| Decisions agreeing with the scenario key | 240/240 | 240/240 |
| Supported decisions, trial 1 | 114/120 | 117/120 |
| Supported decisions, trial 2 | 113/120 | 116/120 |
| Supported decisions, reserved cases only across both trials | 114/120 | 118/120 |

Ten original pages had perfect support in both trials. Fathom and Netlify improved support twice. Basecamp and Brevo each lost a supported answer in one trial. No edit passed the full recommendation rule. We observed an aggregate support gain in both trials, with no gain in decision accuracy. The earlier fact-extraction benchmark uses a different task and scoring method.


### Quantitative buyer checks

On pricing pages, two models must independently identify the same pair of prices and currency with literal excerpts. If this fails the lab tries qualitative decisions instead. Four quantitative scenarios vary the order of the units, adjustments and budget boundaries. Readers get only one version and the questions. The scorer uses integer millionths to check totals and compares both raw rates and literal excerpts. A correct decision alone earns no supported pass. An improvement in citations alone cannot qualify a quantitative rewrite for release.

These are controlled comprehension checks. Review unit labels, scope and plan eligibility manually before acting. Matching a number in an excerpt does not guarantee that the excerpt identifies the right plan. Repeated readings reuse the same two model families and are not independent human validation.
