# Would you publish this change?

[Open the interactive replay](https://perception-lab.ranjeetrdhumal.workers.dev/benchmark). Inspect Healthchecks.io on the duration question. A clarification about Grace Time earned all 18 new selections. The same page lost five ranks across the question set. Hold the release.

## Reproduce the scoring

Use Node 22. Run `node replay.test.mjs` from a clean clone. It needs no key or network. The browser and test import the same recorded ballots and scorer. Download the replay JSON for all 540 comparisons. The test rejects missing ballots and duplicate suppliers.

| Full pages · December 19, 2026 | Before | After | New entries citing mapped edits | Lost ranks |
| --- | ---: | ---: | ---: | ---: |
| DeepSeek V4.1 Flash | 55 | 64 | 11 | 8 |
| GLM 5.3 Flash | 59 | 74 | 10 | 11 |
| Kimi K3 | 36 | 59 | 23 | 4 |
| Total | 150 | 197 | 44 | 23 |

There were 63 newly occupied positions. 44 cited the addition mapped to that question. Of 150 incumbent positions, 16 disappeared and seven fell a rank. No supplier passed. This does not prove that the changes caused every shift. Model variability and the positions of passages matter.

## Design

DeepSeek received only the category “scheduled job monitoring” and generated ten procurement questions. We locked these before selecting the new edits. We had previously studied these suppliers. Questions were independent of the pages, while edits were informed by the questions. The full visible-text baselines came from the Healthchecks.io homepage, Monitor.io cron monitoring page and Dead Man’s Snitch homepage. A static HTML extraction removed scripts, navigation, style, SVG and footer elements and collapsed whitespace. Page hashes, lengths, source URLs, source excerpts and all additions are in ballots.mjs. The complete third-party page texts are omitted. Re-fetching may yield different content.

We added three sourced passages per business. Each model received all ten questions together and chose zero to two suppliers per question, citing one passage ID per supplier. The six supplier orders each have four ballots per model. Compare the all-edited ballot with each single-page rollback. Competitors stay fixed. Brands can appear in the original text. Decisions are correlated.

A new cited entry requires an absent baseline, a new position and a citation to an addition mapped to the question. It is a model choice, not an independent fact check. For release require 18/18 entries and zero rank losses on that supplier's entire question set. Keep all failures, including when an old unsupported answer disappears.

Fireworks serverless used temperature 0.1, low reasoning for GLM and no extended reasoning for the other two readers. We retried malformed ballots including duplicate supplier IDs. Final formatting retries constrained the response encoding to valid ID combinations. Neither the scoring gate nor pages changed. For 72 valid ballots we logged 206 completed provider responses across interrupted batches including format retries. Wall time from first request to last response was 219 seconds, including pauses. Summed request time was 662 seconds with at most six calls in flight. This is not a measured serial speedup. The separate question generation request is excluded from timing.

The short-excerpt replay is a different study. Its questions targeted known features, with zero starting positions. Of nine unanimous pairs, two did not fully answer the requested procedure or numeric threshold. Neither study measures public search rankings, customers or conversion.

## Execution paths

```mermaid
flowchart LR
  URL[Public page] --> A[Observatory]
  A --> B[Source checks]
  B --> C[Wind Tunnel]
  C --> D[Paired model reads]
  D --> E[Evidence and rank checks]
  F[Saved benchmark votes] --> G[Local replay scorer]
  G --> H[Inspect or export]
```

The hosted editor makes live two-reader requests. Benchmark replay is offline after loading. For a separate paid three-model workflow with your own verified inputs, see [Portfolio verification](PORTFOLIO.md). Use the exact model IDs listed in the export. Repeating inference is stochastic.
