import {experiment} from './client.mjs'
import {compareRankings,measureShortlist} from './competition.mjs'

export function mountCompetition(parent,host){
 const el=(node,tag,text='',cls='')=>{
  const e=document.createElement(tag);e.textContent=text;e.className=cls;node.append(e);return e
 }
 const heading=el(parent,'summary')
 el(heading,'small','Competitive test')
 el(heading,'strong','Would buyers shortlist you?')
 el(heading,'span','Compare 3 businesses ↗')
 const intro=el(parent,'p','Compare two pages per supplier. We check for a material misunderstanding, draft a clarification and test only your change against two unchanged competitors. Two models can select up to two suppliers or abstain.')
 const form=el(parent,'form')
 const field=(node,title,placeholder,n=1500)=>{
  const label=el(node,'label',title),box=el(label,'input')
  box.required=true;box.maxLength=n;box.placeholder=placeholder;return box
 }
 const topic=field(form,'Buying decision','Example: private previews for client websites',180)
 const grid=el(form,'div','','ct-grid')
 const fields=['Your business','Competitor 1','Competitor 2'].map((name,index)=>{
  const card=el(grid,'div')
  el(card,'h3',name)
  return [field(card,'Product page','example.com/product'),field(card,'Related documentation','example.com/help')]
 })
 const briefs=['Primary need','Important exception','Alternative use case'].map((title,i)=>field(form,title,['An agency needs a preview URL for each proposed change.','Previews must be private while production stays public.','A team needs automated builds for several customer projects.'][i],400))
 el(form,'p','Use public pages only. The models receive selected excerpts and buyer briefs. Up to 14 calls before retries. This simulation cannot predict public app recommendations.','notice')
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
  const data=compareRankings(r.ballots,0,r.models)
  r.comparison=data
  const s=data.summary
  el(out,'h2',s.before+' → '+s.after+' shortlist appearances out of '+s.total)
  el(out,'p',s.gained+' gained · '+s.lost+' lost · '+s.firstBefore+' → '+s.firstAfter+' first choices')
  el(out,'strong',data.recommend?'Repeated gains on both models. Review the proposed wording.':'Keep the original. A repeatable gain without losses or demotions was not established.')
  for(const model of r.models){
   const rows=data.rows.filter(x=>x.model===model),m=measureShortlist(rows)
   el(out,'h3',r.ballots.find(b=>b.model===model).name+' · '+m.before+' → '+m.after+' / 6')
   for(const x of rows){
    const d=el(out,'details','','claim')
    const pos=n=>n<0?'Out':n===0?'First':'Second'
    el(d,'summary','Trial '+(x.trial+1)+' · Brief '+x.id+' · '+pos(x.before)+' → '+pos(x.after))
    el(d,'p',r.briefs[x.id-1])
    for(const [title,b] of [['Before',x.original],['After',x.revision]]){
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
  const urls=fields.map(a=>a.map(x=>x.value.trim()))
  if(new Set(urls.flat()).size!==6||new Set(briefs.map(x=>x.value.trim())).size!==3){state.textContent='Use six distinct URLs and three distinct buyer briefs.';return}
  active=new AbortController()
  report={at:new Date().toISOString(),topic:topic.value.trim(),briefs:briefs.map(x=>x.value.trim()),packets:[],ballots:[],usage:[],status:'Incomplete'}
  const r=report
  out.replaceChildren();stop.hidden=false;download.hidden=true;start.disabled=true
  for(const i of form.querySelectorAll('input'))i.disabled=true
  async function request(body){
   let data
   await experiment(body,{...host?.options,url:'/api/v1/competition',editing:true,signal:active.signal,onUpdate(event){
    if(event.type==='stage')state.textContent=event.message
    if(event.type==='usage')r.usage.push(event)
    if(['packet','ballots'].includes(event.type))data=event.data
   }})
   if(!data)throw Error('Incomplete response')
   return data
  }
  try{
   const labels=[]
   for(const [i,pairUrls] of urls.entries()){
    state.textContent='Reading supplier '+(i+1)+' of 3…'
    const packet=await request({op:'collect',topic:r.topic,urls:pairUrls})
    r.packets.push(packet)
    const label=new URL(packet.pages[0].url).hostname
    if(labels.includes(label))throw Error('Choose three different suppliers.')
    labels.push(label)
    const d=el(out,'details','','claim');d.open=i===0
    el(d,'summary',label+' · '+(packet.eligible?'Clarification found':'Reference only'))
    if(packet.eligible)el(d,'p',packet.pair.issue)
    packet.pages.forEach((page,j)=>{el(d,'small',page.url);el(d,'blockquote',packet.pair.windows[j])})
    if(i===0){
     if(!packet.eligible){r.status='No verified ambiguity';state.textContent='No supported clarification found. Try a product page and a policy describing the same capability.';return}
     el(d,'h3','Proposed addition to the first page');el(d,'p',packet.pair.bridge)
     el(d,'small','Review · '+packet.review.reason)
    }
   }
   const pairs=r.packets.map(({pair})=>({windows:pair.windows,bridge:pair.bridge}))
   for(const trial of [0,1])for(const variant of (trial?[0,-1]:[-1,0])){
    state.textContent='Trial '+(trial+1)+' / 2 · '+(variant===0?'Clarified copy':'Original copy')
    const results=await request({op:'rank',trial,variant,pairs,briefs:r.briefs})
    if(!Array.isArray(results)||results.length!==2)throw Error('Missing reader')
    r.models??=results.map(x=>x.model)
    r.ballots.push(...results)
   }
   print(r,labels);r.status='Complete';state.textContent='Complete · 12 paired decisions. No website was changed.'
  }catch(error){state.textContent=active.signal.aborted?'Stopped. Results incomplete.':'Incomplete · '+error.message}
  finally{active=null;stop.hidden=true;start.disabled=false;download.hidden=!r.packets.length;for(const i of form.querySelectorAll('input'))i.disabled=false}
 }
}
