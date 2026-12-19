// node verify-portfolio.mjs verified.json report.json [prior-evidence.json]
// Runs paid Fireworks inference locally. No secrets or raw ballots go to the browser server.
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {portfolio} from './competition.mjs'
const [input,output,prior]=process.argv.slice(2)
const key=process.env.FIREWORKS_API_KEY
const limit=Number(process.env.PORTFOLIO_CALL_LIMIT||160)
if(!input||!output||!key||!Number.isSafeInteger(limit)||limit<1)throw Error('Specify input, output, FIREWORKS_API_KEY and a positive call limit.')
const models=['deepseek-v4p1-flash','glm-5p3-flash','kimi-k3']
const cache=output+'.partial'
await mkdir(cache,{recursive:true,mode:0o700})
let calls=0
async function ask(i,system,data){
 const request={model:'accounts/fireworks/models/'+models[i],messages:[{role:'system',content:system},{role:'user',content:JSON.stringify(data)}],response_format:{type:'json_object'},temperature:.1,max_tokens:i===1?7200:3000,reasoning_effort:i===1?'low':'none'}
 const body=JSON.stringify(request)
 const file=cache+'/'+createHash('sha256').update(body).digest('hex')+'.json'
 try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
 if(++calls>limit)throw Error('Request limit reached. Hold publication.')
 const res=await fetch('https://api.fireworks.ai/inference/v1/chat/completions',{
 method:'POST',signal:AbortSignal.timeout(160000),
 headers:{authorization:'Bearer '+key,'content-type':'application/json'},
 body})
 if(!res.ok)throw Error('Fireworks HTTP '+res.status)
 const packet=await res.json()
 const value=JSON.parse(packet.choices[0].message.content)
 if(!value||typeof value!=='object')throw Error('Incomplete response')
 await writeFile(file,JSON.stringify(value),{mode:0o600})
 return value
}
const entries=(await Promise.all(input.split(',').map(async path=>JSON.parse(await readFile(path,'utf8'))))).flat()
const report=await portfolio(entries,models,ask,prior?await readFile(prior,'utf8'):'',stage=>console.error(stage))
await writeFile(output,JSON.stringify(report,null,2),{flag:'wx',mode:0o600})
console.log(report.scores.every(x=>x.pass)?'All six passed':'Hold publication')
