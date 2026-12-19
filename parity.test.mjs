import assert from 'node:assert/strict'
import {parityRound,confirm,blindSets,verifySupport,orders,comparison} from './parity.mjs'
import {competitionInput,runCompetition} from './competition.mjs'
const questions=Array.from({length:9},(_,i)=>'What is required for operation '+i+'?')
const sets=await blindSets(async(_,d)=>{assert.deepEqual(d,{market:'Email'});return {questions}},'Email')
const cards=[0,1,2].map(j=>({original:'base '+j,enriched:'additional supporting evidence '+j,sources:[{quote:'additional supporting evidence '+j}]}))
const support=async(i,j,text,briefs)=>verifySupport(async()=>({checks:[1,2,3].map(id=>({id,supported:true,reason:'ok',quote:text}))}),text,briefs)
const run=(qs,review=support,risk=false)=>parityRound(cards,qs,async(i,t,v,texts,briefs,order)=>{
 assert.deepEqual(order,orders[t])
 texts.forEach((s,j)=>assert.equal(s,cards[j][v===j?'original':'enriched']))
 const body=competitionInput({op:'rotation',trial:t,variant:v,texts,briefs})
 const send=[]
 await runCompetition(body,null,{X:'a',Y:'b'},async()=>({results:[1,2,3].map(id=>({id,reason:'test',picks:v===-1?[('ABC')[order.indexOf(id-1)]]:risk&&id===2&&v===0?[('ABC')[order.indexOf(0)]]:[]}))}),e=>send.push(e))
 return send[0].data[i].results
},review)
const a=await run(sets[0]),b=await run(sets[1])
assert.equal(a.ballots.length,48)
assert.equal(a.scores[0].rows.length,36)
assert(confirm(a,b,0))
assert(!confirm(a,a,0))
assert(!confirm(a,{...b,cards:cards.map(c=>({...c,enriched:'changed'}))},0))
assert(!(await run(sets[1],support,true)).scores[0].pass)
const fake=await run(sets[1],(i,j,t,q)=>verifySupport(async()=>({checks:[1,2,3].map(id=>({id,supported:true,quote:'not in the text',reason:'fake'}))}),t,q))
assert(!fake.scores[0].pass)
assert.throws(()=>comparison(cards,4))
assert.throws(()=>competitionInput({op:'rotation',trial:6}))
assert.throws(()=>competitionInput({op:'verify',i:10}))
console.log('Parity and evidence checks passed')
import {repeatRisks} from './parity.mjs'
const flagged=await run(sets[0],support,true)
const repeated=await repeatRisks(flagged,async(i,t,v,texts,qs,o,rep)=>qs.map((_,k)=>({id:k+1,picks:v===0&&rep===0?[0]:[]})))
assert(repeated.flags.length>0&&repeated.flags.every(f=>f.status==='unresolved'))
import {enrich} from './parity.mjs'
await assert.rejects(enrich(async()=>({ids:[0]}),'Original',[{quote:'The maximum size of these attachments is 3 5 MB per message.'}]))
import {releaseDecision} from './parity.mjs'
const last=await run(sets[2])
assert(releaseDecision([a,b,last],0))
assert(!releaseDecision([a,b],0))
assert(!releaseDecision([a,b,a],0))
assert(!releaseDecision([flagged,b,last],0))
const unsupported=await parityRound(cards.map(c=>({...c,original:c.enriched+' existing claim'})),sets[0],async(i,trial,v)=>[1,2,3].map(id=>({id,picks:v===-1?[0]:[]})),support)
assert(!unsupported.scores[0].rows.some(x=>x.gain))
import {unmatchedLimits} from './parity.mjs'
assert.deepEqual(unmatchedLimits('Can we send 100,000 emails at 5%?', 'Handles 100000 emails at 15%'),['5%'])
assert.deepEqual(unmatchedLimits('Is uptime 99.99%?', 'Guarantees 99.99 percent uptime.'),[])
let calls=0
const events=[]
await runCompetition(competitionInput({op:'verify',i:1,text:'Documented information',briefs:sets[0]}),null,{},async()=>++calls===1?{}:{checks:[1,2,3].map(id=>({id,supported:false,quote:'',reason:'missing'}))},e=>events.push(e))
assert.equal(calls,2)
assert.equal(events.find(e=>e.type==='packet').data.length,3)

import {splitNeeds,evidenceAudit} from './parity.mjs'
{
 const briefs=['Send within 20 minutes','Can I sign a webhook?','Can I export events?']
 const needs=[['Send','Use API'],['Sign'],['Export']]
 const quote='Use API to sign events and send within 20 minutes.'
 const passages=['Original summary',quote]
 const items=['0-0','0-1','1-0','2-0'].map((id,k)=>({id,quote:k===2?'Missing quotation here':quote,source:1,status:k===3?'conflicting':'direct',reason:'test'}))
 const invoke=async()=>({items})
 assert.deepEqual(await splitNeeds(async()=>({needs}),briefs),needs)
 const checks=await evidenceAudit(invoke,briefs,needs,passages)
 assert.deepEqual(checks.map(c=>c.status),['direct','unsupported','conflicting'])
 items[1].status='partial'
 assert.equal((await evidenceAudit(invoke,briefs,needs,passages))[0].score,50)
 await assert.rejects(evidenceAudit(async()=>({items:items.slice(1)}),briefs,needs,passages))
 assert.throws(()=>competitionInput({op:'audit',briefs,i:0,needs,passages,displayed:['different',quote]}))
 const disagreement=await run(sets[0],async(i,j,t,q)=>(await support(i,j,t,q)).map(c=>({...c,supported:!i})))
 assert(disagreement.scores.every(s=>!s.rows.some(x=>x.gain)))
}
{
 const messages=[]
 let attempts=0
 const body=competitionInput({op:'audit',i:1,briefs:sets[0],needs:[['A'],['B'],['C']],passages:['original'],displayed:['original']})
 await runCompetition(body,null,{},async(_,sys,d)=>{
  if(++attempts===1)throw Error('Model output was truncated')
  return {items:d.tasks.map(t=>({id:t.id,source:-1,quote:'',status:'unsupported',reason:'no proof'}))}
 },e=>messages.push(e))
 assert.equal(attempts,4)
 assert.deepEqual(messages.find(x=>x.type==='packet').data.map(x=>x.score),[0,0,0])
}
await assert.rejects(blindSets(async()=>assert.fail(),undefined),/Market required/)
import {isolatedAction,isolatedRound,isolationGate} from './competition.mjs'
{
 const q='Does the API expose a delivery identifier?'
 const suppliers=cards.map((c,i)=>({original:c.original,index:[{url:'https://example.org/docs',quote:'The API delivers a delivery identifier in the event object '+i+'.',title:'Delivery'}]}))
 let votes=0
 const result=await isolatedRound(suppliers,q,2,async input=>{
  assert.equal(input.question,q)
  if(input.kind==='pick')return [0,-1,-1]
  if(input.kind==='check')return {supported:false,status:'unsupported',quote:''}
  votes++
  return {picks:[1]}
 },4)
 assert.equal(votes,12)
 assert.equal(result.ballots.length,48)
 assert.equal(result.scores.flatMap(s=>s.rows).filter(x=>x.risk||x.gain).length,0)
 assert.equal(isolationGate(Array(9).fill(result),0),false)
 const body={op:'isolated',kind:'vote',i:0,order:[2,0,1],texts:['a','b','c'],question:q}
 assert.throws(()=>competitionInput({...body,order:[2,0,0]}))
 assert.throws(()=>competitionInput({...body,question:[q,q]}))
 const b=await isolatedAction(competitionInput(body),async(i,s,d)=>{
  assert.deepEqual(d.briefs,[{id:1,text:q}])
  return {results:[{id:1,reason:'one',picks:['A']}]}
 })
 assert.deepEqual(b.picks,[2])
}
import {standaloneEvidence} from './competition.mjs'
assert(!standaloneEvidence('We parse them and provide parameters for you.'))
assert(standaloneEvidence('The API handles replies through inbound routes.'))
import {citationIssue} from './competition.mjs'
{
 const c={verified:true,reviews:[{quote:'Test mode prevents delivery.'}],sources:[{quote:'Test mode prevents delivery.'}]}
 assert(citationIssue('Is a sandbox available?',c))
 assert.equal(citationIssue('Can I suppress delivery in test mode?',c),'')
 const rows=[0,1].flatMap(i=>orders.map((_,trial)=>({i,trial,changed:true,gain:true,risk:false})))
 const rs=Array.from({length:9},(_,i)=>({question:'Unique '+i,mode:3,cards:[{...c,original:'fixed'}],scores:[{rows:structuredClone(rows)}]}))
 assert(isolationGate(rs,0))
 rs[0].scores[0].rows[0].risk=true
 assert(!isolationGate(rs,0))
 rs[0].scores[0].rows[0].risk=false
 for(const r of rs.slice(6))r.scores[0].rows[0].gain=false
 assert(!isolationGate(rs,0))
}

import {freezeNeed,retestNeed,needDecision,needQuestions} from './competition.mjs'
{
 const original='Original',quote='Invoices can be downloaded in PDF format.'
 const seed={question:'Can I save a PDF invoice?',cards:[0,1,2].map(j=>({original:original+j,enriched:original+j+(j?'':'\n'+quote),sources:j?[]:[{quote,url:'https://example.org/docs'}]}))}
 const frozen=freezeNeed(seed)
 const qs=await needQuestions(async()=>({questions:['Is a PDF invoice available?','Are invoices downloadable as PDF?','Can I download my invoice in PDF format?']}),seed.question)
 await assert.rejects(needQuestions(async()=>({questions:[qs[0],qs[1],qs[0]]}),seed.question))
 const rounds=await Promise.all(qs.map(q=>retestNeed(frozen,q,async t=>{
  assert.equal(t.question,q)
  if(t.kind==='check')return {supported:true,quote}
  return {picks:t.texts[0].includes(quote)?[0]:[]}
 },3)))
 assert.equal(needDecision(seed,rounds,0).revision,seed.cards[0].enriched)
 assert.equal(needDecision(seed,rounds,1).approved,false)
 assert.equal(needDecision(seed,rounds.slice(1),0).revision,null)
 for(const action of [r=>r.cards[1].original='changed',r=>r.scores[0].rows[0].risk=true,r=>r.cards[0].reviews[1].supported=false,r=>r.question=qs[1],r=>r.scores[0].rows.pop()]){
  const copy=structuredClone(rounds);action(copy[0]);assert(!needDecision(seed,copy,0).approved)
 }
}
import {alternateLibraries} from './competition.mjs'
{
 const quote='A concrete documented requirement is covered here.'
 const libraries=[0,1,2].map(n=>({original:'stable'+n,index:[{quote},{quote:'Distinct proof from a second source.'}]}))
 const seed={cards:libraries.map(l=>({original:l.original,enriched:l.original+'\n'+quote,sources:[{quote}]}))}
 const next=alternateLibraries(libraries,seed)
 assert(next.every(l=>l.index.length===1&&l.index[0].quote!==quote))
 assert.equal(libraries[0].index.length,2)
 assert.throws(()=>alternateLibraries([],seed))
}

{
 const {portfolioOrders,portfolioScores}=await import('./competition.mjs')
 const entries=Array.from({length:6},(_,k)=>({business:'vendor'+(k>>1),need:'task'+k,original:'original'}))
 const models=['one','two','three'],variants=Array.from({length:7},()=>Array(3).fill('evidence excerpt'))
 const ballots=models.flatMap((_,i)=>portfolioOrders.flatMap(order=>variants.map((_,v)=>({i,v,order,answers:entries.map((_,k)=>v===1+(k>>1)?[]:[{id:order.indexOf(String(k>>1)),quote:'evidence excerpt'}])}))))
 const sample={entries,models,variants,ballots,attempts:[{copy:Array(6).fill('evidence excerpt')}]}
 assert(portfolioScores(sample).every(s=>s.pass))
 const last=ballots.at(-1)
 last.answers[0].push({id:last.order.indexOf('2'),quote:'evidence excerpt'})
 assert.equal(portfolioScores(sample)[5].pass,false)
 assert.equal(portfolioScores(sample)[5].results[2].losses,1)
 last.answers[0][1].quote='invented evidence'
 assert.throws(()=>portfolioScores(sample),/citation/)
 assert.throws(()=>portfolioScores({...sample,ballots:ballots.slice(0,-1)}),/126/)
}
