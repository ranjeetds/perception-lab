import {interventions,diagnosis} from './level.mjs'
import {experiment} from './client.mjs'
import {repeatedIntervention,compareInterventions,explainDecision,validateChallenge,nextRevision,refineEvidence,measureShortlist} from './competition.mjs'

export function mountCompetition(parent,host){
 const el=(node,tag,text='',cls='')=>{
  const e=document.createElement(tag);e.textContent=text;e.className=cls;node.append(e);return e
 }
 const heading=el(parent,'summary')
 el(heading,'small','Competitive test')
 el(heading,'strong','Would buyers shortlist you?')
 el(heading,'span','Compare 3 businesses ↗')
 const intro=el(parent,'p','Compare two pages per supplier. Each trial changes one supplier while both rivals stay fixed. Two models can select up to two suppliers or abstain.')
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
 const mode=el(form,'select')
 mode.setAttribute('aria-label','Comparison design')
 for(const [value,text] of [['level','Matched evidence · automatic questions'],['compare','Compare three interventions'],['custom','Custom questions · extra evidence']]){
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
  const level=mode.value!=='custom'
  for(const box of [extra,...briefs])box.parentElement.hidden=level
  for(const b of briefs)b.required=!level
  more.hidden=!level;refineLabel.hidden=mode.value!=='level'
  reserve.hidden=level
  note.previousElementSibling.hidden=level
  note.hidden=!level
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
    r.briefs=await request({op:'questions',topic:r.topic})
    for(const q of r.briefs)el(out,'p',q)
    for(const pair of urls){
     state.textContent='Reviewing equal-length drafts for supplier '+(labels.length+1)+' of 3…'
     const profile=await request({op:'profile',topic:r.topic,urls:pair,compare})
     const name=new URL(profile.sources[0].url).hostname.replace(/^www\./,'')
     if(labels.includes(name))throw Error('Choose three distinct suppliers')
     labels.push(name);r.packets.push(profile)
     const d=el(out,'details','','claim')
     el(d,'summary',name+(compare?' · Original profile':' · '+profile.lengths[0]+' words each'))
     for(const [title,text] of Object.entries(compare?{original:profile.copy.original}:profile.copy)){el(d,'h3',title);el(d,'p',text)}
     for(const p of profile.sources){el(d,'small',p.url);el(d,'blockquote',p.excerpt)}
     el(d,'p','Model review · '+profile.review.reason)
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
