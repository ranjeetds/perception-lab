// Framework-independent client. Inject a same-origin transport when embedding.
export async function experiment(input,{signal,onUpdate=()=>{},transport=fetch,editing=false,url='/api/v1/experiments'}={}){
 const response=await transport(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input),signal})
 if(!response.ok)throw Error((await response.text()).slice(0,120))
 const stream=response.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer='',done=false,results=[]
 while(true){
 const chunk=await stream.read();if(chunk.done)break
 buffer+=chunk.value
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 const e=JSON.parse(line)
 if(e.type==='failure')throw Error(e.message)
 if(e.type==='source')input=e.input
 if(e.type==='result')results.push(e)
 if(e.type==='done')done=true
 onUpdate(e)
 }
 }
 if(!done||(!editing&&results.length!==input.pages.length*2))throw Error('Incomplete stream. Retry the test.')
 return results
}

export function applyEdits(source,lines){
 let out=source,limit=source.length
 for(const {at,end,evidence,text} of [...lines].sort((a,b)=>b.at-a.at)){
  if(!Number.isInteger(at)||!Number.isInteger(end)||at<0||end>limit||at>=end||source.slice(at,end)!==evidence||!text?.trim())throw Error('Source changed or edits overlap')
  out=out.slice(0,at)+text+out.slice(end)
  limit=at
 }
 return out
}

async function buyerRequest(body,options,progress,usage){
 let data
 await experiment(body,{...options,url:'/api/v1/buyers',editing:true,onUpdate(e){
  if(e.type==='usage')usage.push(e)
  if(e.type==='stage')progress(e.message)
  if(e.type==='buyers')data=e.data
 }})
 if(!data)throw Error('No complete buyer evaluation received.')
 return data
}
export async function evaluateBuyers(input,cases,{progress=()=>{},usage=[],...options}={}){
 const results=[]
 for(const [index,source] of input.pages.entries()){
  const rows=await buyerRequest({source,cases},options,progress,usage)
  if(rows.length!==2||new Set(rows.map(r=>r.model)).size!==2||rows.some(r=>r.rows.length!==cases.length))throw Error('Incomplete readings. Keep the original.')
  const pending=cases.map((c,j)=>c.terms&&rows.some(r=>['Review','Unverified'].includes(r.rows[j].state))?j:-1).filter(i=>i>=0)
  if(pending.length){
   progress('Verifying source values separately from buyer arithmetic')
   const verification=await buyerRequest({source,cases:pending.map(j=>cases[j]),evidenceOnly:true},options,progress,usage)
   for(const r of rows)pending.forEach((j,k)=>{
    if(!['Review','Unverified'].includes(r.rows[j].state))return
    const result=verification.find(m=>m.model===r.model)?.rows[k]
    if(!result||typeof result.supported!=='boolean')throw Error('Incomplete evidence verification')
    r.rows[j].verification=result
   })
  }
  results.push(...diagnoseRows(rows,cases,source).map(r=>({...r,index})))
 }
 return results
}
export async function optimise(site,{progress=()=>{},...options}={}){
 const {persona}=site.discovery,source=site.page.text
 const rounds=[],usage=[]
 progress('Creating independent buyer cases and checking the answer key')
 const checks=await buyerRequest({source},options,progress,usage)
 if(checks.length<3)throw Error('Too few verified buyer decisions. Keep the original.')
 const split=checks.length-Math.ceil(checks.length/3)
 const train=checks.slice(0,split)
 const candidates=[],reviews=[]
 let identity
 async function read(pages,questions,label){
  progress(label)
  const input={persona,pages,checks:questions.map(({question,decision})=>({question,expected:decision}))}
  const results=await evaluateBuyers(input,questions,{...options,progress,usage})
  if(results.some(r=>r.error||r.rows.some(x=>x.state==='Error')))throw Error('Incomplete readings. Keep the original.')
  const signature=JSON.stringify(results.filter(r=>!r.index).map(r=>r.model).sort())
  if(results.some(r=>!results.some(a=>a.index===0&&a.model===r.model)))throw Error('Reader mismatch.')
  identity??=signature
  if(identity!==signature)throw Error('Models changed during comparison.')
  const scores=pages.map((_,i)=>results.filter(r=>r.index===i).flatMap(r=>r.rows).filter(x=>x.state==='Correct').length)
  rounds.push({label,scores,results})
  return {input,results,scores}
 }
 const stable=rows=>rows.every(r=>r.rows.slice(0,split).every(x=>x.state==='Correct'))
 const original=await read([source],train,'Diagnosing original answers')
 const plan=repairPlan(original.results,train,source)
 const {targets}=plan
 const direction=plan.direction+' '
 let leader=original.results,winner=-1,top=original.scores[0],previous='',warning=''
 for(let step=1;plan.edit&&step<=3;step++){
  progress('Draft '+step+' · Repairing '+[...new Set(plan.errors.map(e=>e.kind))].join(', '))
  const feedback=direction+(step===1?warning+' '+'Clarify the page for a new buyer. Repair hard-to-read passages without changing facts.':JSON.stringify(train.map((c,j)=>({question:c.question,readings:leader.map(r=>{
   const x=r.rows[j]
   return {state:x.state,amount:x.amount,value:x.value?.slice(0,110),reason:x.reason?.slice(0,100)}
  })}))).slice(0,1400)+' '+warning.slice(0,280))
  let draft
  await experiment({source,step,previous,feedback},{...options,editing:true,url:'/api/v1/rewrite',onUpdate(e){
   if(e.type==='usage')usage.push(e)
   if(e.type==='stage')progress(e.message)
   if(e.type==='draft')draft=e.draft
  }})
  if(!draft)throw Error('Missing editorial review. Keep the original.')
  if(targets.length){
   draft.lines=draft.lines.filter(l=>targets.some(q=>{
    const pos=source.indexOf(q,Math.max(0,l.at-q.length+1))
    return pos>=0&&pos<l.end
   }))
   if(!draft.lines.length)draft.warning='The edit missed the relevant source passages. Replace the entire sentence containing each price.'
  }
  reviews.push(draft)
  warning=draft.warning
  const summary=draft.lines.map(l=>l.text).join('\n')
  const candidate=applyEdits(source,draft.lines)
  if(!summary||candidate===source||candidates.includes(candidate))continue
  const idx=candidates.push(candidate)-1
  const trial=await read([candidates[idx]],train,'Draft '+(idx+1)+' · Development checks')
  const lost=trial.results.reduce((n,r)=>n+r.rows.filter((x,j)=>x.state!=='Correct'&&leader.find(a=>a.model===r.model)?.rows[j]?.state==='Correct').length,0)
  const score=lost?-1:trial.scores[0]
  draft.candidate=idx
  if(score>top){winner=idx;leader=trial.results;previous=summary;top=score}
  else warning='Last attempt failed to improve the leader. '+repairPlan(trial.results,train,candidate).direction.slice(0,225)
  if(stable(leader))break
 }
 if(winner<0){
  let final
  for(let i=1;i<=2;i++)final=await read([source],checks,'Original verification '+i+'/2')
  const recommendation=plan.edit?'Keep A. No safe draft improved the development answers.':plan.errors.length?'Keep A. Check the reader diagnostics before changing the source.':'Keep A. No development failure needs a rewrite.'
  return {...final,optimisation:{cases:checks,plan,rounds,reviews,candidates,winner,usage,split,wins:0,held:0,losses:0,recommendation}}
 }
 const repeated=new Map()
 let final,wins=0,losses=0,held=0,unresolved=0
 for(let i=0;i<2;i++){
  final=await read([source,candidates[winner]],checks,'Validation '+(i+1)+'/2 · Original vs finalist including reserved questions')
  let gain=false
  for(const b of final.results.filter(r=>r.index===1)){
   const a=final.results.find(r=>r.index===0&&r.model===b.model)
   b.rows.forEach(({state},j)=>{
    const old=a.rows[j].state
    if(state!=='Correct')unresolved++
    if(old==='Correct'&&state!=='Correct')losses++
    if(j>=split&&state==='Correct'&&(checks[j].terms?old==='Conflict':!['Correct','Review'].includes(old))){
     gain=true;held++
     const key=b.model+'|'+j
     repeated.set(key,(repeated.get(key)||0)+1)
    }
   })
  }
  if(gain)wins++
 }
 const pass=wins===2&&!losses&&!unresolved&&[...repeated.values()].includes(2)
 const recommendation=pass?'B passed repeated checks. Review the copy before publishing.':
  losses?'Keep A. The revision lost previously supported answers.':
  unresolved?'Keep A. Some readings still need clarification.':
  'Keep A. No repeatable gain on the same reserved question and model.'
 return {...final,optimisation:{cases:checks,plan,rounds,reviews,candidates,winner,usage,split,wins,held,losses,unresolved,recommendation}}
}

// Diagnose observable failure patterns. A calculator check never changes the reader's grade.
export function diagnose(row,key,source){
 if(row.state==='Correct')return {kind:'Supported',action:'Keep the passage.'}
 if(key.terms&&row.exact&&row.value===key.decision&&row.verification?.supported)return {kind:'Evidence recovered',action:'The separate extraction found both source values. Keep the original score and show the supporting excerpts.'}
 if(!key.terms){
  return row.state==='Unverified'||!row.quote||!source.includes(row.quote)
   ?{kind:'Unclear passage',action:'Use one complete, attributable statement for the claim.'}
   :{kind:'Condition mismatch',action:'Put eligibility and exclusions next to the benefit.'}
 }
 const terms=key.terms,prices=row.rates
 const grounded=Array.isArray(prices)&&prices.length===2&&[0,1].some(i=>prices[i]===terms[0].rate&&prices[1-i]===terms[1].rate)
 if(!grounded)return {kind:'Rate selection',action:'Separate options. Label each rate with plan, unit and billing period.'}
 const excerpts=(row.quote||'').split(' … ')
 if(excerpts.length!==2||!excerpts.every((q,i)=>q.length>=4&&source.includes(q)&&(q.replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+(?:\.\d+)?/g)||[]).some(v=>Number(v)===prices[i])))
  return {kind:'Unclear passage',action:'Put the price and unit together in a self-contained sentence.'}
 const result=Number(terms.reduce((sum,t)=>sum+BigInt(t.units)*BigInt(Math.round(t.rate*1e6)),BigInt(Math.round((key.adjustment||0)*1e6))))/1e6
 const decision=result<=key.limit?'yes':'no'
 const check={result,decision,limit:key.limit}
 if(row.exact)return {kind:'Threshold comparison',check,action:'Compare the verified total with the inclusive ceiling. Keep the copy.'}
 const numbers=(row.reason||'').replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+(?:\.\d+)?/g)?.map(Number)||[]
 if(terms.some(t=>!numbers.includes(t.units))&&!numbers.includes(result))return {kind:'Unit interpretation',check,action:'Make quantities and conversion periods explicit.'}
 return {kind:'Calculation discrepancy',check,action:'Recompute with the scenario quantities. Keep the copy.'}
}
export function diagnoseRows(rows,cases,source){
 return rows.map(r=>({...r,rows:r.rows.map((x,j)=>({...x,diagnosis:diagnose(x,cases[j],source)}))}))
}
export function repairPlan(readings,cases,source){
 const errors=readings.flatMap(r=>r.rows.map((x,j)=>({...diagnose(x,cases[j],source),j}))).filter(x=>x.kind!=='Supported')
 const edit=errors.filter(x=>!['Calculation discrepancy','Threshold comparison','Evidence recovered'].includes(x.kind))
 const targets=[...new Set(edit.flatMap(x=>cases[x.j].quote.split(' … ')).filter(q=>q.length>=5&&source.includes(q)))]
 return {errors,targets,edit:edit.length>0,direction:[...new Set(edit.map(x=>x.action))].join(' ')+' Edit only these original passages in context. '+JSON.stringify(targets).slice(0,600)}
}
