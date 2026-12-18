import {sample,regression} from './fixtures.mjs'
import {evaluate,models} from './engine.mjs'
import {mkdir,writeFile} from 'node:fs/promises'
const input={...sample,pages:[...sample.pages,regression]}
const results=[]
for(let i=0;i<3;i++){
 const part=await Promise.all(Object.keys(models).map(n=>evaluate(input,i,n,new AbortController().signal)))
 console.log(i,part.map(p=>p.rows.map(x=>x.state)))
 results.push(...part)
 if(part.every(p=>p.error))break
}
await mkdir('private',{recursive:true})
await writeFile('private/validation.json',JSON.stringify({input,results,at:new Date()},null,2))
