const $=id=>document.getElementById(id),key='perception-runs-v1'
function render(){
 const list=$('list')
 list.replaceChildren()
 const stored=localStorage.getItem(key)
 $('keep').textContent=stored?'Disable local saves':'Enable local saves'
 const records=JSON.parse(stored||'[]')
 for(const item of records){
 const label=item.site?.page.title||item.input.pages[0].slice(0,75)
 if(![label,item.site?.page.url,...item.input.checks.map(c=>c.question)].join(' ').toLowerCase().includes($('find').value.trim().toLowerCase()))continue
 const a=document.createElement('a')
 a.className='saved'
 a.href='/observatory?report='+encodeURIComponent(item.id)
 const name=document.createElement('strong')
 name.textContent=label
 const info=document.createElement('span')
 info.textContent=[new Date(item.at).toLocaleString(),item.input.pages.length===2?'Comparison':'Inspection',item.status].join(' · ')+' ↗'
 a.append(name,info);list.append(a)
 }
 if(!list.children.length)list.textContent=records.length?'No matching tests.':'No saved runs yet. Inspect a page or start a comparison above.'
}
$('keep').onclick=()=>{
 if(localStorage.getItem(key)){
 if(!confirm('Remove all reports saved in this browser?'))return
 localStorage.removeItem(key)
 }else localStorage.setItem(key,'[]')
 render()
}
$('find').oninput=render
window.addEventListener('pageshow',render)
window.addEventListener('storage',render)
render()
