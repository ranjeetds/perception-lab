import {competitionInput,runCompetition} from './competition.mjs'
import {page} from './pages.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {randomUUID} from 'node:crypto'
import {verifyEvidence,makeCases,understand,scenarioInput,rewrite,editorialInput} from "./protocol.mjs"
import {ask,models,validate,evaluate} from './engine.mjs'
import {capture,discover,suggest} from './site.mjs'
const service=process.env.LAB_TOKEN
const port=service?8099:8098,host='127.0.0.1:'+port
const files=['results.mjs','ballots.mjs','replay.mjs','capabilities.mjs','parity.mjs','level.mjs','competition.mjs','contest-ui.mjs','workspace.mjs','pages.css','index.html','client.mjs','app.mjs','style.css','scoring.mjs','summary.mjs','fixtures.mjs']
let active=false
const starts=[]
createServer(async(req,res)=>{
 const end=(code,message='')=>res.writeHead(code).end(message)
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
 res.setHeader('X-Content-Type-Options','nosniff')
 if(service&&(req.method!=='POST'||req.headers['x-lab-token']!==service))return end(403)
 if(req.headers.host!==host)return end(403)
 if(req.method==='GET'){
 const path=req.url.split('?')[0]
 const html=page(path)
 if(html){res.setHeader('Content-Type','text/html; charset=utf-8');return end(200,html)}
 const file=['/observatory','/wind-tunnel'].includes(path)?'index.html':path.slice(1)
 if(!files.includes(file))return end(404)
 const data=await readFile(new URL(file,import.meta.url)).catch(()=>null)
 if(!data)return end(404)
 res.setHeader('Content-Type',({'html':'text/html','css':'text/css','mjs':'text/javascript'})[file.split('.').pop()]+'; charset=utf-8')
 return end(200,data)
 }
 const competitive=req.url==='/api/v1/competition'
 const buying=req.url==='/api/v1/buyers'
 const editing=req.url==="/api/v1/rewrite"
 const site=req.url==='/api/v1/observe'
 if(req.method!=='POST'||(!competitive&&!site&&!buying&&!editing&&req.url!=='/api/v1/experiments'))return end(404)
 if(req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return end(403)
 let input
 try{
 let body=''
 req.setEncoding('utf8')
 for await(const chunk of req){body+=chunk;if(body.length>40000)return end(413,'Reduce page length.')}
 input=competitive?competitionInput(JSON.parse(body)):buying?scenarioInput(JSON.parse(body)):editing?editorialInput(JSON.parse(body)):site?JSON.parse(body):validate(JSON.parse(body))
 }catch{return end(400,'Use distinct questions and complete all fields.')}
 if(active)return end(409,'Another run is finishing. Try again shortly.')
 while(starts.length&&Date.now()-starts[0]>60000)starts.shift()
 if(starts.length>=14)return end(429,'Run limit reached. Wait a minute before retrying.')
 starts.push(Date.now())
 active=true
 const controller=new AbortController()
 res.on('close',()=>controller.abort())
 res.writeHead(200,{'Content-Type':'application/x-ndjson'})
 const send=event=>{if(!res.destroyed)res.write(JSON.stringify(event)+'\n')}
 try{
 send({type:'start',id:randomUUID(),at:new Date(),models})
 if(competitive){
  const call=(i,sys,data)=>ask(Object.values(models)[i],sys,JSON.stringify(data),controller.signal)
  await runCompetition(input,url=>capture(url,controller.signal),models,call,send)
  return
 }
 if(buying){
  const {source,cases}=input
  const call=(i,sys,data)=>ask(Object.values(models)[i],sys,JSON.stringify(data),controller.signal)
  const data=input.evidenceOnly?await verifyEvidence(source,cases,models,call):cases?await understand(source,cases,models,call):await makeCases(source,call)
  send({type:'buyers',data});send({type:'done'});return
 }
 if(editing){
  const draft=await rewrite(input,(index,sys,data)=>ask(Object.values(models)[index],sys,JSON.stringify(data),controller.signal))
  send({type:'draft',draft});send({type:'done'});return
 }
 const results=[]
 let page,discovery
 if(site){
 send({type:'stage',message:'Reading public page…'})
 page=await capture(input.url,controller.signal)
 delete page.plans;delete page.searchText
 send({type:'stage',message:'Extracting buyer questions and source quotes…'})
 discovery=await discover(page,controller.signal)
 input=validate({pages:[page.text],persona:discovery.persona,checks:discovery.checks.map(({question,expected})=>({question,expected}))})
 send({type:'source',page,discovery,input})
 }
 await Promise.all(Object.keys(models).map(async name=>{
 for(let i=0;i<input.pages.length&&!controller.signal.aborted;i++){
 const result=await evaluate(input,i,name,controller.signal)
 results.push(result)
 send({type:'result',...result})
 }
 }))
 if(site&&!controller.signal.aborted){
 send({type:'stage',message:'Drafting evidence-linked fixes…'})
 send({type:'suggestions',...await suggest(page,discovery.checks,results,controller.signal)})
 }
 send({type:'done'})
 }catch(e){
 const safe=/^(Enter a|Check the|Use a public|Only publicly|This page|Too little|Crawling is|Page returned|Expected an|Too many|No usable)/
 send({type:'failure',message:safe.test(e.message)?e.message:'Could not read the page. Check the address or paste the content manually.'})
 }finally{active=false;res.end()}
}).listen(port,'127.0.0.1')
