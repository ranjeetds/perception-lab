export function canonical(value,question=''){
 let text=value.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')
 if(/\btotal\b/i.test(question)&&/^[$£€][\d,.]+(?:\s*\/year| per year) total$/.test(text))text=text.slice(0,-6)
 if(/^[$£€][\d,.]+(?:\s*\/year| per year| annually)$/.test(text))return text.replace(/(?:\s*\/year| per year| annually)$/,'/year')
 if(/\bstarting (?:monthly |annual )?price\b/i.test(question))text=text.replace(/^(?:starting at|from) (?=[$£€])/,'')
 if(/\bminimum\b/i.test(question)&&/^\d/.test(text))text=text.replace(/ or more$/,'')
 if(/\bhow long\b/i.test(question))text=text.replace(/^for as long as /,'as long as ')
 if(/\bmonthly\b|per month/i.test(question)&&/^\$[\d,]+(?:\.\d+)?(?: per month| monthly|\s*\/mo|\s*\/month)?$/.test(text))
   return text.replace(/(?: per month| monthly|\s*\/mo|\s*\/month)$/,'')
 if(/^the year [0-9]{4}$/.test(text))return text.slice(-4)
 return text
}
export function verdict(expected, value, quote, source,question) {
  if (!value || value==='unknown') return 'Unknown'
  if (!quote || !source.includes(quote) || !quote.toLowerCase().includes(value.toLowerCase())) return 'Unverified'
  if(/^\d/.test(value)){
   const at=quote.indexOf(value)
   if(at<0||/[0-9.,]/.test(quote[at-1]||'')||/^([0-9]|[.,]\d)/.test(quote.slice(at+value.length)))return 'Unverified'
  }
  const a=canonical(expected,question),b=canonical(value,question)
  if(a===b||sameSpan(a,b,question,quote))return 'Correct'
  if((a.includes(b)||b.includes(a))&&Math.min(a.length,b.length)>=3&&/[a-z]/i.test(a)&&/[a-z]/i.test(b))return 'Review'
  if(!/\d/.test(a+b)&&[a,b].some(x=>x.split(' ').length>=4))return 'Review'
  return 'Conflict'
}
export function compare(a,b) {
  if([a,b].includes('Error')) return 'Incomplete'
  if(a===b) return 'Unchanged'
  if(a==='Correct') return 'Regression'
  if(a==='Review')return 'Review'
  if(b==='Correct') return 'Improved'
  return 'Review'
}

function sameSpan(a,b,question,quote){
 if(!question)return false
 const [short,long]=a.length<b.length?[a,b]:[b,a]
 if(!quote.toLowerCase().includes(long))return false
 // A unit may be supplied by the question only when the quoted passage also contains it.
 if(/^\d[\d,]*$/.test(short)&&long.startsWith(short+' ')&&/\bhow many\b/i.test(question)){
  const unit=long.slice(short.length+1).replace(/\/mo$/,' per month')
  if(/^[a-z ]+$/.test(unit)&&!/[0-9]/.test(unit)&&!/(?:only|maximum|minimum|more|less|up to|at least)/.test(unit)&&(' '+question.toLowerCase()+' ').includes(' '+unit+' '))return true
 }
 if(short.length<3)return false
 // A quoted denominator adds context to a count, without changing its bound.
 if(/\bhow many\b/i.test(question)&&/^(?:(?:at least|at most) )?\d+$/.test(a)&&
    b.startsWith(a+' of ')&&/^of (?:the )?\d+$/.test(b.slice(a.length+1))&&
    Number(a.split(' ').at(-1))<=Number(b.split(' ').at(-1)))return true
 const acronym=long.match(/^(.+) \(([a-z]{2,8})\)$/)
 if(acronym&&short===acronym[1]&&short.split(/[ -]+/).map(w=>w[0]).join('')===acronym[2])return true
 const i=long.indexOf(short)
 if(i<0||/[\w$€£.+%-]/.test(long[i-1]||'')||/[\w%+-]/.test(long[i+short.length]||''))return false
 const extra=long.slice(0,i)+' '+long.slice(i+short.length)
 if(/[^a-z\s():,]/i.test(extra)||/\b(no|not|never|only|except|if|unless|without|or|and|from|to|until|before|after|over|under|up|at|per|minimum|maximum|monthly|annual|yearly|free|paid|may|must|can|could)\b/i.test(extra))return false
 const context=new Set(question.toLowerCase().match(/[a-z]+/g))
 return extra.trim().split(/\s+/).every(w=>['the','a','an','is','are'].includes(w)||context.has(w))
}
export function decision(results,total){
 const original=results.filter(r=>r.index===0),draft=results.filter(r=>r.index===1)
 if(original.length!==2||draft.length!==2||results.some(r=>r.error||r.rows.length!==total||r.rows.some(x=>x.state==='Error'))||[original,draft].some(pair=>new Set(pair.map(r=>r.name)).size!==2))return 'Incomplete comparison. Retry both versions.'
 let gains=0
 for(const a of original){
  const b=draft.find(r=>r.name===a.name)
  if(!b)return 'Incomplete comparison. Model mismatch.'
  for(const [i,row] of a.rows.entries()){
   const next=b.rows[i].state
   if(compare(row.state,next)==='Regression')return 'Keep A. A previously supported answer was lost.'
   if(compare(row.state,next)==='Improved')gains++
  }
 }
 if(!gains)return 'Keep A. No confirmed improvement.'
 if(draft.some(r=>r.rows.some(x=>x.state!=='Correct')))return 'Keep A for now. Some readings improved but unresolved answers remain.'
 return 'B passed this sample. Repeat before publishing to check stability.'
}
