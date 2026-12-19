const brand='<a class="brand" href="/"><span aria-hidden="true">◎</span> Perception Lab</a>'
const links=[['/observatory','Observatory'],['/wind-tunnel','Wind Tunnel'],['/benchmark','Benchmark'],['/guide','Guide'],['/privacy','Privacy']]
const nav=links.map(([url,text])=>`<a href="${url}">${text}</a>`).join('')
const matrix=`<div class="panel"><div class="spread"><strong>Fern Desk</strong><small>Illustrative test</small></div>
<h3>Which plan includes SSO?</h3>
<div class="quote">“Try Starter or Pro free for 14 days. SSO is included with <mark>this plan</mark>.”</div>
<div class="grid"><small>Reader</small><small>Original</small><small>Revision</small><strong>DeepSeek</strong><em>Unclear</em><b>Pro ✓</b><strong>Kimi</strong><em>Unclear</em><b>Pro ✓</b></div>
<div class="rule"></div><div class="spread"><span>Matching answers</span><strong>4 / 6 → 6 / 6</strong></div>
<div class="bars"><i></i><i></i><i></i><i></i><i></i><i></i></div>
<a class="more" href="/wind-tunnel">Test the example yourself →</a></div>`
const form=`<form action="/observatory"><input name="url" aria-label="Public website URL" placeholder="yourcompany.com/pricing" maxlength="1600" required><button>Open in Observatory →</button></form><p class="note">Review the URL before running. No automatic model calls.</p>`
const home=`<div class="hero"><div><small class="red">AI content testing</small>
<h1>What will AI tell <span>your buyers?</span></h1>
<p>Find the claim an AI reader missed. Test a clearer version against competing pages and see which buyer decisions change before you publish.</p>
${form}<a href="/benchmark" class="more">Replay 540 buyer decisions →</a></div>
<div class="visual">${matrix}</div></div>
<section><small>One workflow · Two tools</small><h2>From a buyer question to a tested edit.</h2>
<div class="pair"><article><small>01 / Observe</small><h3>AI Observatory</h3><p>Start with a public page. Trace each extracted answer to a passage, compare model interpretations and investigate gaps.</p><a href="/observatory">Inspect a website →</a></article>
<article><small>02 / Experiment</small><h3>AI Wind Tunnel</h3><p>Change a sentence and rerun the same questions. Spot regressions and see which improvements survive a second reading.</p><a href="/wind-tunnel">Compare two drafts →</a></article></div></section>
<section><small>Measurement</small><h2>What does a better score mean?</h2>
<p>More answers matched your reference text in this test. A model can repeat an incorrect claim accurately. Check important claims against a trusted record before publishing.</p>
<a href="/guide">Read the testing guide →</a></section>`
const sample=`<small class="red">Sample report · Fictional pricing page</small><h1>One vague phrase. Two uncertain readers.</h1><div class="pair"><div>${matrix}</div><div><h3>What changed?</h3><p>Replace “this plan” with “Only Pro includes SSO.” Keep the monthly price and trial length unchanged.</p><h3>What stayed correct?</h3><p>Both readers still returned $29 per month and 14 days. All six readings now match the three approved facts.</p><p>This illustration uses invented plan data. A fresh run may differ.</p><a href="/wind-tunnel">Try this experiment →</a></div></div>`
const guide=`<small class="red">Field guide</small><h1>Run a useful test.</h1>
<h3>1. Pick a decision</h3><p>Choose a page that answers a concrete question about cost, eligibility or a product limit. Observatory reads the first 6,800 characters of extracted public text. For a private draft, use a sanitized excerpt you have permission to send.</p>
<h3>2. Verify the reference</h3><p>Open the source passages and check them against the actual product. Edit the reference answers if the page itself is wrong. A clear quote proves what the page says, not whether the claim is true.</p>
<h3>3. Compare the same questions</h3><p>After a URL audit choose Write and test revisions. Separate model calls create buyer situations and check the answer key. Wind Tunnel checks the original first. It verifies missing price evidence separately and uses a calculator for numeric discrepancies. The original answer remains visible. When the source needs clarification, the writer replaces passages in place and uses feedback from development cases only. The readers decide if each requirement is met and explain why. A reviewer checks the evidence and reasoning. Two trials test the finalist including reserved cases. You can also compare a manual edit. A correct result requires an answer and matching evidence. Review marks wording that needs interpretation. Missing information and model errors are tracked separately.</p>
<h3>4. Check for regressions</h3><p>Inspect lost matches before publishing. Repeat uncertain results and export a report for your team. The app never changes your website.</p>
<details><summary>How much usage does a run consume?</summary><p>A URL scan requests four or five model calls. A manual inspection uses two, and a comparison uses four. Optimisation uses up to 48 additional calls before retries, including evidence checks. Automatic runs are optional. Check your Nexus allowance before testing.</p></details>
<details><summary>What if a site blocks extraction?</summary><p>Use a public HTML page or paste authorized text. Login screens, scripts and restricted pages can prevent extraction.</p></details>${form}`
const privacy=`<small class="red">Data handling</small><h1>Your work stays under your control.</h1><h3>What leaves your browser</h3><p>The local server requests the URL and crawler rules. It sends the sampled text, context and questions through the configured Nexus connection. Model-assisted editing uses extracted claims and readings. Manually entered reference answers are scored on the local server.</p><h3>What stays on this device</h3><p>History starts in this tab. If you enable local saves, up to twelve recent runs persist in this browser profile. They include page text, URLs, questions and outputs. Anyone using that profile may see them. Clear saved runs from the workspace. Exported files must be deleted separately.</p><h3>Before you run</h3><p>Remove confidential text, personal information and access tokens. Only submit content you have permission to process. This local lab does not publish edits or execute code from the page.</p><a href="/observatory">Open workspace →</a>`
const workspace=`<small class="red">Local workspace</small><h1>What are you testing?</h1><div class="pair"><article><small>AI Observatory</small><h3>Inspect a public page</h3><p>Find out which questions a buyer can answer from your content.</p>${form}</article><article><small>AI Wind Tunnel</small><h3>Test a change</h3><p>Check the same facts against two versions before approving an edit.</p><a href="/wind-tunnel">Start a comparison →</a></article></div>
<section><div class="spread"><h3>Saved on this browser</h3><button id="keep">Enable local saves</button></div><p class="note">Opt in to keep up to 12 reports on this device, including text and evidence. Turning this off removes the stored copies.</p>
<input class="search" id="find" type="search" placeholder="Filter by page or question" aria-label="Filter saved runs"><div id="list"></div></section><script type="module" src="/workspace.mjs"></script>`
const results=`<div class="trial"><small class="red">Recorded experiment　/　Fireworks serverless</small>
<h1>What changed the shortlist?</h1>
<p>Inspect the same buyer decision across three models and every supplier order. Replay uses saved responses and spends no credits.</p>
<label>Experiment<select id="study"><option value="0">Full pages · independent buyer questions</option><option value="1">Short excerpts · targeted questions</option></select></label>
<div id="measures"></div><p id="method"></p>
<div class="panel"><small>01　/　Choose a supplier</small><div id="firms"></div>
<label>Buyer question<select id="case"></select></label>
<h3 id="verdict"></h3><div id="scores"></div><p id="citation" aria-live="polite"></p>
<small>Rank before → after · Green marks new entries citing a mapped addition. Red marks a loss.</small></div>
<section><small>02　/　Inspect the edit</small><h2>Trace each claim to its source.</h2><div id="changes"></div></section>
<section><small>03　/　Execution</small><h2>72 ballots, 10 questions each.</h2><div id="timing"></div>
<p>Three models × six orders × four page combinations. Each fully edited ballot is paired with three single-supplier controls. Orders share the same questions. Model choices can be wrong. These comparisons measure simulated shortlists, not public rankings.</p>
<button id="export-run">Download ballots ↓</button>　<a href="https://github.com/ranjeetds/perception-lab">Audit the code ↗</a></section>
<section><h2>Try your own page.</h2>${form}<a class="more" href="/wind-tunnel">Edit a test case in Wind Tunnel →</a></section></div><script type="module" src="/results.mjs"></script>`
const pages={'/benchmark':['Benchmark',results],'/workspace':['Workspace',workspace],'/':['AI content testing',home],'/guide':['Testing guide',guide],'/privacy':['Privacy',privacy],'/sample':['Sample report',sample]}
export function page(path){
 const item=pages[path];if(!Array.isArray(item))return null
 return `<!doctype html><html lang="en"><head><title>${item[0]} · Perception Lab</title><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/pages.css"></head><body><header>${brand}<nav>${nav}</nav><a class="cta" href="/workspace">Workspace ↗</a></header><main class="${path==='/'?'home':'inner'}">${item[1]}</main><footer>${brand}<nav>${nav}</nav></footer></body></html>`
}
