import assert from 'node:assert/strict'
import {verdict,compare} from './scoring.mjs'
assert.equal(verdict('Pro','Basic','Basic','Basic costs $9'),'Conflict')
assert.equal(verdict('Pro','Pro','Pro','Basic costs $9'),'Unverified')
assert.equal(verdict('Pro','Pro','Pro','Pro costs $9'),'Correct')
assert.equal(verdict('Pro','unknown','',''),'Unknown')
assert.equal(compare('Correct','Unknown'),'Regression')
assert.equal(compare('Conflict','Correct'),'Improved')
import {summarize} from './summary.mjs'
const samples=['Pro','pro','Basic'].map(value=>({question:'SSO',state:'Correct',value}))
assert.equal(summarize(samples.slice(0,2))[0].disagreement,false)
assert.equal(summarize(samples)[0].disagreement,true)
import {validate,grade} from './engine.mjs'
import {sample} from './fixtures.mjs'
assert.throws(()=>validate({...sample,checks:[sample.checks[0],sample.checks[0]]}))
assert.throws(()=>validate({...sample,pages:['']}))
assert.throws(()=>validate({...sample,pages:['x'.repeat(8001)]}))
assert.equal(compare('Correct','Error'),'Incomplete')
const price=sample.checks[0]
const item={id:1,value:'$29 per month',status:'clear',quote:'Starter is $29 per month.',reason:'Explicit'}
assert.equal(grade([item],sample.pages[0],[price])[0].state,'Correct')
assert.equal(grade([item],'Other page',[price])[0].state,'Unverified')
assert.equal(grade([{...item,status:'ambiguous'}],sample.pages[0],[price])[0].state,'Ambiguous')
assert.equal(verdict('$29','$29 per year','$29 per year','$29 per year',price.question),'Conflict')
assert.equal(verdict('$29','$39','$39','$39',price.question),'Conflict')
assert.equal(summarize([{question:price.question,state:'Correct',value:'$29'},{question:price.question,state:'Correct',value:'$29 per month'}])[0].disagreement,false)
