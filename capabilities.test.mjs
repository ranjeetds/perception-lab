import assert from 'node:assert/strict'
import {requirements,retrieve,graph,refineGraph,diverseProfile} from './capabilities.mjs'
import {competitionInput,runCompetition} from './competition.mjs'
const needs=Array.from({length:9},(_,i)=>({label:'Route '+i,conditions:['Route '+i+' message','Condition '+i],keywords:'routing webhook'}))
const terms=await requirements(async(_,d)=>{assert.deepEqual(d,{market:'Delivery'});return {needs}},'Delivery')
const pages=[{url:'https://example.org/docs',paragraphs:['Route notifications via a webhook to your backend.','Route processing has a maximum limit of 3 5 MB.','Additional routing rules require a verified domain.']}]
const original='Existing business profile.'
const pool=retrieve(terms,pages,original)
assert.equal(pool.length,2)
const edges=[{source:0,need:'0-0',status:'supported',limit:''},{source:999,need:'0-1',status:'supported',limit:''}]
const g=await graph(async()=>({links:edges}),terms,pool.slice(0,1))
assert.equal(g.edges.length,1)
assert.equal(g.gaps.length,17)
const refined=await refineGraph(async()=>({links:[{source:0,need:'0-1',status:'restricted',limit:'verified domain'}]}),terms,pages,original,g)
assert.equal(refined.edges[1].source,1)
assert(refined.gaps.includes('0-1'))
const candidate=diverseProfile(original,refined)
assert(candidate.enriched.startsWith(original)&&candidate.sources.length===2)
assert(candidate.sources.every(s=>pool.some(p=>p.quote===s.quote)))
const events=[]
await runCompetition(competitionInput({op:'blind',market:'Delivery',cards:[candidate],terms}),null,{},async(i,_,data)=>{
 assert.equal(i,1)
 assert.deepEqual(data,{market:'Delivery'})
 return {questions:needs.map(n=>'What is required to use '+n.label+'?')}
},x=>events.push(x))
assert.equal(events[0].data.length,3)
assert.throws(()=>competitionInput({op:'profile',terms:[{}],urls:['a','b'],topic:'test'}))
console.log('Graph integrity, restrictions, retrieval and holdout checks passed')
import {documentationLinks,findDocumentation,intentLibrary,routeEvidence,landingHTML} from './capabilities.mjs'
const seed={url:'https://example.org/docs',links:['/docs/routing#x','https://other.example/docs/routing','/docs/routing?personal=yes','javascript:bad','/docs/webhook','/docs/routing']}
assert.deepEqual(documentationLinks([seed],terms).sort(),['https://example.org/docs/routing','https://example.org/docs/webhook'])
const discovered=await findDocumentation([seed],terms,async url=>({url:url.endsWith('routing')?url:'https://x.example/docs'}))
assert.equal(discovered.found.length,1)
assert.equal(discovered.missed.length,1)
const lib=intentLibrary(original,refined)
assert.throws(()=>intentLibrary('changed',g,lib))
const extended=intentLibrary(original,g,lib)
assert.equal(extended.pages[0].sources.length,lib.pages[0].sources.length)
const frozen=JSON.stringify(lib)
const card=routeEvidence(lib,['Does routing use a webhook?','Is a domain required?','Are rules available?'])
assert(card.enriched.startsWith(original)&&card.sources.length>0&&card.enriched.length<=1400)
assert.equal(frozen,JSON.stringify(lib))
assert(!landingHTML('<script>',lib.pages[0],original).includes('<script>'))
assert.throws(()=>landingHTML('test',{...lib.pages[0],sources:[{url:'javascript:alert(1)',quote:'bad'}]},original))
console.log('Discovery, page export and preserved catalog checks passed')
import {selectIds,assemble,indexedPassages} from './capabilities.mjs'
const options=indexedPassages(lib).map(s=>s.quote)
assert.throws(()=>assemble(lib,[-1,-1,999]))
assert.deepEqual(assemble(lib,[-1,-1,-1]).sources,[])
assert.equal(assemble(lib,[0,0,0]).sources.length,1)
await assert.rejects(selectIds(async()=>({ids:[0,1,'new claim']}),['a','b','c'],options))
assert.equal(assemble(lib,[0,-1,-1]).enriched,original+'\n'+options[0])

import {writePages,buyerCard} from './capabilities.mjs'
{
 const copy='Use the API to verify webhook signatures before processing events.'
 const one={original:'Platform overview',pages:[{label:'Events',sources:[{quote:copy,url:'https://example.org/events'}]}]}
 const draft=async phase=>phase.startsWith('check')?{approved:[0]}:{pages:[{id:0,i:0,title:'Check <events>',copy}]}
 const reviewed=await writePages(one,draft)
 assert(landingHTML('Example',reviewed.pages[0],one.original).includes('Check &lt;events&gt;'))
 assert.equal(buyerCard(reviewed,[0,-1,0]).sources.length,1)
 const failed=await writePages(one,async phase=>phase.startsWith('check')?{approved:[]}:draft(phase))
 assert.equal(failed.pages[0].editorial,null)
 assert.throws(()=>landingHTML('Example',{...reviewed.pages[0],sources:[]},one.original))
}
import {broadenPages,expandPages} from './capabilities.mjs'
{
 const base={original:'Base text',pages:[]}
 const docs=[{url:'https://example.org/signed-events',text:'Signed events are delivered using an endpoint key that identifies the event source.'}]
 const calls=[]
 const editor=async(phase,sys,data)=>{
  calls.push(phase)
  if(phase.includes('check'))return {approved:[0]}
  assert(!JSON.stringify(data).includes('briefs'))
  return {pages:[{id:0,i:0,title:'Signed events',copy:docs[0].text}]}
 }
 const next=await broadenPages(base,docs,editor)
 assert.equal(next.pages.length,1)
 assert.equal(base.pages.length,0)
 assert.equal((await expandPages(next,editor)).pages.length,1)
 assert.equal(calls.length,2)
}
import {publicationCatalog} from './capabilities.mjs'
{
 const s={quote:'This section has been checked against the source.',url:'https://example.org/help'}
 const selected=publicationCatalog({pages:[{sources:[s]},{sources:[{quote:'unapproved'},s],editorial:{i:1,evidence:s.quote}}]})
 assert.equal(selected.pages.length,1)
 assert.deepEqual(selected.pages[0].sources,[s])
 assert.equal(selected.pages[0].editorial.i,0)
}

import {closeGaps,protectCopy,proofRequests} from './capabilities.mjs'
{
 const original='Keep this verified original.'
 const quote='All deliveries generate signed notifications for the configured endpoint.'
 const terms=[{id:'a',label:'Webhook',condition:'Signed notifications',keywords:'deliveries'}]
 const library={original,pages:[]}
 const missing=await closeGaps(library,terms,[],()=>assert.fail())
 assert.equal(missing.proof[0].status,'unconfirmed')
 const blocked=await closeGaps(library,terms,[{url:'https://example.org/docs',text:quote}],async()=>({links:[{need:'a',source:0,status:'restricted',limit:'enterprise'}]}))
 assert.equal(blocked.proof[0].status,'restricted')
 assert.equal(blocked.pages.length,0)
 const card={original,sources:[{quote,displayed:quote},{quote:'Unrelated',displayed:'Unrelated'}]}
 const checks=[{status:'partial',supported:false,conditions:[{status:'direct',source:1,quote}]}]
 assert.equal(protectCopy(card,checks).enriched,original+'\n'+quote)
 assert.equal(protectCopy(card,checks,true).enriched,original)
 assert.equal(protectCopy(card,[{...checks[0],status:'conflicting'}]).sources.length,0)
 const r={needs:[['Confirm endpoint']],briefs:['Buyer question'],reviews:[{j:0,checks}]}
 assert.equal(proofRequests(r,0).length,1)
 r.reviews.push({j:0,checks})
 assert.deepEqual(proofRequests(r,0),[])
 assert.equal(card.sources.length,2)
}
import {freezeIndex,withHeadings,contextualCard,combinedView,selectBundle,scopeEvidence} from './capabilities.mjs'
{
 const quote='A sandbox server processes test messages without sending them to real inboxes.'
 const url='https://example.org/docs/sandbox'
 const docs=[{url,title:'Server sandbox mode | Example',text:quote}]
 const l=withHeadings({original:'Original',index:freezeIndex(docs),pages:[{sources:[{quote,url}]}]},docs)
 const view=combinedView(l,['Sandbox'],[['test messages']])
 assert.equal(view.pages[0].sources[0].quote,quote)
 assert.equal(contextualCard(l,[0,-1,-1]).sources[0].heading,'Server sandbox mode')
 assert.equal(withHeadings(libraryForTest(),[{...docs[0],text:'unrelated'}]).pages[0].sources[0].heading,undefined)
 function libraryForTest(){return {pages:[{sources:[{quote,url}]}]}}
 await assert.rejects(selectBundle(async()=>({ids:[7,0,0]}),[],[quote]))
 const chosen=scopeEvidence({...buyerCard(l,[0,-1,-1]),preflight:[{conditions:[{status:'direct',quote}]}]})
 assert.deepEqual(chosen.sources[0].scope,[0])
 assert(chosen.enriched.startsWith('Original\nFor brief 1 only'))
}

import {cleanCandidate} from './capabilities.mjs'
{
 const r=cleanCandidate({original:'Original',sources:[{displayed:'SecurityView security details basicAuth Path domainstringrequired'}]})
 assert.equal(r.enriched,r.original)
 assert.equal(r.rejectedMarkup,1)
}
import {proofIndex,contractChecks,exampleChecks} from './capabilities.mjs'
{
 const doc={url:'https://example.org/help',text:'Sample {"Headers":[{"Name":"A","Value":"One"},{"Name":"B","Value":"Two"}]} here.'}
 const [s]=exampleChecks(doc)
 assert(s.assertions.every(a=>a.pass))
 assert.equal(contractChecks(s)[0].pass,true)
 assert.equal(contractChecks({...s,quote:'{"Headers":[]}'} )[0].pass,false)
 assert.deepEqual(proofIndex([doc],['https://elsewhere.org']),[])
 assert.equal(exampleChecks({...doc,text:'{"token":"dummy"}'}).length,0)
 assert.equal(exampleChecks({...doc,text:'{"field":invalid}'}).length,0)
}
{
 const example=Content=>contractChecks({assertions:[],quote:JSON.stringify({Name:'a.txt',ContentType:'text/plain',Content})})[0].pass
 assert.equal(example('YWJj'),true)
 assert.equal(example('invalid !'),false)
}
