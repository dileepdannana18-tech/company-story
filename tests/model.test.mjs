import test from 'node:test'
import assert from 'node:assert/strict'
import {analyse,date} from '../model.mjs'
import data from '../data/filings.json' with {type:'json'}
const m=analyse(data),a=m.years.map(t=>t.a)
test('both date formats, invalid dates',()=>{
 assert.equal(date('29/10/2019'),date('2019-10-29'))
 assert.equal(date('2020-02-30'),null)
})
test('collapse only duplicate, retain raw records',()=>{
 assert.equal(m.rows.length,18);assert.equal(data.filings.length,19)
 assert.equal(m.rows.filter(r=>r.id==='S1081').length,1)
})
test('consistent units, losses and gap',()=>{
 assert.deepEqual(a.map(x=>x?.rev),[1840000,9640000,21470000,19830000,undefined,41290000,63800000,891000,112460000])
 assert.deepEqual(a.map(x=>x?.net),[-310000,410000,1820000,-2260000,undefined,2980000,5400000,77000,10230000])
})
test('revised takes precedence independent of input order',()=>{
 assert.equal(analyse({filings:data.filings.toReversed()}).years[5].a.id,'S1171')
 assert.equal(a[5].growth,null)
})
test('anomaly, margin and growth',()=>{
 assert.ok(a[7].suspect);assert.equal(a[8].growth,null);assert.equal(a[7].growth,null)
 assert.equal(a[8].margin,10230000/112460000)
 assert.equal(a[6].growth,63800000/41290000-1)
})
test('board and loan chronology',()=>{
 assert.deepEqual(m.directors,['Meera Joshi','Farah Khan'])
 assert.equal(m.years[4].events.length,2)
 assert.ok(m.issues.some(x=>x.title==='Loan dates conflict'))
})
test('empty and invalid inputs',()=>{
 for(const x of [null,{}, {filings:[]},{filings:[null,{},false]}])assert.throws(()=>analyse(x))
 assert.equal(analyse({filings:[{},...data.filings]}).rows.length,18)
})
test('long input',()=>assert.equal(analyse({filings:Array(10000).fill(data.filings[0])}).rows.length,1))
