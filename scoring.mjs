export function canonical(value,question=''){
 const text=value.trim().toLowerCase().replace(/\s+/g,' ')
 if(/\bmonthly\b|per month/i.test(question)&&/^\$[\d,]+(?:\.\d+)?(?: per month| monthly|\/mo|\/month)?$/.test(text))
   return text.replace(/(?: per month| monthly|\/mo|\/month)$/,'')
 if(/^the year [0-9]{4}$/.test(text))return text.slice(-4)
 return text
}
export function verdict(expected, value, quote, source,question) {
  if (!value || value==='unknown') return 'Unknown'
  if (!quote || !source.includes(quote) || !quote.toLowerCase().includes(value.toLowerCase())) return 'Unverified'
  const a=canonical(expected,question),b=canonical(value,question)
  if([a,b].includes('Review'))return 'Review'
  if(a===b)return 'Correct'
  if((a.includes(b)||b.includes(a))&&Math.min(a.length,b.length)>=3&&/[a-z]/i.test(a)&&/[a-z]/i.test(b))return 'Review'
  if(!/\d/.test(a+b)&&[a,b].some(x=>x.split(' ').length>=4))return 'Review'
  return 'Conflict'
}
export function compare(a,b) {
  if([a,b].includes('Error')) return 'Incomplete'
  if([a,b].includes('Review'))return 'Review'
  if(a===b) return 'Unchanged'
  if(a==='Correct') return 'Regression'
  if(b==='Correct') return 'Improved'
  return 'Review'
}
