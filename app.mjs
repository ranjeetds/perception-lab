import {experiment} from './client.mjs'
import {sample,regression} from './fixtures.mjs'
import {compare} from './scoring.mjs'
import {summarize} from './summary.mjs'
const $=id=>document.getElementById(id),dialog=document.querySelector('dialog')
const names=['DeepSeek','Kimi']
let wind=true,active=null,last=null,timer,dirty=false
const host=window.experimentHost
const store='perception-runs-v1'
let remember=false
const history=[]
try{
 if(!host&&localStorage.getItem(store)){
  const saved=JSON.parse(localStorage.getItem(store))
  if(Array.isArray(saved)){history.push(...saved.slice(0,12));remember=true}
 }
}catch{}
function persist(){
 if(host)return
 try{
  if(remember)localStorage.setItem(store,JSON.stringify(history))
 }catch{$('phase').textContent='Storage unavailable. Export your report before closing.'}
}
$('preferences').onclick=()=>{
 const d=modal('Workspace settings')
 if(!host){
 const label=el('label','',d)
 const toggle=el('input','',label);toggle.type='checkbox';toggle.checked=remember
 el('span','Keep the last 12 tests on this browser',label)
 toggle.onchange=()=>{if(!toggle.checked&&history.length&&!confirm('Remove saved copies from this browser?')){toggle.checked=true;return}remember=toggle.checked;if(!remember)localStorage.removeItem(store);persist()}
 el('p','Saved reports contain URLs, questions, evidence and drafts. Turning this off removes the stored copy and keeps this tab open.',d)
 const a=el('a','Read the privacy guide',d);a.href='/privacy'
 }else el('p','Runs remain in this tab unless you explicitly save a copy to the workspace.',d)
 el('h3','Model configuration',d)
 el('p','Fireworks Nexus · DeepSeek Flash and Kimi K3.1. Up to eight questions per test. Automatic testing starts disabled.',d)
}
$('print').onclick=()=>{
 if(!last||dirty||active)return
 const report=el('div','',document.body,'paper')
 el('h1',last.input.pages.length===2?'Revision review':'Page review',report)
 el('p',(last.site?.page.url||'Manual content')+' · '+last.at+' · '+last.status,report)
 el('p','Buyer perspective · '+last.input.persona,report)
 const decision=document.querySelector('.decision')
 if(decision)el('h2',decision.textContent,report)
 for(const result of last.results){
 el('h2',result.name+' · '+(result.index?'B':'A'),report)
 result.rows.forEach((row,i)=>{
 const group=el('section','',report)
 el('strong',row.question,group);el('p','Reference · '+last.input.checks[i].expected,group)
 el('p',row.state+' · '+(row.value||'No answer'),group)
 el('blockquote',row.quote||'No source passage',group);el('p',row.reason,group)
 })
 }
 try{window.print()}finally{report.remove()}
}
function el(tag,text,parent,cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;parent.append(node);return node
}
function button(text,parent,fn,cls){const b=el('button',text,parent,cls);b.onclick=fn;return b}
function modal(title){
 $('heading').textContent=title;$('details').replaceChildren();dialog.showModal();return $('details')
}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>{
 const d=modal('Scoring and limits')
 for(const line of ['Each model sees one version at a time and only the questions and buyer context. Approved answers are withheld.','Correct means a match to the reference, which may be a claim from the page itself. We require an answer with a verbatim source passage containing the answer. Monthly prices accept explicit monthly suffixes. A matching quote does not guarantee a sound interpretation.','Ambiguous means the model reported competing readings with a matching passage. Unknown means missing information. Unverified means the quote or answer could not be checked.','Review covers overlapping answers and different descriptive phrases that need interpretation. They are excluded from gains and losses. A regression is a previously correct answer that became incorrect, unclear or unsupported. Errors are incomplete comparisons. Disagreement measures differing supported values on the same version.','Each test samples each model once per version. Repeat runs to assess variability. Use Settings for storage options. Export before reloading.'])el('p',line,d)
}
function addFact(c={}){
 const row=el('div','',$('facts'),'fact')
 for(const [key,label,max] of [['question','Question',250],['expected','Reference answer',140]]){
 const input=el('input','',row);input.placeholder=label;input.setAttribute('aria-label',label);input.value=c[key]||'';input.maxLength=max
 }
 const remove=button('×',row,()=>{row.remove();changed()});remove.setAttribute('aria-label','Remove question')
}
function input(){
 return {persona:$('persona').value.trim(),pages:wind?[$('a').value,$('b').value]:[$('a').value],checks:[...document.querySelectorAll('.fact:not(.labels)')].map(r=>({question:r.children[0].value.trim(),expected:r.children[1].value.trim()}))}
}
function load(data){
 $('a').value=data.pages[0];$('b').value=data.pages[1]||'';$('persona').value=data.persona
 $('facts').replaceChildren()
 const head=el('div','',$('facts'),'fact labels');el('span','Question',head);el('span','Reference answer',head)
 data.checks.forEach(addFact)
}
function reset(){
 site=null;reportSite();$('phase').textContent=''
 $('url').value=''
 const type=$('preset').value
 load(type==='blank'?{pages:['',''],persona:'Buyer',checks:[{}]}:type==='regression'?{...sample,pages:[sample.pages[1],regression]}:sample)
 changed(false)
}
function mode(value){
 wind=value
 if(!host&&['/observatory','/wind-tunnel'].includes(location.pathname))window.history.replaceState(null,'',wind?'/wind-tunnel':'/observatory')
 $('o').setAttribute('aria-current',!wind);$('w').setAttribute('aria-current',wind)
 $('alternate').hidden=!wind
 $('title').textContent=wind?'AI Wind Tunnel':'AI Observatory'
 document.title=$('title').textContent+' · Perception Lab'
 $('sub').textContent=wind?'Compare how two models interpret a revision before you publish.':'Check a page against approved facts and inspect where models disagree.'
 $('cost').textContent=(wind?4:2)+' calls per run.'
 changed(false)
}
function changed(schedule=true){
 clearTimeout(timer)
 $('ca').textContent=$('a').value.length+' / 8,000';$('cb').textContent=$('b').value.length+' / 8,000'
 const data=input()
 $('add').disabled=data.checks.length>=8
 dirty=!!last&&JSON.stringify(data)!==JSON.stringify(last.input)
 if(!active){render();reportSite()}
 if(schedule&&$('auto').checked&&!active)timer=setTimeout(()=>run(),1800)
}
$('preset').onchange=reset;$('reset').onclick=reset
$('add').onclick=()=>{addFact();changed()}
$('editor').oninput=()=>changed()
$('auto').onchange=()=>{clearTimeout(timer);if($('auto').checked)$('status').textContent='Runs 1.8 seconds after edits'}
$('o').onclick=()=>mode(false);$('w').onclick=()=>mode(true)
function inspect(r,i){
 const x=r.rows[i],d=modal(r.name+' · '+(r.index?'Revision B':'Current A'))
 el('strong',x.question,d);el('p','Reference answer · '+last.input.checks[i].expected,d)
 el('h2',x.state+' · '+(x.value||'No answer'),d,x.state)
 el('blockquote',x.quote||'No passage supplied',d)
 el('p',x.reason,d)
 const hint={Review:'The wording differs. Check scope and meaning before treating this as a change.',Ambiguous:'Name the plan or condition directly instead of relying on surrounding context.',Conflict:'Check the approved value and correct the conflicting statement.',Unknown:'Add an explicit answer to the buyer question.',Unverified:'Review the original passage before accepting this interpretation.'}
 if(hint[x.state])el('p',hint[x.state],d)
 el('p',r.model+' · '+(r.ms/1000).toFixed(1)+'s including CLI overhead',d)
}
function render(){
 const out=$('results');out.replaceChildren()
 $('print').disabled=$('save').disabled=!last||!!active||dirty
 host?.ready(last,!$('save').disabled)
 if(!last||dirty){
 $('live').hidden=true;$('meter').hidden=true
 $('status').textContent=dirty?'Draft changed':'Ready'
 el('p',dirty?'Run again to check these edits. Earlier results are in run history.':'Run a test to see each model’s answer and its supporting passage.',out);return
 }
 const {input:data,results}=last
 const n=data.pages.length,count=n*2
 $('live').hidden=!active
 $('live').textContent='Testing '+results.length+' of '+count+' · '+names.map(name=>name+' '+results.filter(r=>r.name===name).length+'/'+n).join(' · ')
 $('meter').hidden=!active;$('meter').max=count;$('meter').value=results.length
 $('status').textContent=active?'Testing · '+results.length+' / '+count:last.status+' · '+new Date(last.at).toLocaleTimeString()
 const find=(name,index)=>results.find(r=>r.name===name&&r.index===index)
 const stats=el('div','',out,'stats')
 const stat=(label,value)=>{const box=el('div','',stats);el('small',label,box);el('strong',value,box)}
 for(let j=0;j<n;j++){
 const rows=results.filter(x=>x.index===j).flatMap(x=>x.rows)
 const correct=rows.filter(x=>x.state==='Correct').length
 stat((j?'B':'A')+' · Correct',correct+' / '+data.checks.length*2)
 const meter=el('progress','',stats.lastElementChild)
 meter.max=data.checks.length*2;meter.value=correct;meter.setAttribute('aria-label',j?'Revision correct':'Current correct')
 }
 const changes=[]
 const table=el('table','',out),head=el('tr','',table)
 for(const title of ['Question / reference','Model',...(n===2?['A · Current','B · Revision','Change']:['Current answer'])])el('th',title,head)
 data.checks.forEach((c,i)=>{
 for(const [pos,name] of names.entries()){
 const tr=el('tr','',table)
 if(!pos){const td=el('td',c.question,tr);td.rowSpan=2;el('span',c.expected,td)}
 el('td',name,tr)
 const states=[]
 for(let j=0;j<n;j++){
 const td=el('td','',tr),r=find(name,j)
 if(!r){td.textContent=active?'Testing…':'Missing';continue}
 const row=r.rows[i];states.push(row.state)
 const cell=button(row.state+' ↗',td,()=>inspect(r,i),row.state)
 el('span',row.value||row.reason,cell)
 }
 if(n===2){const change=states.length===2?compare(...states):'—';changes.push(change);el('td',change,tr,change)}
 }
 })
 const latest=results.filter(r=>r.index===n-1).flatMap(r=>r.rows)
 const disagreements=summarize(latest).filter(x=>x.disagreement)
 if(n===2)for(const label of ['Improved','Regression'])stat(label,changes.filter(x=>x===label).length)
 stat('Ambiguous',latest.filter(x=>x.state==='Ambiguous').length)
 stat('Split answers',disagreements.length)
 if(!active&&n===2){
 const counts=[0,1].map(index=>results.filter(r=>r.index===index).flatMap(r=>r.rows).filter(x=>x.state==='Correct').length)
 const conclusion=results.some(r=>r.error)||results.length<4?'Incomplete comparison. Retry before deciding.':counts[1]<counts[0]?'Hold this draft. Fewer answers matched the reference. Inspect the changed cells.':changes.includes('Regression')?'Hold this draft. A previously correct answer regressed.':counts[1]===counts[0]?'No net gain in exact matches. Review the evidence before changing the page.':'More exact matches in this sample. Check qualifiers and repeat before publishing.'
 stats.after(el('p',conclusion,out,'decision'))
 const losses=data.checks.filter((c,i)=>changes.slice(i*2,i*2+2).includes('Regression'))
 const unclear=data.checks.filter((c,i)=>names.some(name=>find(name,1)?.rows[i].state==='Ambiguous'))
 if(losses.length)el('p','Review before publishing · '+losses.map(c=>c.question).join(' · '),out,'Regression')
 if(unclear.length)el('p','Clarify the scope of '+unclear.map(c=>c.question).join(' · '),out,'Ambiguous')
 }
 if(disagreements.length)el('p','Different supported answers for '+disagreements.map(x=>x.question).join(' · '),out)
 el('p','Select any verdict to inspect the quote. Ambiguity and split answers refer to the latest version.',out)
}
function lock(busy){
 for(const node of document.querySelectorAll('#editor input,#editor textarea,#editor button,#preset,#reset,nav button'))node.disabled=busy
 $('analyze').disabled=busy;$('url').disabled=busy
 $('run').textContent=busy?'Stop test':'▶  Run test'
}
async function run(){
 clearTimeout(timer)
 if(active){active.abort();return}
 const data=input()
 if(!data.persona||!data.pages.every(x=>x.trim())||!data.checks.length||data.checks.some(c=>!c.question||!c.expected)||new Set(data.checks.map(c=>c.question.toLowerCase())).size!==data.checks.length){
 $('status').textContent='Complete the pages and add distinct questions with answers.';$('status').scrollIntoView({block:'nearest'});return}
 active=new AbortController();dirty=false;lock(true);reportSite()
 last={version:1,site,input:data,at:new Date().toISOString(),results:[],status:'Incomplete'}
 render()
 try{
 await experiment(data,{...host?.options,signal:active.signal,onUpdate(e){
   if(e.type==='start')Object.assign(last,{id:e.id,at:e.at,models:e.models})
   if(e.type==='result')last.results.push(e)
   if(e.type==='done')last.status=last.results.some(r=>r.error)?'Partial · retry available':'Complete'
   render()
 }})
 }catch(e){last.status=active.signal.aborted?'Stopped':e.message}
 finally{
 active=null;lock(false);history.unshift(last);history.splice(12);persist();changed(false)
 }
}
$('run').onclick=run
$('save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(last,null,2)],{type:'application/json'}));link.download='experiment-'+last.at.slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
$('history').onclick=()=>{
 const d=modal('Run history')
 el('p','Up to 12 recent tests. Loading a run replaces the editor contents.',d)
 history.forEach(record=>button(new Date(record.at).toLocaleString()+' · '+record.status+' · '+record.input.pages[0].slice(0,45),d,()=>{
 $('auto').checked=false;last=record;site=record.site;$('url').value=site?.page.url||'';$('phase').textContent='';load(record.input);mode(record.input.pages.length===2);dialog.close()
 },'entry'))
 if(history.length)button('Clear history',d,()=>{history.length=0;persist();last=null;site=null;dialog.close();changed(false)})
}

let site=null
function reportSite(){
 const root=$('source')
 root.replaceChildren();root.hidden=!site
 if(!site)return
 const {page,discovery,edits,gaps}=site
 const h=el('div','',root,'line')
 el('h2',page.title||'Source page',h)
 el('small',discovery.checks.length+' quoted claims',h)
 el('p',page.url+' · '+new Date(page.at).toLocaleString(),root)
 el('p',(page.total>page.text.length?'Partial sample · '+page.text.length+' of '+page.total+' characters. ':'')+'These references come from the page. Check them against your records before relying on them.',root,'notice')
 const quotes=el('details','',root)
 el('summary','Review source passages',quotes)
 discovery.checks.forEach((c,i)=>{
 el('strong',(i+1)+'. '+c.question,quotes)
 el('blockquote',c.quote,quotes)
 el('p','Extracted answer · '+c.expected,quotes)
 })
 const current=input()
 const match=current.pages[0]===page.text&&JSON.stringify(current.checks)===JSON.stringify(discovery.checks.map(({question,expected})=>({question,expected})))&&current.persona===discovery.persona
 if(!match){el('p','Inputs have changed. Original source passages are shown for reference only.',root,'Review');return}
 if(!edits)return
 const flags=discovery.checks.map((c,i)=>({c,readings:site.baseline.map(x=>({name:x.name,state:x.rows[i].state}))})).filter(x=>x.readings.some(y=>y.state!=='Correct'))
 const issues=el('div','',root,'issues')
 el('h2',flags.length?flags.length+' questions to review':'All sampled answers matched the page',issues)
 for(const {c,readings} of flags)el('p',c.question+' · '+readings.map(r=>r.name+' '+r.state).join(' / '),issues)
 for(const gap of gaps)el('p','Potential content gap · '+gap,issues)
 el('h2','Suggested buyer summary',root)
 el('p','Review each sentence. Selected edits are added above the original sample for an A/B test. Nothing is published.',root,'notice')
 const boxes=[]
 for(const e of edits){
 const line=el('label','',root,'proposal')
 const box=el('input','',line);box.type='checkbox';box.checked=true
 const copy=el('div','',line)
 el('strong',e.replacement,copy)
 el('p',(e.flag?'Review':'Optional')+' · Q'+e.id+' · '+e.issue,copy)
 boxes.push({box,e})
 }
 function apply(test){
 const selected=boxes.filter(x=>x.box.checked).map(x=>x.e.replacement)
 if(!selected.length)return
 $('auto').checked=false
 $('b').value=selected.join('\n')+'\n\n'+page.text
 mode(true)
 if(test){run();$('results').scrollIntoView({block:'center'})}
 else $('alternate').scrollIntoView({block:'center'})
 }
 const actions=el('div','',root,'actions')
 const edit=button('Edit in Wind Tunnel',actions,()=>apply(false))
 const test=button('Test selected fixes →',actions,()=>apply(true),'primary')
 function toggle(){test.disabled=edit.disabled=!!active||!boxes.some(x=>x.box.checked)}
 for(const {box} of boxes)box.onchange=toggle
 toggle()
}
$('scan').onsubmit=async event=>{
 event.preventDefault()
 if(active)return
 clearTimeout(timer);$('auto').checked=false
 const url=$('url').value.trim()
 const phase=$('phase')
 phase.textContent='Starting audit…'
 active=new AbortController();lock(true);reportSite()
 $('print').disabled=$('save').disabled=true;host?.ready(null,false)
 const record={version:1,results:[],status:'Incomplete'}
 try{
 await experiment({url},{signal:active.signal,url:'/api/v1/observe',...host?.observe,onUpdate(e){
 if(e.type==='start')Object.assign(record,{id:e.id,at:e.at,models:e.models})
 if(e.type==='stage')phase.textContent=e.message
 if(e.type==='source'){
  site={page:e.page,discovery:e.discovery,baseline:[]}
  record.site=site;last=record;dirty=false
  load(e.input);record.input={persona:e.input.persona,pages:e.input.pages,checks:e.input.checks};$('preset').value='blank';mode(false);lock(true);reportSite()
  phase.textContent='Testing the extracted questions across both models…'
 }
 if(e.type==='result'){record.results.push(e);site.baseline.push(e)}
 if(e.type==='suggestions'){site.edits=e.edits;site.gaps=e.gaps}
 if(e.type==='done')record.status=record.results.some(r=>r.error)?'Partial':'Complete'
 if(record.input)render()
 }})
 phase.textContent='Audit '+record.status.toLowerCase()+' · Inspect the findings below.'
 }catch(err){phase.textContent=active.signal.aborted?'Audit stopped.':err.message;record.status='Incomplete'}
 finally{
 active=null;lock(false)
 if(record.input){history.unshift(record);history.splice(12);persist()}
 changed(false)
 }
}
const query=new URLSearchParams(location.search)
reset();mode(host?.wind||location.pathname==='/wind-tunnel')
$('url').value=host?.url||query.get('url')||''
if(host?.draft){$('a').value=host.original||'';$('b').value=host.draft;changed(false)}
if(host?.record){
 last=host.record;site=last.site;load(last.input);mode(last.input.pages.length===2)
 $('url').value=site?.page.url||''
}

if(!host){
 const dash=el('a','Saved workspace ↗',document.querySelector('.foot'))
 dash.href='/workspace';dash.target='_blank';dash.rel='noopener'
 window.addEventListener('storage',e=>{if(e.key===store)remember=e.newValue!==null})
 const item=history.find(x=>x.id&&x.id===query.get('report'))
 if(item){last=item;site=item.site;load(item.input);mode(item.input.pages.length===2);$('url').value=site?.page.url||''}
 else if(query.has('report'))$('phase').textContent='This saved report is unavailable in the current browser.'
}
