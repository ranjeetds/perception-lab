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

export async function optimise(site,{progress=()=>{},...options}={}){
 const {checks,persona}=site.discovery,source=site.page.text
 if(checks.length<3)throw Error('At least three verified questions required.')
 const split=checks.length-Math.ceil(checks.length/3)
 const train=checks.slice(0,split)
 const candidates=[],reviews=[]
 const rounds=[],usage=[]
 let identity
 async function read(pages,questions,label){
  progress(label)
  const input={persona,pages,checks:questions.map(({question,expected})=>({question,expected}))}
  const results=await experiment(input,{...options,onUpdate(e){if(e.type==='stage')progress(e.message);if(e.type==='usage')usage.push(e)}})
  if(results.some(r=>r.error||r.rows.some(x=>x.state==='Error')))throw Error('Incomplete readings. Keep the original.')
  const signature=JSON.stringify(results.filter(r=>!r.index).map(r=>r.model).sort())
  identity??=signature
  if(identity!==signature)throw Error('Models changed during comparison.')
  const scores=pages.map((_,i)=>results.filter(r=>r.index===i).flatMap(r=>r.rows).filter(x=>x.state==='Correct').length)
  rounds.push({label,scores,results})
  return {input,results,scores}
 }
 const stable=rows=>rows.every(r=>r.rows.slice(0,split).every(x=>x.state==='Correct'))
 let leader=site.baseline,winner=-1,top=-Infinity,previous='',warning=''
 for(let step=1;step<=3;step++){
  progress('Draft '+step+' · Writing and verifying claims')
  const feedback=JSON.stringify(train.map((c,j)=>({question:c.question,readings:leader.map(r=>{
   const x=r.rows[j]
   return {state:x.state,value:x.value?.slice(0,110),reason:x.reason?.slice(0,100)}
  })}))).slice(0,2250)+' '+warning
  let draft
  await experiment({source,step,previous,feedback},{...options,editing:true,url:'/api/v1/rewrite',onUpdate(e){
   if(e.type==='usage')usage.push(e)
   if(e.type==='stage')progress(e.message)
   if(e.type==='draft')draft=e.draft
  }})
  if(!draft)throw Error('Missing editorial review. Keep the original.')
  reviews.push(draft)
  warning=draft.warning
  const summary=draft.lines.map(l=>l.text).join('\n')
  if(!summary||candidates.includes(summary+'\n\n'+source))continue
  const idx=candidates.push(summary+'\n\n'+source)-1
  const trial=await read([candidates[idx]],train,'Draft '+(idx+1)+' · Development checks')
  const lost=trial.results.reduce((n,r)=>n+r.rows.filter((x,j)=>x.state!=='Correct'&&site.baseline.find(a=>a.model===r.model)?.rows[j]?.state==='Correct').length,0)
  const score=trial.scores[0]-lost*(train.length*2+1)
  draft.candidate=idx
  if(score>top){winner=idx;leader=trial.results;previous=summary;top=score}
  else warning='Last attempt failed to improve the leader. '+warning.slice(0,230)
  if(stable(leader))break
 }
 if(winner<0)throw Error('No new claims passed source review. Keep the original.')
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
    if(j>=split&&state==='Correct'&&!['Correct','Review'].includes(old)){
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
 return {...final,optimisation:{rounds,reviews,candidates,winner,usage,split,wins,held,losses,unresolved,recommendation}}
}
