import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import worker from './index.js'
const db=new DatabaseSync(':memory:')
db.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'))
const limit={limit:async()=>({success:true})}
const env={LIMIT:limit,EVENT_LIMIT:limit,DB:{
  prepare(sql){
    const stmt=db.prepare(sql)
    return {bind:(...args)=>({run:()=>stmt.run(...args)}),first:()=>stmt.get()}
  },
  batch:async items=>items.map(item=>item.run())
}}
const call=(body,path='/event',origin='https://www.laosji.net')=>worker.fetch(new Request('https://example.org'+path,{method:body?'POST':'GET',body,headers:{origin}}),env)
for(const action of ['view','impression','home_click','share','share_copy']){
 const offer=['home_click','impression'].includes(action)?'beta':''
 assert.equal((await call(JSON.stringify(['/','direct',action,offer]))).status,204)
}
for(const action of ['landing','open','visit','copy']){
 assert.equal((await call(JSON.stringify(['/referral/','x',action,'beta']))).status,action==='landing'?204:200)
}
assert.equal((await (await call(null,'/clicks')).json()).total,3)
assert.equal((await (await call('beta:copy','/clicks')).json()).total,4)
assert.equal((await call('["/","direct","copy","beta"]')).status,400)
assert.equal((await call('test','/event','https://example.org')).status,403)
assert.equal(db.prepare('select sum(n) n from metrics').get().n,10)
console.log('All event and legacy counter checks passed')
for(const action of ['article_impression','article_click']){
 assert.equal((await call(JSON.stringify(['/p/嘉信/','google',action,'schwab']))).status,204)
 assert.equal((await call(JSON.stringify(['/','direct',action,'schwab']))).status,400)
}
assert.equal((await (await call(null,'/clicks')).json()).total,4)
