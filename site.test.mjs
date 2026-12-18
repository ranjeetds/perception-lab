import assert from 'node:assert/strict'
import {urlFor,publicIP,readable,extract} from './site.mjs'
import {canonical} from './scoring.mjs'
for(const s of ['http://user:pass@example.org','file:///etc/passwd','ftp://example.org','http://example.org:5000','http://localhost'])assert.throws(()=>urlFor(s))
for(const a of ['127.0.0.1','192.168.2.5','10.0.0.1','169.254.169.254','100.64.0.1','::1','::ffff:127.0.0.1','fd00::1','fe80::1','0.0.0.0'])assert.equal(publicIP(a),false)
assert.equal(publicIP('8.8.8.8'),true)
assert.equal(urlFor('example.org/a#b').href,'https://example.org/a')
const page=readable('<script>secret</script><nav>menu</nav><main>Plans cost $29 per month.\n This is the only public plan available on this website.</main>','text/html')
assert(!page.text.includes('secret')&&!page.text.includes('menu'))
const c={question:'Price?',expected:'$29',quote:'Plans cost $29 per month.'}
assert.deepEqual(extract(page,{checks:[c,c,{...c,expected:'$10'}]}).checks,[c])
assert.throws(()=>extract(page,{checks:[{...c,quote:'$29 per year'}]}))
assert.equal(canonical('the year 2050'),'2050')
import {verdict,compare} from './scoring.mjs'
const phrase='freely usable and distributable, even for commercial use'
assert.equal(verdict(phrase,'even for commercial use',phrase,phrase),'Review')
assert.equal(compare('Review','Correct'),'Review')
assert.equal(compare('Correct','Review'),'Regression')
assert(readable('<p>Maximum capacity of this fictional database in bytes is 2<sup>48</sup> bytes on disk.</p>','text/html').text.includes('2^(48)'))
assert.equal(verdict('ACID transactions, even after power loss','ACID even if interrupted by power failures','Transactions are ACID even if interrupted by power failures.','Transactions are ACID even if interrupted by power failures.'),'Review')
import {decision} from './scoring.mjs'
import {propose} from './protocol.mjs'
const text='Plans include at least 170 seats. (Conditions apply.)'
const check={question:'How many seats are included?',expected:'170',quote:'170 seats'}
const verified=extract({text},{checks:[check]}).checks
assert.equal(verified[0].expected,'at least 170')
assert.throws(()=>extract({text},{checks:[{...check,question:'What is the typical count?'}]}))
assert.equal(propose({text},verified,[])[0].replacement,'Plans include at least 170 seats.')
assert.notEqual(verdict('at least 170','170',text,text,check.question),'Correct')
const span='SQLite does not require a server'
assert.equal(verdict(span,'does not require a server',span,span,'Does SQLite require a server?'),'Correct')
assert.notEqual(verdict(span,'require a server',span,span,'Does SQLite require a server?'),'Correct')
const term='Multi-Version concurrency Control (MVCC)'
assert.equal(verdict(term,term.split(' (')[0],term,term,'Which method?'),'Correct')
const pair=(index,states)=>states.map((state,i)=>({index,name:String(i),rows:[{state}]}))
const baseline=pair(0,['Unknown','Correct'])
assert.match(decision([...baseline,...pair(1,['Correct','Correct'])],1),/^B passed/)
assert.match(decision([...baseline,...pair(1,['Correct','Review'])],1),/^Keep A/)
assert.match(decision(baseline,1),/^Incomplete/)
const count='at least 170 of the 177'
assert.equal(verdict('at least 170',count,count,count,'How many are supported?'),'Correct')
assert.notEqual(verdict('170',count,count,count,'How many are supported?'),'Correct')

{
 const {plans}=readable('<main>Detailed plan conditions and limitations for the following features.<table><tr><th>Capability</th><th>Starter</th><th>Team</th></tr><tr><th>Retries</th><td></td><td>Up to 5</td></tr><tr><td colspan="3">Extra conditions</td></tr><tr><td>Storage</td><td>1</td><td>4</td></tr></table></main>','text/html')
 assert.deepEqual(plans,[{feature:'Retries',values:[{plan:'Starter',value:'Unknown'},{plan:'Team',value:'Up to 5'}]}])
}
