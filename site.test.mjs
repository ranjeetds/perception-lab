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
assert.equal(compare('Correct','Review'),'Review')
assert(readable('<p>Maximum capacity of this fictional database in bytes is 2<sup>48</sup> bytes on disk.</p>','text/html').text.includes('2^(48)'))
assert.equal(verdict('ACID transactions, even after power loss','ACID even if interrupted by power failures','Transactions are ACID even if interrupted by power failures.','Transactions are ACID even if interrupted by power failures.'),'Review')
