import assert from 'node:assert/strict'
import studies from './ballots.mjs'
import {replay} from './replay.mjs'
for(const study of studies){
 const rows=replay(study)
 assert.equal(rows.length,540)
 assert.equal(new Set(rows.map(r=>[r.o,r.i,r.j,r.k].join('/'))).size,540)
 assert.throws(()=>replay({...study,ballots:study.ballots.slice(1)}))
 const bad=structuredClone(study)
 bad.ballots[0].votes[0]=['A1','A2']
 assert.throws(()=>replay(bad))
 const incumbents=rows.filter(x=>x.before).length
 const losses=rows.filter(x=>x.loss).length
 const gains=rows.filter(x=>x.gain).length
 console.log({incumbents,losses,gains})
 if(study.timing)assert(incumbents>0)
 else assert.deepEqual([incumbents,gains,losses],[0,162,0])
}
