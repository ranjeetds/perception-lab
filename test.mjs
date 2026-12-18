import assert from 'node:assert/strict'
import {verdict,compare} from './scoring.mjs'
assert.equal(verdict('Pro','Basic','Basic','Basic costs $9'),'Conflict')
assert.equal(verdict('Pro','Pro','Pro','Basic costs $9'),'Unverified')
assert.equal(verdict('Pro','Pro','Pro','Pro costs $9'),'Correct')
assert.equal(verdict('Pro','unknown','',''),'Unknown')
assert.equal(compare('Correct','Unknown'),'Regression')
assert.equal(compare('Conflict','Correct'),'Improved')
import {summarize} from './summary.mjs'
const samples=['Pro','pro','Basic'].map(value=>({question:'SSO',state:'Correct',value}))
assert.equal(summarize(samples.slice(0,2))[0].disagreement,false)
assert.equal(summarize(samples)[0].disagreement,true)
import {validate,grade} from './engine.mjs'
import {sample} from './fixtures.mjs'
assert.throws(()=>validate({...sample,checks:[sample.checks[0],sample.checks[0]]}))
assert.throws(()=>validate({...sample,pages:['']}))
assert.throws(()=>validate({...sample,pages:['x'.repeat(8001)]}))
assert.equal(compare('Correct','Error'),'Incomplete')
const price=sample.checks[0]
const item={id:1,value:'$29 per month',status:'clear',quote:'Starter is $29 per month.',reason:'Explicit'}
assert.equal(grade([item],sample.pages[0],[price])[0].state,'Correct')
assert.equal(grade([item],'Other page',[price])[0].state,'Unverified')
assert.equal(grade([{...item,status:'ambiguous'}],sample.pages[0],[price])[0].state,'Ambiguous')
assert.equal(verdict('$29','$29 per year','$29 per year','$29 per year',price.question),'Conflict')
assert.equal(verdict('$29','$39','$39','$39',price.question),'Conflict')
assert.equal(summarize([{question:price.question,state:'Correct',value:'$29'},{question:price.question,state:'Correct',value:'$29 per month'}])[0].disagreement,false)

import {optimise,applyEdits} from './client.mjs'
import {rewrite} from './protocol.mjs'
const checks=['One','Two','Three'].map(quote=>({quote,question:'Which '+quote+'?',expected:quote}))
const site={page:{text:'One Two Three'},discovery:{checks,persona:'Buyer'},baseline:[]}
for(const scenario of ['pass','loss','tie','unstable','refine','reject']){
 let training=0,validation=0,edits=0
 const transport=async(path,{body})=>{
  const input=JSON.parse(body),events=[]
  if(path.endsWith('/rewrite')){
   assert(!input.feedback.includes('Which Three?'))
   if(edits&&scenario==='refine')assert(input.feedback.includes('Unknown'))
   edits++
   events.push({type:'draft',draft:{lines:scenario==='reject'?[]:[{text:'Revised '+edits,evidence:'One',at:0,end:3}],warning:''}})
  }else if(!input.cases){
   assert.deepEqual(Object.keys(input),['source'])
   events.push({type:'buyers',data:checks.map(c=>({...c,decision:'yes',rule:'test'}))})
  }else{
   const paired=input.cases.length===3
   const index=Number(input.source.startsWith('Revised'))
   if(paired&&!index)validation++
   if(!paired)training++
   const data=[]
   for(const name of ['one','two']){
    const rows=input.cases.map((c,i)=>{
     let state='Correct'
     if(!paired&&(!index||scenario==='refine'&&training===2))state='Unknown'
     if(paired&&i===0&&scenario==='loss'&&index)state='Unknown'
     if(i===2&&!index&&scenario!=='tie'&&!(scenario==='unstable'&&validation===2))state='Unknown'
     return {...c,state}
    })
    data.push({rows,name,model:name})
   }
   events.push({type:'buyers',data})
  }
  return new Response([...events,{type:'done'}].map(e=>JSON.stringify(e)+'\n').join(''))
 }
 if(scenario==='reject'){
  assert.equal((await optimise(site,{transport})).optimisation.winner,-1)
  assert.equal(edits,3)
  continue
 }
 const {optimisation:o}=await optimise(site,{transport})
 assert.equal(validation,2)
 assert.equal(o.candidates[o.winner],'Revised '+(o.winner+1)+' Two Three')
 assert.equal(o.winner,scenario==='refine'?1:0)
 assert.equal(o.recommendation.startsWith('B passed'),['pass','refine'].includes(scenario))
}
const original='Starter costs $15 per month and requires a yearly commitment.'
const candidate={source:original,feedback:'',step:1,previous:''}
const draft=await rewrite(candidate,async i=>i?{approved:[1,2]}:{lines:[
 {text:'Starter costs $5.',evidence:original},
 {text:'Free forever.',evidence:'Unrelated'},
 {text:'With annual billing, Starter is $15 per month.',evidence:original}
]})
assert.equal(draft.lines.length,1)
assert.match(draft.lines[0].text,/annual/)
assert.equal(verdict('$179/year','$179 per year total','$179 per year total','$179 per year total','Total annual price?'),'Correct')
assert.notEqual(verdict('$179/year','$179/month','$179/month','$179/month','Total annual price?'),'Correct')
assert.notEqual(verdict('$179/year','$179','$179','$179','Total annual price?'),'Correct')
assert.equal(verdict('$5 /month','$5','$5','$5','Monthly charge?'),'Correct')
const billing='Plan costs $5/month, $60 billed yearly.'
const checked=await rewrite({...candidate,source:billing},async i=>i?{approved:[1,2]}:{lines:[
 {text:'Pay $5 monthly or $60 yearly.',evidence:billing},
 {text:'Plan costs $5 monthly.',evidence:billing}
]})
assert.equal(checked.lines.length,0)
assert.equal(verdict('5 monitors','5','includes 5 monitors','includes 5 monitors','How many monitors are included?'),'Correct')
assert.notEqual(verdict('5 monitors','5','5 users','5 users','How many monitors are included?'),'Correct')
assert.equal(verdict('300 emails','300 emails or more','300 emails or more','300 emails or more','What minimum is required?'),'Correct')
assert.notEqual(verdict('300 emails','300 emails or more','300 emails or more','300 emails or more','What volume is included?'),'Correct')
assert.notEqual(verdict('5 monitors','5','15 monitors','15 monitors','How many monitors are included?'),'Correct')
import {understand} from './protocol.mjs'
const change={at:4,end:7,evidence:'Two',text:'Second'}
assert.equal(applyEdits('One Two Three',[change]),'One Second Three')
assert.throws(()=>applyEdits('One Two Three',[change,change]))
assert.throws(()=>applyEdits('One SIX Three',[change]))
const decisionCases=[{decision:'no',question:'Will four fit?',rule:'Only three seats',quote:'3 seats'}]
const judged=await understand('Max 3 seats',decisionCases,{a:'m1',b:'m2'},async(i,sys,data)=>{
 if(data.answers){
  assert(!JSON.stringify(data).includes('m1'))
  return {grades:[{id:1,pass:false,note:'No arithmetic'}]}
 }
 assert(!JSON.stringify(data).includes('Only three seats'))
 return {answers:[{id:1,decision:'no',reason:'I think so',quote:i?'unsupported':'Max 3 seats'}]}
})
assert.equal(judged[0].rows[0].state,'Review')
assert.equal(judged[1].rows[0].state,'Unverified')

import {makeCases,calculateCase} from './protocol.mjs'
const priceSource='Basic $10 per month. Pro $18 per month.'
const prices={currency:'USD',items:[{label:'Basic months',rate:10,quote:'Basic $10 per month'},{label:'Pro months',rate:18,quote:'Pro $18 per month'}]}
const hard=await makeCases(priceSource,async(i,sys,data)=>{
 if(!i)assert.deepEqual(data,{source:priceSource,labels:['Basic months','Pro months']})
 return prices
})
assert.deepEqual(hard.map(x=>x.decision),['yes','no','yes','no'])
assert.equal(hard[2].value,hard[2].limit)
assert.equal(hard[1].value,196)
assert.equal(calculateCase({...hard[0],terms:[{units:3,rate:.1},{units:4,rate:.039}],adjustment:0,limit:.456}).decision,'yes')
assert.throws(()=>calculateCase({...hard[0],terms:[]}))
const numeric=await understand(priceSource,[hard[0]],{a:'x',b:'y'},async(i,sys,data)=>{
 assert.deepEqual(data,{page:priceSource,scenarios:[{id:1,question:hard[0].question}]})
 return {answers:[{id:1,decision:'yes',amount:i?167:166,rates:[10,18],quotes:prices.items.map(x=>x.quote)}]}
})
assert.deepEqual(numeric.map(m=>m.rows[0].state),['Conflict','Correct'])

let attempts=0
const missed=await optimise({...site,page:{text:priceSource+' Free plan'}},{transport:async(path,{body})=>{
 const request=JSON.parse(body)
 if(path.endsWith('/rewrite')){
  attempts++
  assert(request.feedback.includes('Basic $10'))
  assert(!request.feedback.includes(hard[2].question))
  const at=priceSource.length+1
  return new Response(JSON.stringify({type:'draft',draft:{lines:[{at,end:at+9,text:'Free tier',evidence:'Free plan'}],warning:''}})+'\n{"type":"done"}\n')
 }
 if(request.cases)return new Response(JSON.stringify({type:"buyers",data:["left","right"].map(model=>({model,rows:request.cases.map(()=>request.evidenceOnly?{supported:false}:{state:"Review"})}))})+'\n{"type":"done"}\n')
 return new Response(JSON.stringify({type:'buyers',data:hard})+'\n{"type":"done"}\n')
}})
assert.equal(missed.optimisation.winner,-1)
assert.equal(attempts,3)
const reordered=await understand(priceSource,[hard[0]],{a:'x',b:'y'},async i=>({
 answers:[{id:1,decision:'yes',amount:167,rates:[18,10],quotes:prices.items.map((x,k)=>i?x.quote:prices.items[1-k].quote)}]
}))
assert.deepEqual(reordered.map(m=>m.rows[0].state),['Correct','Unverified'])

import {diagnose,repairPlan} from './client.mjs'
const wrong={state:'Conflict',rates:[10,18],quote:hard[0].quote,reason:'3*10+7*18+11',amount:168}
assert.equal(diagnose(wrong,hard[0],priceSource).check.result,167)
assert.equal(repairPlan([{rows:[wrong]}],hard,priceSource).edit,false)
assert.equal(diagnose({...wrong,exact:true},hard[0],priceSource).kind,'Threshold comparison')
assert.equal(diagnose({...wrong,rates:[10,19]},hard[0],priceSource).kind,'Rate selection')
assert.equal(diagnose({...wrong,quote:'missing'},hard[0],priceSource).kind,'Unclear passage')
assert.equal(diagnose({...wrong,reason:'3*10+8*18'},hard[0],priceSource).kind,'Unit interpretation')

import {verifyEvidence} from './protocol.mjs'
const evidence=await verifyEvidence(priceSource,[hard[0]],{a:'x',b:'y'},async(i,sys,data)=>{
 assert.deepEqual(data,{page:priceSource,scenarios:[{id:1,question:hard[0].question}]})
 return {answers:[{id:1,rates:[10,18],quotes:i?['fake 10','fake 18']:prices.items.map(x=>x.quote)}]}
})
assert.deepEqual(evidence.map(m=>m.rows[0].supported),[true,false])
const recovered={state:'Review',exact:true,value:'yes',verification:evidence[0].rows[0]}
assert.equal(repairPlan([{rows:[recovered]}],hard,priceSource).edit,false)
assert.equal(recovered.state,'Review')

import {compareRankings,decodeBallot,competitionInput,runCompetition} from './competition.mjs'
{
 const ballots=[],pairs=['a','b','c'].map(x=>({windows:[x,x+' policy'],bridge:'Clarified'}))
 const rank=(trial,variant)=>competitionInput({op:'rank',briefs:['one','two','three'],pairs,trial,variant})
 const responses=picks=>({results:[1,2,3].map(id=>({id:String(id),picks,reason:'Meets the requirement'}))})
 for(const t of [0,1]){
  const original=rank(t,-1),revision=rank(t,0)
  for(const i of [1,2]){
   const j=original.order.indexOf(i)
   assert.deepEqual(original.data.suppliers[j],revision.data.suppliers[j])
  }
  for(const input of [original,revision])await runCompetition(input,null,{one:'m1',two:'m2'},async()=>responses(input.variant===0?[t?'B':'A']:[]),event=>{
   if(event.type==='ballots')ballots.push(...event.data)
  })
 }
 const score=()=>compareRankings(ballots,0,['m1','m2'])
 assert.equal(score().recommend,true)
 ballots[0].results[0].picks=[0]
 ballots[2].results[0].picks=[1,0]
 assert.equal(score().recommend,false)
 assert.equal(score().summary.demoted,1)
 ballots[2].results[0].picks=[]
 assert.equal(score().summary.lost,1)
 assert.throws(()=>decodeBallot(responses(['A','A']),[0,1,2]))
 ballots.pop()
 assert.throws(score)
}

import {validateChallenge,refineEvidence,nextRevision} from './competition.mjs'
{
 const topic='reporting dashboards alerts',pair={windows:['Control','Policy']}
 const src={url:'https://example.org/docs',text:'Reporting is available to administrators only. Dashboards show system alerts for each team.'}
 const evidence=refineEvidence(topic,pair,[src],[{windows:['alerts','reports']}])
 assert.equal(evidence.winner.coverage,3)
 assert.ok(evidence.winner.sources.every(p=>src.text.includes(p.quote)))
 const ballots=[]
 for(const model of ['a','b'])for(const trial of [0,1])for(const variant of [-2,-1,0]){
  ballots.push({model,trial,variant,order:trial?[2,0,1]:[0,1,2],results:[1,2,3].map(id=>({id,picks:variant===0&&id===1?[0]:[],reason:'Needs dashboards'}))})
 }
 const check=()=>validateChallenge(ballots,0,['a','b'])
 assert.ok(check().recommend)
 ballots[0].results[1].picks=[0]
 assert.equal(check().recommend,false)
 assert.equal(check().drift.gained,1)
 const next=nextRevision({...pair,bridge:evidence.winner.bridge},evidence,check(),['one','two','three'])
 assert.notEqual(next.bridge,evidence.winner.bridge)
 ballots.shift()
 assert.throws(check)
}

import {explainDecision} from './competition.mjs'
{
 const pairs=[{windows:['products','reports'],bridge:'reports'},{windows:['email alerts','reports'],bridge:'unused'}]
 const diagnosis=explainDecision({lost:true,after:-1,revision:{picks:[1]}},'Email alerts and reports',pairs)
 assert.deepEqual(diagnosis.gaps,['email','alerts'])
 assert.equal(diagnosis.status,'Lost a shortlist place')
}

import {compress,countWords,levelBallot,discover,equalize} from './level.mjs'
{
 const original='original '.repeat(55).trim(),revision='revised '.repeat(55).trim()
 const cards=[0,1,2].map(i=>({original:original+i,revision:revision+i}))
 const briefs=['one','two','three'],order=[2,0,1]
 const run=v=>levelBallot(cards,briefs,order,v)
 assert.deepEqual(run(-1),run(-2))
 for(const v of [0,1,2]){
  const before=run(-1),after=run(v)
  for(const [j,k] of order.entries()){
   assert.equal(before.suppliers[j].pages[0]!==after.suppliers[j].pages[0],v===k)
   assert.equal(countWords(before.suppliers[j].pages[0]),countWords(after.suppliers[j].pages[0]))
  }
 }
 assert.equal(compress('Users can make use of alerts',[{from:'make use of',to:'use'}],2),'Users can use alerts')
 assert.throws(()=>run(4))
 assert.throws(()=>levelBallot([{original,revision:revision+' extra'},...cards.slice(1)],briefs,order,0))
 const pages=['a','b'].map(url=>({url,text:'Monitoring alerts when users sign in.'}))
 const sources=discover(pages,'alerts')
 await assert.rejects(()=>equalize(sources,[{original,revision}],async()=>({ok:false})))
 const events=[]
 await runCompetition(competitionInput({op:'profile',urls:['a','b'],topic:'alerts'}),async url=>({url,text:url+' monitoring alerts'}),{},async(i,sys,data)=>{
  assert.equal(data.briefs,undefined)
  return data.copy?{ok:true,reason:'fixture'}:{original,revision}
 },e=>events.push(e))
 assert.equal(events[0].data.copy.revision,revision)
 assert.deepEqual(competitionInput({op:'matched',trial:1,variant:2,briefs,cards}).data,run(2))
}

import {intentEvidence,keepsConditions,diagnosis,repairProfile} from './level.mjs'
{
 const a={url:'https://example.org',text:'Overview. '.repeat(750)+'Notifications are retried only if the server fails. Permanent failures are not retried.'}
 const b={url:'https://example.org/plans',text:'Webhook service plan documentation for all customers.',plans:[{feature:'Webhook retries',values:[{plan:'Teams',value:'5 retries'}]}]}
 const sources=intentEvidence([a,b],'notifications webhook retries')
 assert.ok(sources.some(x=>x.excerpt.includes('Permanent failures are not retried.')))
 assert.ok(sources.some(x=>x.row?.feature==='Webhook retries'))
 assert.equal(keepsConditions({original:'Report spam complaints and subscription change events up to 5 times.',revision:'Report spam events 5 times.'}),false)
 const profile={sources,copy:{original:'Reports.',revision:'Events.'}}
 const gap=diagnosis({rows:[{before:0,control:1,after:-1,id:1,lost:true}]},['Webhook retries and suppression'],profile)
 assert.deepEqual(gap.unknown,['suppression'])
 assert.ok(gap.buried.includes('retry'))
 assert.equal(gap.unstable,1)
 assert.equal(await repairProfile(profile,gap,async()=>({lines:[]})),null)
 assert.throws(()=>competitionInput({op:'profile',topic:'email',urls:['a','b','b']}))
}

import {compareInterventions,repeatedIntervention} from './competition.mjs'
import {renderInterventions,buildInterventions,interventionBallot} from './level.mjs'
{
 const original='Reports include exportable logs. Recovery supports manual replay.'
 const quote='Automatic retries continue for up to five hours.'
 const [extra,lead,layout]=renderInterventions(original,quote,1)
 assert.equal(extra.replace(' '+quote,''),original)
 assert.match(lead,/^Key capability — Recovery/)
 assert.equal(layout.replaceAll('• ','').replaceAll('\n',' '),original)
 const pool=[{quote,url:'example',context:''}]
 await assert.rejects(()=>buildInterventions(original,['a','b'],pool,async()=>({source:0,lead:1,ok:false})))
 const treatments=await buildInterventions(original,['a','b'],pool,async(_,data)=>data.summary?{ok:true}:{source:0,lead:1})
 assert.equal(treatments.variants[0],extra)
 assert.throws(()=>interventionBallot(['a','a','b'],['x','y','z'],[0,1,2]))
 const ballots=[]
 for(const trial of [0,1])for(const model of ['m','n'])for(const [arm,variant] of [[-1,-1],[-1,-2],[0,0],[0,1],[0,2],[1,0],[1,1],[1,2]]){
  ballots.push({model,trial,variant,arm,order:trial?[2,0,1]:[0,1,2],results:[1,2,3].map(id=>({id,picks:arm===0&&variant===0?[0]:[],reason:'fixture'}))})
 }
 const run=()=>compareInterventions(ballots,['m','n'],[0,1,2],[0,1])
 const [a,b]=run()
 assert.ok(a.qualified&&!b.qualified)
 assert.equal(a.summary.total,36)
 assert.ok(repeatedIntervention(a,a))
 assert.equal(repeatedIntervention(a,{...a,results:[{target:1,recommend:true}]}),false)
 ballots[1].results[0].picks=[2]
 assert.equal(run()[0].qualified,false)
 ballots.pop()
 assert.throws(run)
}

import {differentiate} from './level.mjs'
{
 const original='The dashboard supports manual replay. Logs are available for up to 30 days.'
 const revision='Recover missed events with manual replay from the dashboard. Logs remain available for up to 30 days.'
 const result=await differentiate(original,['A','B'],async(_,data)=>data.revision?{ok:true}:{text:revision})
 assert.equal(result.revision,revision)
 await assert.rejects(()=>differentiate(original,['A','B'],async()=>({text:revision.replace('30','60')})))
}
