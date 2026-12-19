import {planRows} from './level.mjs'
import {propose,prompt,extract,fixPrompt} from './protocol.mjs'
export {extract} from './protocol.mjs'
import http from 'node:http'
import https from 'node:https'
import {lookup} from 'node:dns/promises'
import ip from 'ipaddr.js'
import robots from 'robots-parser'
import {load} from 'cheerio'
import {createHash} from 'node:crypto'
import {ask,models} from './engine.mjs'
export function urlFor(value){
 if(typeof value!=='string'||!value.trim()||value.length>1600)throw Error('Enter a public URL.')
 let url
 try{url=new URL(/^https?:/i.test(value.trim())?value.trim():'https://'+value.trim())}catch{throw Error('Check the URL.')}
 if(!['https:','http:'].includes(url.protocol)||url.port||url.username||url.password||!url.hostname.includes('.')||url.hostname.endsWith('.local')||/^[a-z]+:\/\//i.test(value)&&!/^https?:/i.test(value))throw Error('Use a public HTTP or HTTPS page without credentials or custom ports.')
 url.hash=''
 return url
}
export function publicIP(address){
 const a=ip.parse(address)
 return a.range()==='unicast'&&(a.kind()==='ipv4'||a.match(ip.parse('2000::'),3))
}
async function get(url,signal){
 const addresses=await lookup(url.hostname,{all:true})
 if(!addresses.length||!addresses.every(a=>publicIP(a.address)))throw Error('Only publicly routable websites are allowed.')
 const target=addresses.find(a=>a.family===4)||addresses[0]
 return new Promise((resolve,reject)=>{
 const request=(url.protocol==='https:'?https:http).get(url,{signal,agent:false,family:target.family,
 lookup:(_,opts,cb)=>cb(null,target.address,target.family),
 headers:{'user-agent':'PerceptionLab/1.0','accept':'text/html,text/plain,application/xhtml+xml','accept-encoding':'identity'}},res=>{
 const status=res.statusCode,type=res.headers['content-type']||''
 if(status!==200){res.destroy();return resolve({status,location:res.headers.location})}
 const chunks=[]
 let size=0
 res.on('error',reject)
 res.on('data',chunk=>{
 size+=chunk.length
 if(size>2500000){reject(Error('This page exceeds the 2.5 MB limit.'));res.destroy()}else chunks.push(chunk)
 })
 res.on('end',()=>resolve({status,type,body:Buffer.concat(chunks).toString('utf8')}))
 })
 request.on('error',reject)
 })
}
async function allowed(url,signal){
 let r=new URL('/robots.txt',url)
 for(let i=0;i<5;i++){
 const response=await get(r,signal)
 if(response.status===404||response.status===410)return true
 if(response.status===200)return robots(new URL('/robots.txt',url).href,response.body).isAllowed(url.href,'PerceptionLab')!==false
 if(!response.location)return false
 r=urlFor(new URL(response.location,r).href)
 }
 return false
}
export function readable(body,type){
 const $=load(body)
 const title=$('title').first().text().trim().slice(0,150)
 $('script,style,iframe,noscript,nav,footer,svg,template,form,[hidden],[aria-hidden=true]').remove()
 $('sup,sub').each((_,e)=>$(e).replaceWith((e.name==='sup'?'^':'_')+'('+$(e).text().replace(/[<>]/g,'')+')'))
 const tables=[]
 $('table').each((_,table)=>{
  const rows=[]
  $(table).find('tr').each((_,tr)=>{
   const cells=[]
   $(tr).children('td,th').each((_,el)=>{
    const cell=$(el)
    cells.push({text:cell.text().replace(/\s+/g,' ').trim(),header:el.name==='th',span:Number(cell.attr('colspan')||1)>1||Number(cell.attr('rowspan')||1)>1})
   })
   rows.push(cells)
  })
  tables.push(rows)
 })
 const root=$('main').first().text().trim().length>100?$('main').first():$('body')
 root.find('h1,h2,h3,h4,li,p,td,th,div,br,section,article').each((_,e)=>{$(e).before('\n').after('\n')})
 const text=(type.startsWith('text/plain')?body:root.text()).split(/\n/).map(s=>s.replace(/\s+/g,' ').trim()).filter(Boolean).join(' ')
 if(text.length<60)throw Error('Too little readable text. Paste the rendered page into the editor instead.')
 return {title,text:text.slice(0,6800),total:text.length,plans:planRows(tables),searchText:text.slice(0,32000)}
}
export async function capture(value,stop){
 let url=urlFor(value)
 const signal=AbortSignal.any([stop,AbortSignal.timeout(20000)])
 for(let hop=0;hop<6;hop++){
 if(!await allowed(url,signal))throw Error('Crawling is restricted or robots.txt is unavailable. Try another URL.')
 const r=await get(url,signal)
 if([301,302,303,307,308].includes(r.status)&&r.location){
 url=urlFor(new URL(r.location,url).href);continue
 }
 if(r.status!==200)throw Error('Page returned HTTP '+r.status+'. Try a public page.')
 if(!/^(text\/(html|plain)|application\/xhtml\+xml)\b/i.test(r.type))throw Error('Expected an HTML or text page.')
 const page=readable(r.body,r.type)
 if(r.type.includes('html')){
  const $=load(r.body)
  page.links=$('a[href]').slice(0,600).map((_,a)=>$(a).attr('href')).get()
 }
 return {...page,url:url.href,at:new Date(),hash:createHash('sha256').update(page.text).digest('hex')}
 }
 throw Error('Too many redirects.')
}
export async function discover(page,signal){
 for(const model of Object.values(models)){
 try{return {...extract(page,await ask(model,prompt,JSON.stringify({page:page.text}),signal)),model}}
 catch{if(signal.aborted)break}
 }
 throw Error('No usable source quotes returned. Check Nexus access or try another page.')
}
export async function suggest(page,checks,results,signal){
 const ranked=checks.map((c,i)=>({...c,id:i+1,readings:results.map(r=>({model:r.name,...r.rows[i]}))}))
 for(const c of ranked)c.flag=c.readings.some(x=>!['Correct','Error'].includes(x.state))
 ranked.sort((a,b)=>Number(b.flag)-Number(a.flag))
 let draft
 try{draft=await ask(models.Kimi,fixPrompt,JSON.stringify({page:page.text,questions:ranked}),signal)}catch{}
 const edits=[],seen=new Set()
 for(const item of draft?.edits instanceof Array?draft.edits:[]){
 const c=ranked.find(x=>x.id===Number(item?.id))
 if(edits.length>=3)break
 if(!c||seen.has(c.id)||typeof item.replacement!=='string'||!item.replacement.includes(c.expected)||item.replacement.length>320||typeof item.issue!=='string')continue
 if((item.replacement.match(/\d+(?:\.\d+)?/g)||[]).some(n=>!c.quote.includes(n)))continue
 edits.push({id:c.id,flag:c.flag,issue:item.issue.slice(0,300),replacement:item.replacement})
 seen.add(c.id)
 if(edits.length===3)break
 }
 for(const e of propose(page,checks,results))if(!seen.has(e.id)&&edits.length<3)edits.push(e)
 return {edits,gaps:Array.isArray(draft?.gaps)?draft.gaps.filter(x=>typeof x==='string'&&x.length<=220).slice(0,2):[]}
}
