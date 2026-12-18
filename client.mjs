// Framework-independent client. Inject a same-origin transport when embedding.
export async function experiment(input,{signal,onUpdate=()=>{},transport=fetch,url='/api/v1/experiments'}={}){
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
 if(!done||results.length!==input.pages.length*2)throw Error('Incomplete stream. Retry the test.')
 return results
}

// The builder receives only development passages, never validation questions or model answers.
function drafts(source,passages){
 const lines=[...new Set(passages)].filter(q=>q&&source.includes(q)&&q.length<=320)
 if(!lines.length)throw Error('No short verified passage available. Try a more specific page.')
 const first=lines.slice(0,2)
 return [first.join('\n')+'\n\n'+source,source+'\n\nKey details\n'+first.reverse().map(q=>'• '+q).join('\n')]
}
export async function optimise(site,{progress=()=>{},...options}={}){
 const {checks,persona}=site.discovery,source=site.page.text
 if(checks.length<3)throw Error('At least three verified questions required.')
 const split=checks.length-Math.ceil(checks.length/3)
 const train=checks.slice(0,split)
 const candidates=drafts(source,train.map((c,i)=>({quote:c.quote,miss:site.baseline.some(r=>r.rows[i].state!=='Correct')})).sort((a,b)=>Number(b.miss)-Number(a.miss)).map(x=>x.quote))
 const rounds=[],usage=[]
 let identity
 async function read(pages,questions,label){
  progress(label)
  const input={persona,pages,checks:questions.map(({question,expected})=>({question,expected}))}
  const results=await experiment(input,{...options,onUpdate(e){if(e.type==='usage')usage.push(e)}})
  if(results.some(r=>r.error||r.rows.some(x=>x.state==='Error')))throw Error('Incomplete readings. Keep the original.')
  const signature=JSON.stringify(results.filter(r=>!r.index).map(r=>r.model).sort())
  identity??=signature
  if(identity!==signature)throw Error('Models changed during comparison.')
  const scores=pages.map((_,i)=>results.filter(r=>r.index===i).flatMap(r=>r.rows).filter(x=>x.state==='Correct').length)
  rounds.push({label,scores,results})
  return {input,results,scores}
 }
 const screening=await read(candidates,train,'1/4 · Comparing two layouts on development questions')
 let winner=Number(screening.scores[1]>screening.scores[0])
 // Reformat the original at the most troublesome passage, preserving every source word.
 const trouble=train.map((c,j)=>({quote:c.quote,misses:screening.results.filter(r=>r.index===winner&&r.rows[j].state!=='Correct').length}))
  .sort((a,b)=>b.misses-a.misses).find(c=>source.includes(c.quote))
 if(trouble){
  const at=source.indexOf(trouble.quote)
  const focused=[source.slice(0,at),trouble.quote,source.slice(at+trouble.quote.length)].map(x=>x.trim()).filter(Boolean).join('\n\n')
  if(focused!==source){
   candidates.push(focused)
   const next=await read([candidates[winner],focused],train,'2/4 · Retesting the leader against a focused paragraph break')
   if(next.scores[1]>next.scores[0])winner=2
  }
 }
 let final,wins=0,losses=0,held=0,unresolved=0
 for(let i=0;i<2;i++){
  final=await read([source,candidates[winner]],checks,(i+3)+'/4 · Checking original and finalist with unseen questions')
  let gain=false
  for(const b of final.results.filter(r=>r.index===1)){
   const a=final.results.find(r=>r.index===0&&r.model===b.model)
   b.rows.forEach(({state},j)=>{
    const old=a.rows[j].state
    if(state!=='Correct')unresolved++
    if(old==='Correct'&&state!=='Correct')losses++
    if(state==='Correct'&&!['Correct','Review'].includes(old)){if(j>=split){gain=true;held++}}
   })
  }
  if(gain)wins++
 }
 const pass=wins===2&&!losses&&!unresolved&&held>=2
 const recommendation=pass?'B passed repeated checks. Review the copy before publishing.':'Keep A. The finalist did not demonstrate a reliable gain on unseen questions.'
 return {...final,optimisation:{rounds,candidates,winner,usage,split,wins,held,losses,unresolved,recommendation}}
}
