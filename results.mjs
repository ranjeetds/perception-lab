import studies from './ballots.mjs'
import {replay} from './replay.mjs'
const $=id=>document.getElementById(id)
function add(node,type,text,cls=''){
 const e=document.createElement(type)
 e.textContent=text;e.className=cls;node.append(e);return e
}
const labels=['DeepSeek','GLM','Kimi']
let data,rows
function load(){
 data=studies[+$('study').value]
 rows=replay(data)
 const stats=$('measures')
 stats.replaceChildren()
 for(const [value,label] of [[rows.length,'Paired decisions'],[rows.filter(r=>r.before).length,'Existing positions'],[rows.filter(r=>r.gain).length,'New cited entries'],[rows.filter(r=>r.loss).length,'Lost ranks']]){
 const item=add(stats,'div','')
 add(item,'strong',value);add(item,'span',label)
 }
 $('method').textContent=data.timing?'Complete extracted page text, including existing claims. Questions came from the product category alone. One supplier changes at a time. Hold all three revisions. Of 150 existing positions, 16 disappeared and seven fell in rank. A cited entry is a new shortlist position linked to an edit for that question.':'Short excerpts with questions based on known product capabilities. No initial shortlist positions, so no protection of existing winners could be measured. Two model-approved answers lack complete evidence. No incumbent protection test was possible.'
 const time=$('timing');time.replaceChildren()
 for(const [i,m] of data.models.entries()){
  const group=rows.filter(x=>x.i===i)
  const n=k=>group.filter(x=>x[k]).length
  add(time,'p',m+' · '+n('before')+' → '+n('after')+' positions · '+n('gain')+' new cited entries · '+n('loss')+' lost ranks')
 }
 if(data.timing){
  const {elapsed,requests,sum,median}=data.timing
  add(time,'strong',requests+' inference requests · '+(elapsed/1000).toFixed(1)+'s elapsed')
  add(time,'p','Median request latency · '+labels.map((s,i)=>s+' '+(median[i]/1000).toFixed(1)+'s').join('   /   '))
  add(time,'small','Up to six concurrent calls. '+(sum/1000).toFixed(1)+'s summed request time, including format retries. No serial control run.')
 }
 const list=$('firms');list.replaceChildren()
 data.names.forEach((name,j)=>{const b=add(list,'button',name);b.onclick=()=>show(j)})
 const options=$('case');options.replaceChildren()
 data.questions.forEach((q,k)=>add(options,'option',q).value=k)
 $('case').selectedIndex=Math.max(0,(rows.find(x=>x.gain&&x.j===0&&data.ids[x.k]===7)||rows.find(x=>x.gain))?.k??0)
 $('case').onchange=()=>show(Number(list.dataset.selected))
 show(rows.find(x=>x.gain&&x.k===$('case').selectedIndex)?.j??0)
}
function show(j){
 const k=Number($('case').value)
 const list=$('firms');list.dataset.selected=j
 Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)))
 const slice=rows.filter(x=>x.j===j&&x.k===k)
 const losses=rows.filter(x=>x.j===j&&x.loss).length
 const headline=!data.timing?'Exploratory · no baseline positions to protect':losses?'Hold · '+losses+' lost ranks across all questions':slice.every(x=>x.gain)?'18 of 18 cited entries · check source scope':'Hold · no unanimous gain'
 $('verdict').textContent=headline
 const target=$('scores');target.replaceChildren()
 add(target,'span','Supplier order')
 for(const name of labels)add(target,'strong',name)
 for(const o of [...new Set(slice.map(x=>x.o))]){
 add(target,'span',[...o].map(c=>data.names[c].split('.')[0].replace("Dead Man's Snitch",'DMS')).join(' › '))
 for(let i=0;i<3;i++){
 const r=slice.find(x=>x.o===o&&x.i===i)
 const b=add(target,'button',(r.before||'–')+' → '+(r.after||'–'),r.loss?'lost':r.gain?'won':'')
 b.onclick=()=>{
 const detail=$('citation')
 const trace=v=>data.ballots.find(x=>x.o===o&&x.i===i&&x.v===v).votes[k].map(id=>data.names[+o['ABC'.indexOf(id[0])]]+' ['+id+']').join(', ')||'No selection'
 detail.textContent=labels[i]+' · Before · '+trace(j)+'   /   After · '+trace(-1)
 }
 }
 }
 $('citation').textContent='Select a result to see both shortlists. A dash means absent. DMS = Dead Man’s Snitch.'
 const evidence=$('changes');evidence.replaceChildren()
 const page=data.pages[j]
 const link=add(evidence,'a','Original page ↗');link.href=page[0].url||page[0].sources[0].url;link.target='_blank';link.rel='noopener'
 add(evidence,'p',page[0].text||page[0].length.toLocaleString()+' characters in the recorded baseline. See the export for its digest.')
 for(const [idx,entry] of page.slice(1).entries()){
 const d=add(evidence,'details','')
 add(d,'summary','Passage '+(idx+1)+' · '+entry.text)
 const source=entry.sources?.[0]||entry
 add(d,'blockquote',source.quote)
 const a=add(d,'a','Check documentation ↗');a.href=source.url;a.target='_blank';a.rel='noopener'
 d.open=entry.need===data.ids[k]
 }
}
$('export-run').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({...data,rows},null,2)],{type:'application/json'}))
 a.download='perception-lab-results.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
$('study').onchange=load
load()
