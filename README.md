# Perception Lab

[Try the hosted lab](https://perception-lab.ranjeetrdhumal.workers.dev/) · [Open the comparison editor](https://perception-lab.ranjeetrdhumal.workers.dev/wind-tunnel) · [Read the guide](https://perception-lab.ranjeetrdhumal.workers.dev/guide)

What does an AI reader get wrong about a page, and does an edit help? Perception Lab turns that question into a paired experiment. It runs independently with no parent application or customer account required.

## Try it in two minutes

1. In **AI Observatory**, enter https://www.sqlite.org/about.html and select **Analyze page**. The lab extracts reference claims and generates buyer questions. Inspect the quoted passages first.
2. Select a model verdict to compare its answer and rationale with the reference. Missing evidence, unsupported quotes and model failures are visible.
3. Choose **Test selected fixes** to run **AI Wind Tunnel**. It tests the original and revised samples using the same questions. Check regressions even when the aggregate score looks good.
4. Try the fictional **Pricing regression** preset to isolate a single change. Export JSON for inspection or print a report. Use the workspace to opt into browser-local saves.

A scored match requires a value supported by the page excerpt and agreement with the reference under limited normalization. Different wording may require review even when it means the same thing. A page can itself be wrong. These are single-sample comprehension tests, not consumer search rankings or independent verification of a product.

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

From an audited URL with at least three verified questions, select **Compare two drafts**. The builder uses development excerpts to test a leading summary and a closing list. The next round challenges the leader with a paragraph break around a missed passage. The final two rounds independently reread both the original and finalist. The final third of questions is reserved from candidate generation and selection. These questions come from the same discovery pass, so they are not an external benchmark.

Only accept a draft with a new held-out match in both trials, zero losses and full final support. Two repeats measure repeatability, not statistical confidence. Exports include candidates, all rounds and per-reading results. A URL scan and optimisation together use up to 20 hosted calls.

On December 18, 2026 the Nexus pricing-page tests gave Buffer 9/12 vs 9/12 and 8/12 vs 8/12, and Basecamp 8/12 vs 8/12 twice. Buffer lost two previously supported readings across the trials despite unchanged totals. Both originals were retained.

The Worker selects Fireworks serverless when the FIREWORKS_API_KEY secret is present. Without it the Worker uses Workers AI. Provider errors never trigger a silent fallback. Use a dedicated inference-only credential, set a provider-side budget and verify model availability. The Fireworks path reserves a maximum of 90 model attempts across the deployment lifetime, including failures. The usage panel multiplies returned prompt and completion counts by published model rates. This omits any discounts, other fees or billing adjustments. Reconcile against the provider ledger before quoting an actual price.
