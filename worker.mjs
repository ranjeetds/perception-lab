import {planRows} from './level.mjs'
import {competitionInput,runCompetition} from './competition.mjs'
import {DurableObject} from 'cloudflare:workers'
import robots from 'robots-parser'
import {verifyEvidence,scenarioInput,makeCases,understand,rewrite,editorialInput,propose,validate,grade,extract,instruction,prompt} from './protocol.mjs'

const cloud={Mistral:'@cf/mistralai/mistral-small-3.1-24b-instruct',Llama:'@cf/meta/llama-3.1-8b-instruct-fp8-fast'}
const enc=new TextEncoder()
export class DailyCap extends DurableObject{
 async reserveFireworks(){
  // Lifetime reservation, including failed calls. No daily reset or automatic recharge.
  return this.ctx.storage.transaction(async tx=>{
   const count=await tx.get('fireworksCalls')||0
   const spent=await tx.get('pilotMicros')||0
   if(count>=600||spent+11000>430000)return false
   await tx.put('pilotMicros',spent+11000)
   await tx.put('fireworksCalls',count+1)
   return true
  })
 }
 async settleFireworks(cost){
  if(!Number.isSafeInteger(cost)||cost<0||cost>11000)return
  return this.ctx.storage.transaction(async tx=>{
   const spent=await tx.get('pilotMicros')||0
   await tx.put('pilotMicros',Math.max(0,spent-11000+cost))
  })
 }
 async reserve(amount){
  const day=new Date().toISOString().slice(0,10)
  return this.ctx.storage.transaction(async tx=>{
   const old=await tx.get('usage')
   const used=old?.day===day?old.used:0
   if(used+amount>8500)return false
   await tx.put('usage',{day,used:used+amount})
   return true
  })
 }
}
class Notice extends Error{}
async function read(stream,limit){
 const reader=stream.getReader(), decoder=new TextDecoder()
 let size=0,s=''
 while(true){
  const {done,value}=await reader.read()
  if(done)return s+decoder.decode()
  size+=value.byteLength
  if(size>limit){await reader.cancel();throw new Notice('Page or request too large. Use a shorter excerpt.')}
  s+=decoder.decode(value,{stream:true})
 }
}
function safe(v,host){
 let u
 try{u=new URL(v)}catch{throw new Notice('Enter a valid public website URL.')}
 if(!['https:','http:'].includes(u.protocol)||u.port||u.username||u.password||u.hostname===host||
 !/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(u.hostname)||/\.(local|internal|test|localhost|invalid|workers\.dev)$/i.test(u.hostname))
 throw new Notice('Only public website domains are supported.')
 u.hash=''
 return u
}
async function capture(value,host){
 if(typeof value!=='string'||value.length>1500)throw new Notice('Enter a short public URL.')
 let url=safe(/^[a-z]+:/i.test(value.trim())?value.trim():'https://'+value.trim(),host)
 const request=u=>fetch(u,{redirect:'manual',headers:{'User-Agent':'PerceptionLab/1.0','Accept':'text/html,text/plain'},signal:AbortSignal.timeout(12000)})
 for(let n=0;n<5;n++){
  const robotUrl=new URL('/robots.txt',url)
  let r=await request(robotUrl)
  for(let i=0;i<3&&[301,302,303,307,308].includes(r.status)&&r.headers.has('location');i++){
   r=await request(safe(new URL(r.headers.get('location'),r.url||robotUrl).href,host))
  }
  if(r.ok&&r.body){
   if(robots(robotUrl.href,await read(r.body,300000)).isAllowed(url.href,'PerceptionLab')===false)throw new Notice('The site excludes automated access. Try another page.')
  }else if(![404,410].includes(r.status))throw new Notice('Unable to check crawling rules. Try a canonical URL or paste an authorized excerpt.')
  const res=await request(url)
  if([301,302,303,307,308].includes(res.status)){
   url=safe(new URL(res.headers.get('location'),url).href,host);continue
  }
  if(!res.ok||!res.body)throw new Notice('Website unavailable. Try another page or paste authorized text.')
  const type=res.headers.get('content-type')||''
  const raw=await read(res.body,1200000)
  let text='',title=''
  const links=[]
  const tables=[]
  if(type.startsWith('text/plain'))text=raw
  else if(type.startsWith('text/html')){
   await new HTMLRewriter().on('a[href]',{element(e){if(links.length<600)links.push(e.getAttribute('href'))}}).transform(new Response(raw,{headers:{'content-type':'text/html'}})).arrayBuffer()
   const clean=await new HTMLRewriter().on('script,style,noscript,form,header nav,nav,footer,svg,template,iframe,[hidden]',{element:e=>e.remove()})
    .on('sup',{element(e){e.before('^(');e.after(')')}})
    .on('p,div,br,li,h1,h2,h3,td,th,section,article',{element(e){e.before(' ');e.after(' ')}})
    .transform(new Response(raw, {headers:{'content-type':'text/html'}})).text()
   let rows,cells,cell
   await new HTMLRewriter()
    .on('table',{element(e){rows=[];tables.push(rows);e.onEndTag(()=>{rows=null})}})
    .on('tr',{element(e){cells=[];rows?.push(cells);e.onEndTag(()=>{cells=null})}})
    .on('td,th',{element(e){
     cell={header:e.tagName==='th',span:Number(e.getAttribute('colspan'))>1||Number(e.getAttribute('rowspan'))>1,text:''}
     cells?.push(cell);e.onEndTag(()=>{cell=null})
    },text(t){if(cell)cell.text=(cell.text+t.text).replace(/\s+/g,' ')}})
    .on('title',{text(t){title+=t.text}})
    .on('body',{text(t){text+=t.text}})
    .transform(new Response(clean,{headers:{'content-type':'text/html'}})).arrayBuffer()
  }else throw new Notice('Use an HTML or text page.')
  text=text.replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim()
  if(text.length<60)throw new Notice('Too little readable text. Try a static page.')
  return {links,plans:planRows(tables),searchText:text.slice(0,32000),title:title.slice(0,150),url:url.href,text:text.slice(0,4000),total:text.length,at:new Date()}
 }
 throw new Notice('Too many redirects.')
}
async function ask(env,model,sys,data,send){
 const body=JSON.stringify(data),max_tokens=1100
 const bytes=enc.encode(body+sys).length
 if(bytes>20000)throw new Notice('Use a shorter page or fewer questions.')
 if(env.FIREWORKS_API_KEY){
  if(!await env.CAP.getByName('global').reserveFireworks())throw new Notice('Fireworks pilot limit reached.')
  if(data.questions)sys=sys.replace('Return a JSON array','Return a JSON object containing an "answers" array').replace('Start with [ and end with ].','')
  const request=()=>fetch('https://api.fireworks.ai/inference/v1/chat/completions',{
   method:'POST',signal:AbortSignal.timeout(data.tasks||data.pages||data.suppliers||data.questions&&data.text?150000:90000),
   headers:{Authorization:'Bearer '+env.FIREWORKS_API_KEY,'Content-Type':'application/json'},
   body:JSON.stringify({model,reasoning_effort:model.includes('deepseek')?'none':'low',response_format:{type:"json_object"},temperature:0.1,max_tokens:model.includes('glm')&&(data.tasks||data.pages||data.suppliers||data.questions&&data.text)?7600:3000,messages:[{role:'system',content:sys},{role:'user',content:body}]})
  })
  let response=await request()
  if(response.status===429||(response.status===402&&/rate limited/i.test((await response.clone().text()).slice(0,800)))){
   const wait=Number(response.headers.get('Retry-After'))||20
   if(wait<=30&&wait>0&&await env.CAP.getByName('global').reserveFireworks()){
    send({type:'stage',message:'Fireworks is busy. Retrying once in '+wait+' seconds.'})
    await new Promise(resolve=>setTimeout(resolve,wait*1000))
    response=await request()
   }
   if(!response.ok)throw new Notice('Provider busy. Keep the original and retry in a few minutes.')
  }
  if(!response.ok)throw new Notice('Fireworks returned HTTP '+response.status+'. No provider substitution.')
  const json=await response.json(),u=json.usage
  if(u&&Number.isFinite(u.prompt_tokens)&&Number.isFinite(u.completion_tokens)){
   const [inputRate,outputRate]=model.includes('deepseek')?[0.30,1.20]:[0.15,0.50]
   await env.CAP.getByName('global').settleFireworks(Math.ceil(u.prompt_tokens*inputRate+u.completion_tokens*outputRate))
   send({type:'usage',model,input:u.prompt_tokens,output:u.completion_tokens,listUSD:(u.prompt_tokens*inputRate+u.completion_tokens*outputRate)/1e6})
  }
  if(json.choices[0]?.finish_reason==='length')throw new Notice('Model output was truncated. Try a shorter excerpt.')
  return JSON.parse(json.choices[0].message.content.trim().replace(/^```(?:json)?/i,'').replace(/```$/,''))
 }
 const cost=Math.ceil((bytes+300)*(model===cloud.Mistral?0.032:0.005)+max_tokens*(model===cloud.Mistral?0.051:0.035))
 if(!await env.CAP.getByName('global').reserve(cost))throw new Notice('Demo quota reached. Try again after midnight UTC or use the local build.')
 const output=await env.AI.run(model,{messages:[{role:'system',content:sys+' Respond in valid JSON only.'},{role:'user',content:body}],temperature:0,max_tokens})
 const answer=output.response??output.choices?.[0]?.message?.content
 if(answer&&typeof answer==='object')return answer
 return JSON.parse((answer||'').replace(/<think>[\s\S]*?<\/think>/g,'').trim().replace(/^```(?:json)?\s*|\s*```$/gi,''))
}
async function run(env,body,scan,host,send){
 const models=env.FIREWORKS_API_KEY?{'DeepSeek Flash':'accounts/fireworks/models/deepseek-v4p1-flash','GLM Flash':'accounts/fireworks/models/glm-5p3-flash'}:cloud
 send({type:'start',id:crypto.randomUUID(),at:new Date(),models})
 if(body.competitive){
  const call=(i,sys,data)=>ask(env,Object.values(models)[i],sys,data,send)
  return runCompetition(body.competitive,url=>capture(url,host),models,call,send)
 }
 if(body.buyers){
  const {source,cases}=body.buyers
  const call=(i,sys,data)=>ask(env,Object.values(models)[i],sys,data,send)
  // Fireworks' non-reasoning reader can author a full case set within the output budget.
  const author=env.FIREWORKS_API_KEY?(i,sys,data)=>call(1-i,sys,data):call
  const data=body.buyers.evidenceOnly?await verifyEvidence(source,cases,models,call):cases?await understand(source,cases,models,call):await makeCases(source,author)
  send({type:'buyers',data});send({type:'done'});return
 }
 if(body.editorial){
  const draft=await rewrite(body.editorial,(index,sys,data)=>ask(env,Object.values(models)[index],sys,data,send))
  send({type:'draft',draft});send({type:'done'});return
 }
 let input=body,page,discovery
 if(scan){
  send({type:'stage',message:'Reading public page…'})
  page=await capture(body.url,host)
  delete page.plans;delete page.searchText
  send({type:'stage',message:'Finding claims with exact evidence…'})
  for(const model of Object.values(models)){
   try{
    discovery={...extract(page,await ask(env,model,prompt+' Select four checks only. Use short verbatim quotes.',{page:page.text},send)),model}
    break
   }catch(e){if(e instanceof Notice)throw e}
  }
  if(!discovery)throw new Notice('No verifiable claims returned. Try another page or the manual editor.')
  input=validate({persona:discovery.persona,pages:[page.text],checks:discovery.checks.slice(0,4).map(({question,expected})=>({question,expected}))})
  discovery.checks=discovery.checks.slice(0,4)
  send({type:'source',input,discovery,page})
 }
 const results=[]
 await Promise.all(Object.entries(models).map(async([name,model])=>{
  for(const [index,source] of input.pages.entries()){
   const start=Date.now()
   let rows,error
   try{
    let items=await ask(env,model,instruction+' Start with [ and end with ]. Limit reasons to ten words. Quote the shortest exact phrase that contains the answer.',{buyer:input.persona,page:source,questions:input.checks.map((c,i)=>({id:i+1,question:c.question}))},send)
    if(!Array.isArray(items))items=items.answers||items.results||items.items
    if(Array.isArray(items))items=items.map(item=>({...item,status:item.status?.toLowerCase(),reason:item.reason??'',value:item.value??'',quote:item.quote??''}))
    rows=grade(items,source,input.checks)
   }catch(e){
    if(e instanceof Notice)throw e
    error='Invalid or unavailable model response. Retry this test.'
    rows=input.checks.map(c=>({question:c.question,state:'Error',reason:error}))
   }
   const event={type:'result',name,model,index,ms:Date.now()-start,rows,error}
   results.push(event);send(event)
  }
 }))
 if(scan){
  const checks=discovery.checks
  const edits=propose(page,checks,results)
  send({type:'suggestions',edits,gaps:[]})
 }
 send({type:'done'})
}
export default {async fetch(req,env,ctx){
 const url=new URL(req.url)
 if(!['/api/v1/competition','/api/v1/buyers','/api/v1/rewrite','/api/v1/observe','/api/v1/experiments'].includes(url.pathname))return new Response(null,{status:404})
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')return new Response(null,{status:403})
 if(!(await env.LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'anon'})).success)return new Response('Wait one minute before testing again.',{status:429})
 const scan=url.pathname.endsWith('observe')
 let body
 try{
  body=JSON.parse(await read(req.body,48000))
  if(url.pathname.endsWith('/competition'))body={competitive:competitionInput(body)}
  else if(url.pathname.endsWith('/buyers')){
   body={buyers:scenarioInput(body)}
   if(body.buyers.source.length>4800)throw Error()
  }else if(url.pathname.endsWith('/rewrite')){
   body={editorial:editorialInput(body)}
   if(body.editorial.source.length>4000)throw Error()
  }else if(scan)body={url:body.url}
  else{
   body=validate(body)
   if(body.pages.some(p=>p.length>4800))throw Error()
  }
 }catch{return new Response('Check the inputs and page length.',{status:400})}
 const {readable,writable}=new TransformStream()
 const writer=writable.getWriter()
 const send=e=>writer.write(enc.encode(JSON.stringify(e)+'\n')).catch(()=>{})
 ctx.waitUntil(run(env,body,scan,url.hostname,send).catch(e=>send({type:'failure',message:e instanceof Notice?e.message:'The site or model could not respond. Try again or test a pasted excerpt.'})).finally(()=>writer.close().catch(()=>{})))
 return new Response(readable,{headers:{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}}
