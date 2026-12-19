import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {page} from './pages.mjs'
await mkdir('dist',{recursive:true})
for(const path of ['/','/benchmark','/results.mjs','/ballots.mjs','/replay.mjs','/sample','/guide','/privacy','/workspace','/observatory','/wind-tunnel','/style.css','/pages.css','/workspace.mjs','/app.mjs','/capabilities.mjs','/parity.mjs','/level.mjs','/competition.mjs','/contest-ui.mjs','/summary.mjs','/scoring.mjs','/client.mjs','/fixtures.mjs']){
 const file=path.slice(1)||'index'
 let s=page(path)||await readFile(file.includes('.')?file:'index.html','utf8')
 s=s.replaceAll("['DeepSeek','Kimi']","['Mistral','Llama']").replaceAll('DeepSeek Flash','Mistral Small').replaceAll('Kimi K3.1','Llama 3.1').replaceAll('Fireworks Nexus','Workers AI').replaceAll('Nexus','Cloudflare Workers AI')
 .replaceAll('local server','hosted service').replaceAll('Local workspace','Browser workspace')
 .replace('What leaves your browser','Hosted demo · What leaves your browser')
 .replace('4–5 calls','Up to 4 calls').replace('four or five model calls','up to four model calls')
 .replace('The local lab','The hosted demo').replace('This local lab','This hosted demo')
 .replace('No automatic model calls.','Live on Workers AI. Built with Fireworks Nexus.')
 .replace('Mistral Small · Llama 3.1','Mistral Small · Llama 3.1 · Built with Llama')
 .replace('Model-assisted editing uses extracted claims and readings.', 'The demo highlights complete statements from source passages. Built with Llama. <a href="https://www.llama.com/llama3_1/license/">Llama 3.1 license</a>.')
 .replaceAll('DeepSeek</strong>','Mistral</strong>').replaceAll('Kimi</strong>','Llama</strong>')
 .replace('The hosted service requests','Submitted pages and questions are processed by Cloudflare Workers AI. The hosted service requests')
 .replace('Only submit content','Use public test data only. Do not submit credentials or personal information. Only submit content')
 .replace('through the configured Cloudflare Workers AI connection','through the hosted model connection')
 .replace('Check your Cloudflare Workers AI allowance before testing.','Shared daily limits apply. For Nexus testing, run the repository locally.')
 .replace('6,800','4,000').replace('8,000','4,800').replaceAll('maxlength="8000"','maxlength="4800"').replaceAll('8,000','4,800')
 .replace('Use a public HTML','Use a public HTML')
 s=s.replaceAll('Mistral Small · Llama 3.1 · Built with Llama','Model names appear with each run')
 .replaceAll('Mistral Small and Llama 3.1','see each run for active models')
 .replaceAll('Cloudflare Workers AI','Workers AI').replaceAll('Workers AI','Fireworks or Workers AI')
 if(process.env.LAB_PROVIDER==='fireworks'){
  s=s.replaceAll('Fireworks or Workers AI','Fireworks AI')
   .replaceAll('Model names appear with each run','DeepSeek V4.1 Flash · GLM 5.3 Flash')
   .replaceAll('see each run for active models','DeepSeek V4.1 Flash and GLM 5.3 Flash')
   .replaceAll('Shared daily limits apply.', 'Shared pilot limits apply.')
   .replace(/ Built with Llama\. <a href="https:\/\/www.llama.com[^>]*>Llama 3.1 license<\/a>\./g,'')
   .replaceAll('Mistral</strong>', 'DeepSeek</strong>').replaceAll('Llama</strong>', 'GLM</strong>')
 }
 await writeFile('dist/'+file+(file.includes('.')?'':'.html'),s)
}
await writeFile('dist/_headers',`/*
  Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'
  Referrer-Policy: no-referrer
  X-Content-Type-Options: nosniff
  Cache-Control: no-cache
`)
