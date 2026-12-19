# Three-model release review

In Wind Tunnel, verify two needs per supplier and use **Save need for three-model review** for each. Use the same frozen original for each pair. Keep exports private. Supply one JSON array or six comma-separated filenames. Provide prior questions or evidence as the last argument for reuse checks.

With FIREWORKS_API_KEY set in your local environment, run

    node verify-portfolio.mjs a.json,b.json,c.json,d.json,e.json,f.json report.json previous.json

Inference is billable. The default 160 request limit allows one full round plus retries. PORTFOLIO_CALL_LIMIT can adjust the ceiling. Three draft attempts maximum. Failed or incomplete runs cannot release copy.

Open **Three-model release review** in the competitive test and select the report. Use only trusted local files. Scores are computed from the answers and page variants. This does not authenticate the provider or independently verify the truth of a source. Review the exact citations and buyer intent before publishing.

Each of six questions tests the joint page and six controls. Each control switches only one business back to its original or earlier evidence. A successful release needs 18 new shortlist appearances per need against the original, with no rank losses across the full set against either control. Model responses share contexts. These are simulated outcomes and do not measure traffic or conversion.

Each output path has a private .partial directory of request-matched responses. Resume interrupted runs with the same output path. Use a new output path for an independent test. The request limit applies per invocation. The runner requests low reasoning on GLM and disables extended reasoning on Kimi and DeepSeek.
