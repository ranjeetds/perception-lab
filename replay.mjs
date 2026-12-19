// Scores are recomputed from the recorded passage IDs on every load.
export function replay({models,names,pages,questions,ids,ballots}){
 const fail=()=>{throw Error('Incomplete benchmark or invalid citation')}
 if(models.length!==3||names.length!==3||pages.length!==3||questions.length!==10||new Set(ids).size!==10||ballots.length!==72)fail()
 const index=new Map()
 for(const {i,o,v,votes} of ballots){
  const key=[i,o,v].join('/')
  if(index.has(key)||votes.length!==10)fail()
  index.set(key,votes.map(a=>{
   if(!Array.isArray(a)||a.length>2||new Set(a.map(x=>x[0])).size!==a.length)fail()
   return a.map(id=>{
    if(!/^[ABC][0-3]$/.test(id))fail()
    const j=+o['ABC'.indexOf(id[0])],p=+id[1]
    if(!pages[j]?.[p]||j===v&&p!==0)fail()
    return {j,p}
   })
  }))
 }
 const rows=[]
 for(const o of ['012','021','102','120','201','210'])for(let i=0;i<3;i++)for(let j=0;j<3;j++){
  const get=v=>index.get([i,o,v].join('/'))||fail()
  for(let k=0;k<10;k++){
   const rank=v=>get(v)[k].findIndex(x=>x.j===j)+1
   const before=rank(j),after=rank(-1),p=get(-1)[k].find(x=>x.j===j)?.p
   const gain=!before&&!!after&&pages[j][p].need===ids[k]
   rows.push({o,i,j,k,before,after,p,gain,loss:!!before&&(!after||after>before)})
  }
 }
 return rows
}
