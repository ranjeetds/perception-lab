import {contractChecks,cleanCandidate,combinedView,scopeEvidence,searchIndex,contextualCard,protectCopy,proofRequests,routeEvidence,landingHTML,indexedPassages,buyerCard} from './capabilities.mjs'
import {parityRound,releaseDecision,repeatRisks} from './parity.mjs'
import {interventions,diagnosis} from './level.mjs'
import {experiment} from './client.mjs'
import {reviewPortfolio,alternateLibraries,needDecision,freezeNeed,retestNeed,citationIssue,isolatedRound,isolationGate,repeatedIntervention,compareInterventions,explainDecision,validateChallenge,nextRevision,refineEvidence,measureShortlist} from './competition.mjs'

export function mountCompetition(parent,host){
 const el=(node,tag,text='',cls='')=>{
  const e=document.createElement(tag);e.textContent=text;e.className=cls;node.append(e);return e
 }
 const heading=el(parent,'summary')
 el(heading,'small','Competitive test')
 el(heading,'strong','Would buyers shortlist you?')
 el(heading,'span','Compare 3 businesses ↗')
 const intro=el(parent,'p','Compare two pages per supplier. Each trial changes one supplier while both rivals stay fixed. Two models can select up to two suppliers or abstain.')
 {
 const audit=el(parent,'details')
 el(audit,'summary','Three-model release review · check six buyer needs together')
 el(audit,'p','Load a JSON report from verify-portfolio.mjs. Review the original, earlier evidence and edited pages across six supplier orders. Results are recalculated locally from the supplied votes. File origin is not authenticated.')
 const upload=el(audit,'input')
 upload.type='file';upload.accept='.json';upload.setAttribute('aria-label','Load three-model report')
 const review=el(audit,'div')
 upload.onchange=async()=>{
  review.replaceChildren()
  try{
   const file=upload.files[0]
   if(!file||file.size>12000000)throw Error()
   const run=JSON.parse(await file.text())
   const {approved,scores}=reviewPortfolio(run)
   el(review,'h3',approved?'Six needs passed · ready for editorial review':'Hold publication')
   for(const [k,s] of scores.entries()){
    const d=el(review,'details')
    el(d,'summary',s.business+' · '+(s.pass?'Passed':'Hold')+' · '+s.need)
    el(d,'p',run.questions[k])
    el(d,'blockquote',run.attempts.at(-1).copy[k])
    for(const m of s.results)el(d,'p',m.model+' · '+m.gains+'/6 new entries vs original · '+m.retained+'/6 shortlisted in both edited versions · '+m.losses+' lost ranks across all needs')
   }
   if(approved)for(const [j,name] of [...new Set(run.entries.map(x=>x.business))].entries()){
    const b=el(review,'button','Download '+name+' copy');b.type='button'
    b.onclick=()=>{
     const a=document.createElement('a')
     a.href=URL.createObjectURL(new Blob([run.pages[j]],{type:'text/plain'}))
     a.download='reviewed-'+(j+1)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
    }
   }
  }catch{review.replaceChildren();el(review,'p','Incomplete or inconsistent evidence. Keep original copy.')}
 }
 }
 const form=el(parent,'form')
 const field=(node,title,placeholder,n=1500)=>{
  const label=el(node,'label',title),box=el(label,'input')
  box.required=true;box.maxLength=n;box.placeholder=placeholder;return box
 }
 const topic=field(form,'Development keywords · capabilities to investigate','Example: private previews for client websites',180)
 const grid=el(form,'div','','ct-grid')
 const fields=['Your business','Competitor 1','Competitor 2'].map((name,index)=>{
  const card=el(grid,'div')
  el(card,'h3',name)
  return [field(card,'Product page','example.com/product'),field(card,'Related documentation','example.com/help')]
 })
 const more=el(form,'details','','claim')
 el(more,'summary','Additional sources · optional')
 const extraPages=fields.map((_,i)=>['Technical guide','Plan comparison'].map(title=>{
  const input=field(more,['Your business','Competitor 1','Competitor 2'][i]+' · '+title,'https://…')
  input.required=false;return input
 }))
 const refineLabel=el(form,'label','Automatically refine your business and check again on fresh questions')
 const refine=el(refineLabel,'input');refine.type='checkbox';refine.style.width='auto'
 const semanticLabel=el(form,'label','Select evidence by meaning from frozen pages · 9 additional calls')
 const semantic=el(semanticLabel,'input');semantic.type='checkbox';semantic.checked=true;semantic.style.width='auto'
 const autoLabel=el(form,'label','Refine automatically on fresh questions · up to seven trials. Each failed set stops its trial.')
 const auto=el(autoLabel,'input');auto.type='checkbox';auto.style.width='auto'
 const auditLabel=el(form,'label','Repeat flagged rankings twice · up to 288 additional model calls. All initial flags still block release.')
 const audit=el(auditLabel,'input');audit.type='checkbox';audit.style.width='auto'
 const mode=el(form,'select')
 mode.setAttribute('aria-label','Comparison design')
 for(const [value,text] of [['need','Verify one buyer need'],['cited','Isolated questions · confirm cited passages'],['isolated','Isolated questions · confirm verified copy'],['explore','Isolated questions · compare refinements'],['level','Matched evidence · automatic questions'],['parity','Buyer pages · six orders'],['compare','Compare three interventions'],['custom','Custom questions · extra evidence']]){
  const option=el(mode,'option',text);option.value=value
 }
 const extra=field(form,'Extra evidence for your business (optional)','example.com/docs or a case study')
 extra.required=false
 const briefs=['Held-out buyer need','Important exception','Alternative use case'].map((title,i)=>field(form,title,['An agency needs a preview URL for each proposed change.','Previews must be private while production stays public.','A team needs automated builds for several customer projects.'][i],400))
 const reserve=el(form,'details','','claim')
 el(reserve,'summary','Optional automatic refinement · three fresh questions')
 const fresh=[1,2,3].map(n=>field(reserve,'Reserve question '+n,'Keep separate from the first round',400))
 for(const box of fresh)box.required=false
 el(form,'p','Use public pages only. The models receive selected excerpts and buyer briefs. Up to 18 calls or 30 with refinement before retries. This simulation cannot predict public app recommendations.','notice')
 const note=el(form,'p','','notice')
 mode.onchange=()=>{
  autoLabel.hidden=semanticLabel.hidden=auditLabel.hidden=mode.value!=='parity'
  const level=mode.value!=='custom'
  for(const box of [extra,...briefs])box.parentElement.hidden=level
  for(const b of briefs)b.required=!level
  more.hidden=!level;refineLabel.hidden=mode.value!=='level'
  reserve.hidden=level
  note.previousElementSibling.hidden=level
  note.hidden=!level
  topic.parentElement.firstChild.textContent=mode.value==='need'?'Buyer question to verify':'Development keywords · capabilities to investigate'
  topic.placeholder=mode.value==='need'?'Can I preview a template using sample data?':'Example: private previews for client websites'
  if(mode.value==='need'){
   note.textContent='Use official pages from one origin per business. We freeze the copy, then test three fresh phrasings across six orders and two models. Every comparison must gain a shortlist spot to qualify. Up to 220 model calls plus preparation and retries. No automatic publishing.'
   return
  }
  if(['need','isolated','explore','cited'].includes(mode.value)){
   note.textContent='Use two to four pages from the same official origin per business. Each question runs alone. Compare refinements to test retrieval, examples and strict filtering. Confirmation keeps the strict rule fixed for all nine questions. Up to 513 model calls plus preparation and retries. JSON checks run locally and do not contact supplier APIs.'
   return
  }
  if(mode.value==='parity'){
   note.textContent='Enter a market category without supplier names. All three businesses get the same evidence allowance. A passing trial needs three sets, with both judges verifying every requirement. Automatic refinement starts a new trial after a failed set. Search up to sixteen linked documentation pages per business. Drafts stay private. The editor never sees test questions. Up to 185 calls per trial plus optional retrieval, profile preparation, up to 96 writing and review calls, and retries. No website changes.'
   return
  }
  if(mode.value==='compare'){
   note.textContent='Compare an additional source fact, a benefit-led rewrite and a bullet list against two unchanged readings. Only qualifying changes advance to fresh questions. Use equal numbers of public sources. Up to 88 ranking calls plus profile preparation.'
   return
  }
  note.textContent='Use two to four public pages per supplier, the same count for each. Compare equal-word-count summaries of the same facts. Three questions are generated from the topic alone. Two models, two orders and an unchanged rerun. Up to 72 calls before retries, plus up to 34 for two optional follow-ups. No pages are published.'
 }
 mode.onchange()
 const actions=el(form,'div','','actions')
 const start=el(actions,'button','Run competitive test →','primary')
 const stop=el(actions,'button','Stop');stop.type='button';stop.hidden=true
 const download=el(actions,'button','Export evidence');download.type='button';download.hidden=true
 const state=el(parent,'p');state.setAttribute('role','status')
 const out=el(parent,'div','','ct-result')
 let active,report
 stop.onclick=()=>active?.abort()
 download.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  a.download='shortlist-experiment.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 const print=(r,labels)=>{
  const data=validateChallenge(r.ballots,0,r.models)
  const selected=r.packets.map(p=>p.pair)
  if(r.refinement)selected[0]={...selected[0],bridge:r.refinement.bridge}
  for(const x of data.rows)x.diagnosis=explainDecision(x,r.briefs[x.id-1],selected)
  r.comparison=data
  const s=data.summary
  el(out,'h2',s.before+' → '+s.after+' shortlist appearances out of '+s.total)
  el(out,'p',s.gained+' gained · '+s.lost+' lost · '+s.firstBefore+' → '+s.firstAfter+' first choices')
  el(out,'p','Unchanged rerun · '+data.drift.after+' appearances. '+(data.drift.gained+data.drift.lost)+' inclusion changes without an edit.')
  el(out,'p','Against both controls · '+data.rows.filter(x=>x.gain).length+' confirmed gains. Against either control · '+data.rows.filter(x=>x.lost).length+' losses and '+data.rows.filter(x=>x.demoted).length+' first-place demotions.')
  el(out,'strong',data.recommend?'Repeated gains on both models. Review the proposed wording.':'Keep the original. A repeatable gain without losses or demotions was not established.')
  for(const model of r.models){
   const rows=data.rows.filter(x=>x.model===model),m=measureShortlist(rows)
   el(out,'h3',r.ballots.find(b=>b.model===model).name+' · '+m.before+' → '+m.after+' / 6')
   for(const x of rows){
    const d=el(out,'details','','claim')
    const pos=n=>n<0?'Out':n===0?'First':'Second'
    el(d,'summary','Trial '+(x.trial+1)+' · Brief '+x.id+' · '+pos(x.before)+' / '+pos(x.control)+' → '+pos(x.after))
    el(d,'p',r.briefs[x.id-1])
    el(d,'strong',x.diagnosis.status)
    el(d,'p',x.diagnosis.action)
    for(const [title,b] of [['Before',x.original],['Unchanged rerun',x.rerun],['After',x.revision]]){
     el(d,'strong',title+' · '+(b.picks.map(k=>labels[k]).join(' → ')||'None'))
     el(d,'p',b.reason)
    }
    el(d,'small','Supplier codes A / B / C · '+r.ballots.find(b=>b.model===model&&b.trial===x.trial).order.map(i=>labels[i]).join(' / '))
   }
  }
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  if(active)return
  const matched=mode.value!=='custom',compare=mode.value==='compare'
  const urls=fields.map((a,i)=>[...a,...(matched?extraPages[i].filter(x=>x.value.trim()):[])].map(x=>x.value.trim()))
  if(new Set(urls.map(a=>a.length)).size!==1){state.textContent='Give each business the same number of public sources.';return}
  if(new Set(urls.flat()).size!==urls.flat().length||!matched&&new Set(briefs.map(x=>x.value.trim())).size!==3){state.textContent='Use distinct public pages and distinct buyer briefs.';return}
  const unseen=matched?[]:fresh.map(x=>x.value.trim())
  if(unseen.some(Boolean)&&(!unseen.every(Boolean)||new Set([...briefs.map(x=>x.value.trim()),...unseen].map(x=>x.toLowerCase())).size!==6)){
   state.textContent='Supply three distinct reserve questions or leave all three empty.';return
  }
  mode.disabled=true
  active=new AbortController()
  report={at:new Date().toISOString(),topic:topic.value.trim(),briefs:briefs.map(x=>x.value.trim()),packets:[],ballots:[],usage:[],status:'Incomplete'}
  const r=report
  out.replaceChildren();stop.hidden=false;download.hidden=true;start.disabled=true
  for(const i of form.querySelectorAll('input'))i.disabled=true
  const transport=async(url,options)=>{
   const send=host?.options?.transport||fetch
   const response=await send(url,options)
   if(response.status!==429)return response
   state.textContent='Rate limit reached. Retrying in one minute…'
   await new Promise((resolve,reject)=>{
    const timer=setTimeout(resolve,61000)
    options.signal.addEventListener('abort',()=>{clearTimeout(timer);reject(Error('Stopped'))},{once:true})
   })
   return send(url,options)
  }
  async function request(body){
   let data
   await experiment(body,{...host?.options,transport,url:'/api/v1/competition',editing:true,signal:active.signal,onUpdate(event){
    if(event.type==='start'&&event.models)r.judges=Object.keys(event.models)
    if(event.type==='stage')state.textContent=event.message
    if(event.type==='usage')r.usage.push(event)
    if(['packet','ballots'].includes(event.type))data=event.data
   }})
   if(!data)throw Error('Incomplete response')
   return data
  }
  try{
   const labels=[]
   if(matched){
    state.textContent='Generating independent buyer questions…'
    r.design='Matched evidence'
    const isolated=['need','isolated','explore','cited'].includes(mode.value)
    const parity=mode.value==='parity'||isolated
    r.training=parity?await request({op:'plan',market:r.topic}):undefined
    r.briefs=parity?[]:await request({op:'questions',topic:r.topic})
    for(const q of r.briefs)el(out,'p',q)
    for(const pair of urls){
     state.textContent='Reviewing equal-length drafts for supplier '+(labels.length+1)+' of 3…'
     const profile=await request({op:'profile',topic:r.topic,urls:pair,compare,terms:r.training,isolated})
     const name=new URL(profile.sources[0].url).hostname.replace(/^www\./,'')
     if(labels.includes(name))throw Error('Choose three distinct suppliers')
     labels.push(name);r.packets.push(profile)
     const d=el(out,'details','','claim')
     el(d,'summary',name+(compare?' · Original profile':' · '+profile.lengths[0]+' words each'))
     for(const [title,text] of Object.entries(compare?{original:profile.copy.original}:profile.copy)){el(d,'h3',title);el(d,'p',text)}
     for(const p of profile.sources){el(d,'small',p.url);el(d,'blockquote',p.excerpt)}
     el(d,'p','Model review · '+profile.review.reason)
    }
    if(isolated){
     r.design='Isolated buyer questions'
     const confirmOnly=mode.value!=='explore'
     const libraries=r.packets.map(p=>({original:p.copy.original,index:p.index}))
     r.contracts=libraries.map((l,j)=>{
      const checks=l.index.flatMap(s=>contractChecks(s).map(a=>({...a,url:s.url})))
      const d=el(out,'details','','claim')
      el(d,'summary',labels[j]+' · '+checks.filter(a=>a.pass).length+' of '+checks.length+' example checks passed')
      el(d,'p','Only the captured examples were tested. A missing field does not rule out supplier support.')
      for(const a of checks){
       el(d,'p',a.name+' · '+(a.pass?'Demonstrated':'Not established by this example'))
       el(d,'small',a.url)
      }
      return checks
     })
     async function verifyOne(record,seed,target,alternative=false){
      record.design='Verify one buyer need'

      const call=body=>request({op:'isolated',...body})
      record.seed=seed
      const fixed=freezeNeed(record.seed)
      record.briefs=await request({op:'needQuestions',need:seed.question})
      if(alternative&&record.briefs.some(q=>record.excluded.includes(q.trim().toLowerCase())))throw Error('Question reused. Alternate held.')
      record.rounds=[]
      el(target,'h2',seed.question)
      for(const question of record.briefs){
       state.textContent='Checking phrasing '+(record.rounds.length+1)+' of 3 · both models, six orders'
       const row=await retestNeed(fixed,question,call,2)
       record.rounds.push(row)
       const detail=el(target,'details','','claim')
       el(detail,'summary',question)
       for(const [j,c] of row.cards.entries()){
        const rows=row.scores[j].rows
        el(detail,'strong',labels[j]+' · '+rows.filter(x=>x.gain).length+'/12 supported entries')
        for(const v of c.reviews)el(detail,'p',v.reason)
        if(!c.sources.length)el(detail,'p','Original retained. No supported addition was available.')
       }
      }
      record.release=labels.map((name,j)=>({name,...needDecision(record.seed,record.rounds,j)}))
      for(const d of record.release){
       const panel=el(target,'article','','claim')
       el(panel,'h3',d.name+' · '+(d.approved?'Verified for this need':'Keep original'))
       el(panel,'p',d.counts.map((v,i)=>(r.judges?.[i]||'Model '+(i+1))+' '+v+'/18').join(' · ')+' · '+d.losses+' losses')
       if(!d.approved){el(panel,'p',d.issues.join(' · '));continue}
       const save=el(panel,'button','Save need for three-model review')
       save.type='button'
       save.onclick=()=>{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([JSON.stringify({...d,business:d.name})],{type:'application/json'}))
        a.download='verified-need.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
       }
       el(panel,'small','Original')
       el(panel,'p',d.original)
       el(panel,'small','Verified additions')
       for(const s of d.sources){
        el(panel,'blockquote',s.quote)
        const a=el(panel,'a','Read first-party evidence ↗')
        a.href=s.url;a.target='_blank';a.rel='noopener noreferrer'
       }
       const button=el(panel,'button','Download verified copy')
       button.type='button'
       button.onclick=()=>{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([d.revision],{type:'text/plain'}))
        a.download=d.name+'-verified.txt';a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),3000)
       }
      }
      if(!alternative&&!record.release.some(d=>d.approved)){
       const retry=el(target,'button','Test alternate evidence on fresh questions')
       retry.type='button'
       retry.onclick=async()=>{
        if(active)return
        active=new AbortController()
        start.disabled=mode.disabled=retry.disabled=true;stop.hidden=false
        const next=el(target,'section')
        el(next,'h2','Alternate evidence')
        record.alternate={status:'Incomplete',excluded:record.briefs.map(q=>q.trim().toLowerCase())}
        try{
         const nextSeed=await isolatedRound(alternateLibraries(libraries,seed),seed.question,3,call,2)
         await verifyOne(record.alternate,nextSeed,next,true)
        }catch(error){state.textContent='Incomplete · '+error.message}
        finally{active=null;start.disabled=mode.disabled=false;stop.hidden=true}
       }
      }
      state.textContent='108 paired decisions · scope limited to this buyer need'
      record.status='Complete'
     }
     if(mode.value==='need'){
      state.textContent='Selecting and freezing source-backed copy…'
      const seed=await isolatedRound(libraries,r.topic,3,body=>request({op:'isolated',...body}),2)
      await verifyOne(r,seed,out)
      return
     }
     const sets=await request({op:'blind',market:r.topic})
     r.briefs=sets.flat()
     r.rounds=[]
     for(const [phase,questions] of sets.entries()){
      el(out,'h2',confirmOnly?'Confirmation set '+(phase+1):['Document retrieval','Prioritize tested examples','Withhold incomplete additions'][phase])
      for(const q of questions){
       state.textContent='Testing question '+(1+r.rounds.length)+' of 9 · six supplier orders'
       const row=await isolatedRound(libraries,q,mode.value==='cited'?3:confirmOnly?2:phase,body=>request({op:'isolated',...body}),2)
       r.rounds.push(row)
       el(out,'h3',q)
       if(row.scores.some((s,j)=>s.pass&&!citationIssue(q,row.cards[j]))){
        const button=el(out,'button','Verify this need on three new phrasings')
        button.type='button'
        const target=el(out,'div')
        button.onclick=async()=>{
         if(active)return
         active=new AbortController()
         start.disabled=mode.disabled=button.disabled=true;stop.hidden=false
         const record={status:'Incomplete'}
         ;(r.confirmations??=[]).push(record)
         try{await verifyOne(record,row,target)}
         catch(error){state.textContent='Incomplete · '+error.message;button.disabled=false}
         finally{active=null;start.disabled=mode.disabled=false;stop.hidden=true}
        }
       }
       for(const [j,c] of row.cards.entries()){
        const d=el(out,'details','','claim'),rows=row.scores[j].rows
        el(d,'summary',labels[j]+' · '+(c.original===c.enriched?'Original retained':rows.filter(x=>x.gain).length+' model-supported entries · '+rows.filter(x=>x.risk).length+' lost positions'))
        const issue=citationIssue(q,c)
        if(issue)el(d,'p','Withheld from confirmation · '+issue)
        el(d,'p','Original · '+c.original)
        for(const [i,v] of c.reviews.entries())el(d,'p',(r.judges?.[i]||'Reviewer '+(i+1))+' · '+v.status+' · '+v.reason)
        for(const s of c.sources){
         el(d,'small',(c.held||s.omitted?'Withheld · ':'')+s.url)
         el(d,'blockquote',s.quote)
         if(s.assertions)el(d,'p','Example fields checked against a missing-field control · '+s.assertions.map(a=>a.field+' ('+a.type+')').join(', '))
        }
       }
      }
     }
     r.release=labels.map((name,j)=>({name,approved:isolationGate(r.rounds,j)}))
     for(const d of r.release)el(out,'p',d.name+' · '+(d.approved?'Eligible for review':'Keep original'))
     state.textContent='324 paired decisions · identical inputs reuse the same ballot.'
     r.status='Complete';return
    }
    if(parity){
     r.design='Six orders · equal enrichment'
     r.rounds=[]
     const libraries=r.packets.map(p=>p.library)
     for(const [j,p] of r.packets.entries()){
      const d=el(out,'details','','claim')
      el(d,'summary',labels[j]+' · '+p.graph.edges.length+' evidence links · '+p.graph.gaps.length+' conditions without full support')
      el(d,'p','Missing evidence means the supplied pages did not establish a condition. It does not rule out a capability.')
      for(const t of r.training){
       el(d,'strong',t.label+' · '+t.condition)
       const links=p.graph.edges.filter(e=>e.need===t.id)
       if(!links.length)el(d,'p','No evidence located')
       for(const edge of links){
        const source=p.graph.sources[edge.source]
        el(d,'p',edge.status+' · '+edge.limit)
        el(d,'blockquote',source.quote)
        el(d,'small',source.url)
       }
      }
      const library=libraries[j]
      const section=el(out,'details','','claim')
      el(section,'summary',labels[j]+' · '+library.pages.length+' buyer page drafts')
      el(section,'p',p.discovery.found.length+' additional pages retrieved · '+p.discovery.missed.length+' unavailable')
      for(const url of p.discovery.found)el(section,'small',url)
      if(p.withheld?.length)el(section,'p',p.withheld.length+' sections withheld because the evidence review did not approve them.')
      for(const gap of library.proof||[]){
       el(section,'strong',gap.condition+' · '+gap.status)
       el(section,'p',gap.action)
       if(gap.source)el(section,'blockquote',gap.source.quote)
      }
      for(const [k,page] of library.pages.entries()){
       const draft=el(section,'details','','claim')
       el(draft,'summary',(page.editorial?.title||page.label)+(page.conditions.some(c=>!c.documented)?' · needs evidence':''))
       for(const source of page.sources){
        el(draft,'blockquote',source.quote)
        const a=el(draft,'a','Read source ↗')
        a.href=source.url;a.target='_blank';a.rel='noopener noreferrer'
       }
       if(page.editorial){el(draft,'h4',page.editorial.title);el(draft,'p',page.editorial.copy)}
       else el(draft,'p','Internal evidence only · no approved copy')
       const button=el(draft,'button','Download draft HTML')
       button.type='button'
       button.onclick=()=>{
        const a=document.createElement('a')
        a.download=labels[j]+'-buyer-'+(k+1)+'.html'
        a.href=URL.createObjectURL(new Blob([landingHTML(labels[j],page,library.original)],{type:'text/html'}))
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
       }
      }
     }
     if(libraries.some(l=>!l.pages.length))throw Error('At least one supplier has no approved evidence. Add source pages for all suppliers before running comparisons.')
     state.textContent='Profiles frozen. Generating unseen questions…'
     const history=new Set()
     r.trials=[]
     for(let pass=0;pass<(auto.checked&&semantic.checked?7:1);pass++){
     const strategy=['Direct evidence','Fully supported questions only','Verbatim evidence','Original heading and excerpt','Document search','Question-specific evidence','Combined source passages'][pass]
     el(out,'h2',strategy)
     r.rounds=[]
     const sets=await request({op:'blind',market:r.topic+['',' • integration workflows',' • operational troubleshooting',' • production launch',' • everyday tasks',' • single capabilities',' • developer integration'][pass].slice(0,180-r.topic.length)})
     for(const question of sets.flat()){
      const key=question.trim().toLowerCase()
      if(history.has(key))throw Error('Repeated holdout question. No release.')
      history.add(key)
     }
     r.trials.push({strategy,sets,rounds:r.rounds})
     r.briefs=sets.flat()
     for(const [n,questions] of sets.entries()){
      const needs=await request({op:'split',briefs:questions})
      const cards=[]
      for(const library of libraries){
       if(!semantic.checked){cards.push(routeEvidence(library,questions));continue}
       const view=pass===6?combinedView(library,questions,needs):pass>=4?searchIndex(library,questions,needs):library
       const options=indexedPassages(view).map(s=>s.quote)
       const ids=options.length?await request({op:pass===6?'bundle':'select',briefs:questions,options}):[-1,-1,-1]
       const c=pass===3?contextualCard(library,ids):buyerCard(view,ids)
       c.catalog=JSON.stringify(library)
       if(!c.sources.length){cards.push(c);continue}
       const checks=await request({op:'audit',i:0,briefs:questions,needs,passages:[c.original,...c.sources.map(s=>s.quote)],displayed:[c.original,...c.sources.map(s=>s.displayed)]})
       const selected=protectCopy(c,checks,pass===1)
       if(pass===2){
        selected.sources=selected.sources.map(s=>({...s,displayed:s.quote}))
        selected.enriched=[selected.original,...selected.sources.map(s=>s.quote)].join('\n')
       }
       const checked={...selected,preflight:checks}
       cards.push(cleanCandidate(pass>=5?scopeEvidence(checked):checked))
      }
      const cache=new Map()
      let done=0
      const result=await parityRound([...cards],questions,async(i,trial,variant,texts,briefs)=>{
       const key=trial+'_'+variant
       if(!cache.has(key)){
        state.textContent='Round '+(n+1)+' of 3 · comparison '+(++done)+' of 24'
        cache.set(key,await request({op:'rotation',texts,briefs,trial,variant}))
       }
       return cache.get(key)[i].results
      },(i,j,text,briefs)=>request({op:'audit',i,briefs,needs,passages:[cards[j].original,...cards[j].sources.map(s=>s.quote)],displayed:[cards[j].original,...cards[j].sources.map(s=>s.displayed||s.quote)]}))
      result.needs=needs
      if(audit.checked){
       const repeatCache=new Map()
       result.repeats=await repeatRisks(result,async(i,trial,variant,texts,briefs,order,rep)=>{
        const key=[trial,variant,rep].join('_')
        if(!repeatCache.has(key)){
         state.textContent='Round '+(n+1)+' · rechecking flagged comparisons'
         repeatCache.set(key,await request({op:'rotation',texts,briefs,trial,variant}))
        }
        return repeatCache.get(key)[i].results
       })
      }
      result.requests=cards.map((_,j)=>proofRequests(result,j))
      result.controls=cards.map(c=>c.original===c.enriched)
      r.rounds.push(result)
      el(out,'h3','Round '+(n+1)+' · equal evidence allowance')
      for(const q of questions)el(out,'p',q)
      result.scores.forEach((s,j)=>{
       const d=el(out,'details','','claim')
       el(d,'summary',labels[j]+' · '+(releaseDecision(r.rounds,j)?'Confirmed':s.pass?'Round passed':'Hold')+' · orders with verified gains by model '+s.coverage.join('/6 and ')+'/6')
       el(d,'p',result.controls[j]?'No change was eligible. '+s.rows.filter(x=>x.risk).length+' lost positions on identical inputs measure model variability.':s.rows.filter(x=>x.risk).length+' lost positions · '+s.rows.filter(x=>x.gain).length+' supported gains')
       el(d,'p',((cards[j].withheld||0)+(cards[j].rejectedMarkup||0))+' additions withheld · '+result.requests[j].length+' open evidence requests')
       for(const gap of result.requests[j]){el(d,'strong',gap.condition);el(d,'p',gap.action)}
       for(const f of result.repeats?.flags.filter(f=>f.j===j)||[])el(d,'p','Order '+(f.trial+1)+' · Q'+(f.q+1)+' · '+f.status)
       for(const p of cards[j].sources){el(d,'small',p.url);el(d,'blockquote',p.quote)}
       for(const v of result.reviews.filter(x=>x.j===j))for(const x of v.checks){el(d,'p',(r.judges?.[v.i]||'Reviewer '+(v.i+1))+' · Q'+x.id+' · '+x.status+' · '+x.score+'% complete')
        for(const c of x.conditions){
         el(d,'strong',c.condition+' · '+c.status)
         el(d,'p',c.reason)
         if(c.quote)el(d,'blockquote',c.quote)
        }
        if(x.missing.length)el(d,'p','Missing limits · '+x.missing.join(', '))
       }
      })
      if(auto.checked&&result.scores.some(s=>!s.pass))break
     }
     if(libraries.every((_,j)=>releaseDecision(r.rounds,j)))break
     }
     r.release=libraries.map((c,j)=>{
      const approved=semantic.checked&&releaseDecision(r.rounds,j)&&c.pages.length>0&&c.pages.every(p=>!!p.editorial)
      const additions=r.rounds.flatMap(round=>round.cards[j].sources.map(s=>({url:s.url,displayed:s.displayed})))
      return {name:labels[j],approved,original:c.original,additions:approved?additions:[],pages:approved?c.pages.filter(p=>additions.some(a=>a.displayed===p.editorial.copy&&a.url===p.sources[p.editorial.i].url)):[]}
     })
     el(out,'h3','Release decision')
     const total=r.trials.flatMap(t=>t.rounds)
     const controls=total.reduce((n,z)=>n+z.controls.filter(Boolean).length*36,0)
     const verified=total.flatMap(z=>z.scores.flatMap(s=>s.rows)).filter(x=>x.gain).length
     el(out,'p',verified+' verified entries · '+(total.length*108-controls)+' changed comparisons · '+controls+' identical controls')
     el(out,'p','Each question is repeated across six supplier orders and two judges. These observations are related.')
     for(const c of r.release)el(out,'p',c.name+' · '+(c.approved?'All three sets passed':'Keep original'))
     r.status='Complete';state.textContent=r.trials.reduce((n,t)=>n+108*t.rounds.length,0)+' paired decisions · export for individual rankings and evidence.';return
    }
    if(compare){
     r.design='Three interventions'
     r.treatments=[];r.rounds=[]
     const originals=r.packets.map(p=>p.copy.original)
     for(const [i,p] of r.packets.entries()){
      state.textContent='Checking evidence for '+labels[i]
      const t=await request({op:'treatments',original:originals[i],rivals:originals.filter((_,j)=>j!==i),pool:p.pool})
      r.treatments.push(t)
      const d=el(out,'details','','claim')
      el(d,'summary',labels[i]+' · Proposed changes')
      for(const [a,v] of t.variants.entries()){
       el(d,'h4',interventions[a])
       el(d,'blockquote',v).style.whiteSpace='pre-line'
       if(a===0)el(d,'small',t.source.url)
      }
     }
     let arms=[0,1,2]
     for(const round of [1,2]){
      if(!arms.length)break
      const questions=round===1?r.briefs:await request({op:'questions',topic:r.topic.slice(0,125)+' · fresh implementation and operations scenarios'})
      if(round===2&&questions.some(q=>r.briefs.includes(q)))throw Error('Duplicate validation brief')
      const batch={questions,ballots:[]};r.rounds.push(batch)
      const cells=[[-1,-1],[-1,-2],...arms.flatMap(a=>[0,1,2].map(i=>[a,i]))]
      for(const trial of [0,1])for(const [arm,variant] of trial?cells.slice().reverse():cells){
       state.textContent='Round '+round+' · comparison '+(batch.ballots.length/2+1)+' of '+cells.length*2
       const texts=originals.map((s,i)=>variant===i?r.treatments[i].variants[arm]:s)
       const votes=await request({op:'contrast',texts,briefs:questions,trial,arm,variant})
       if(votes.length!==2)throw Error('Incomplete comparison')
       r.models??=votes.map(v=>v.model)
       batch.ballots.push(...votes)
      }
      batch.scores=compareInterventions(batch.ballots,r.models,[0,1,2],arms)
      if(round===2)for(const score of batch.scores)score.qualified=repeatedIntervention(r.rounds[0].scores.find(x=>x.arm===score.arm),score)
      el(out,'h3',round===1?'First comparison':'Fresh questions')
      for(const score of batch.scores){
       const d=el(out,'details','','claim')
       el(d,'summary',interventions[score.arm]+' · '+(score.qualified?(round===1?'Retest':'Passed twice'):'Hold'))
       for(const m of score.byModel)el(d,'p',batch.ballots.find(b=>b.model===m.model).name+' · '+m.before+' → '+m.after+' / '+m.total)
       for(const x of score.results){
        el(d,'h4',labels[x.target]+' · '+x.summary.before+' / '+x.drift.after+' → '+x.summary.after)
        el(d,'p',x.rows.filter(y=>y.gain).length+' gains against both controls · '+x.rows.filter(y=>y.lost).length+' losses · '+x.rows.filter(y=>y.demoted).length+' demotions against either control')
       }
      }
      arms=batch.scores.filter(s=>s.qualified).map(s=>s.arm)
     }
     r.status='Complete'
     state.textContent=arms.length?'Passed both rounds · '+arms.map(i=>interventions[i]).join(', ')+'. Verify facts before use.':'Keep the original. No intervention showed repeated gains without regressions.'
     return
    }
    const cards=r.packets.map(p=>p.copy)
    for(const trial of [0,1])for(const variant of (trial?[2,1,0,-2,-1]:[-1,-2,0,1,2])){
     state.textContent='Reading matched profiles · '+(r.ballots.length/2+1)+' of 10'
     const votes=await request({op:'matched',trial,variant,briefs:r.briefs,cards})
     if(!Array.isArray(votes)||votes.length!==2)throw Error('Incomplete ranking')
     r.models??=votes.map(b=>b.model)
     r.ballots.push(...votes)
    }
    r.results=labels.map((name,i)=>validateChallenge(r.ballots,i,r.models))
    r.followups=[]
    let stable=false
    if(refine.checked){
     let result=r.results[0],profile=r.packets[0],questions=r.briefs
     for(const round of [2,3]){
      state.textContent='Checking fresh buyer needs · round '+round
      const gap=diagnosis(result,questions,profile)
      if(!result.recommend){
       const next=await request({op:'repair',copy:profile.copy,sources:profile.sources,gap})
       if(next.hold){el(out,'p','No reviewed equal-length edit. Keep the original.');break}
       profile=next
      }
      const fresh=await request({op:'questions',topic:r.topic.slice(0,125)+(round===2?' · operational exceptions':' · recovery and migration constraints')})
      if(fresh.some(q=>[...r.briefs,...r.followups.flatMap(f=>f.questions)].includes(q)))throw Error('Duplicate validation brief')
      questions=fresh
      const ballots=[]
      for(const trial of [0,1])for(const variant of (trial?[0,-2,-1]:[-1,-2,0])){
       const votes=await request({op:'matched',trial,variant,briefs:questions,cards:[profile.copy,...cards.slice(1)]})
       ballots.push(...votes)
      }
      const next=validateChallenge(ballots,0,r.models)
      r.followups.push({round,profile,questions,ballots,result:next,gap})
      const d=el(out,'details','','claim')
      el(d,'summary','Round '+round+' · '+next.summary.before+' / '+next.drift.after+' → '+next.summary.after+' of 12')
      el(d,'p',profile.copy.revision)
      for(const q of questions)el(d,'p',q)
      el(d,'p','Losses against either control · '+next.rows.filter(x=>x.lost).length+' · Demotions · '+next.rows.filter(x=>x.demoted).length)
      stable=result.recommend&&next.recommend
      if(stable)break
      result=next
     }
     el(out,'strong',stable?'Repeated gains on two sets. Review the supporting sources.':'No repeated improvement. Keep the original.')
    }
    for(const [i,result] of r.results.entries()){
     el(out,'h3',labels[i]+' · '+(result.recommend?'Review candidate':'Keep original'))
     const audit=diagnosis(result,r.briefs,r.packets[i])
     el(out,'p','Original rank changed on rerun · '+audit.unstable+' / 12. Lost or demoted against either control · '+audit.losses+'.')
     if(audit.unknown.length)el(out,'p','Check documentation for '+audit.unknown.join(', ')+'. The excerpts leave these terms unverified.')
     if(audit.buried.length)el(out,'p','Terms in evidence missing from the draft · '+audit.buried.join(', '))
     for(const model of r.models){
      const rows=result.rows.filter(x=>x.model===model),s=measureShortlist(rows)
      const d=el(out,'details','','claim')
      el(d,'summary',r.ballots.find(b=>b.model===model).name+' · '+s.before+' / '+rows.filter(x=>x.control>=0).length+' → '+s.after+' of 6')
      for(const x of rows){
       el(d,'h4','Order '+(x.trial+1)+' · '+r.briefs[x.id-1])
       el(d,'small','A / B / C · '+r.ballots.find(b=>b.trial===x.trial).order.map(k=>labels[k]).join(' / '))
       for(const [title,b] of [['Original',x.original],['Rerun',x.rerun],['Revision',x.revision]])el(d,'p',title+' · '+(b.picks.map(k=>labels[k]).join(', ')||'None')+' · '+b.reason)
      }
     }
    }
    r.status='Complete';state.textContent=(36+12*r.followups.length)+' simulated decisions · original / unchanged rerun → revised. Verify facts before publication.';return
   }
   for(const [i,pairUrls] of urls.entries()){
    state.textContent='Reading supplier '+(i+1)+' of 3…'
    const packet=await request({op:'collect',topic:r.topic,urls:pairUrls,extra:i===0?extra.value.trim():undefined})
    r.packets.push(packet)
    const label=new URL(packet.pages[0].url).hostname
    if(labels.includes(label))throw Error('Choose three different suppliers.')
    labels.push(label)
    const d=el(out,'details','','claim');d.open=i===0
    el(d,'summary',label+' · '+(packet.eligible?'Clarification found':'Reference only'))
    if(packet.eligible)el(d,'p',packet.pair.issue)
    packet.pages.forEach((page,j)=>{el(d,'small',page.url);el(d,'blockquote',packet.pair.windows[j])})
   }
   const [target,...rivals]=r.packets
   const analysis=refineEvidence(r.topic,target.pair,target.sources,rivals.map(p=>p.pair))
   r.analysis=analysis
   el(out,'h3','Evidence review')
   el(out,'p','Terms elsewhere on your pages · '+(analysis.buried.join(', ')||'None'))
   el(out,'p','Terms only found in competitor excerpts · '+(analysis.rivalOnly.join(', ')||'None'))
   el(out,'p','Unverified terms · '+(analysis.unverified.join(', ')||'None')+'. Missing language cannot establish a missing feature.')
   if(analysis.winner){
    target.pair={...target.pair,bridge:analysis.winner.bridge}
    for(const c of analysis.candidates){
     const d=el(out,'details','','claim');d.open=c===analysis.winner
     el(d,'summary',(d.open?'Selected · ':'Alternative · ')+c.strategy+' · '+c.coverage+' additional terms')
     for(const p of c.sources){el(d,'small',p.url);el(d,'blockquote',p.quote)}
    }
    el(out,'p','These are excerpts for testing. Check surrounding qualifications before drafting public copy.')
   }else if(target.eligible){
    el(out,'h3','Reviewed clarification');el(out,'p',target.pair.bridge)
   }else{r.status='No evidence';state.textContent='No supported change found. Keep the original.';return}
   const pairs=r.packets.map(({pair})=>({windows:pair.windows,bridge:pair.bridge}))
   async function evaluate(round){
    for(const trial of [0,1])for(const variant of (trial?[0,-2,-1]:[-1,-2,0])){
     state.textContent='Round '+round+' · Order '+(trial+1)+' / 2 · '+(variant===0?'Revised copy':variant===-2?'Unchanged rerun':'Original copy')
     const results=await request({op:'rank',trial,variant,pairs,briefs:r.briefs})
     if(!Array.isArray(results)||results.length!==2)throw Error('Missing reader')
     r.models??=results.map(x=>x.model)
     r.ballots.push(...results)
    }
    el(out,'h3','Round '+round+' · Original / rerun → revision')
    print(r,labels)
   }
   await evaluate(1)
   const next=nextRevision(pairs[0],analysis,r.comparison,r.briefs)
   if(next&&unseen.every(Boolean)){
    r.firstRound={briefs:r.briefs,ballots:r.ballots,comparison:r.comparison,bridge:pairs[0].bridge}
    r.refinement=next
    r.ballots=[];r.briefs=unseen;delete r.comparison
    pairs[0].bridge=next.bridge
    el(out,'h3','Refinement based on missed requirements')
    for(const source of next.sources){el(out,'small',source.url);el(out,'blockquote',source.quote)}
    await evaluate(2)
   }
   r.status='Complete';state.textContent='Complete · '+(r.firstRound?24:12)+' paired decisions. No website was changed.'
  }catch(error){state.textContent=active.signal.aborted?'Stopped. Results incomplete.':'Incomplete · '+error.message}
  finally{mode.disabled=false;active=null;stop.hidden=true;start.disabled=false;download.hidden=!r.packets.length;for(const i of form.querySelectorAll('input'))i.disabled=false}
 }
}
