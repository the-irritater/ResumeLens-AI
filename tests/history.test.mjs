import test from 'node:test'
import assert from 'node:assert/strict'
import {rememberScore,scorePayload} from '../web/history.mjs'
test('retain counts and time only',()=>{
 assert.deepEqual(rememberScore([],{matched:1,total:2,cv:'private',jd:'private',email:'contact'},123),[{matched:1,total:2,time:123}])
})
test('cap history and preserve newest first',()=>{
 let rows=[]
 for(let i=0;i<51;i++)rows=rememberScore(rows,{matched:0,total:1},i)
 assert.equal(rows.length,50)
 assert.equal(rows[0].time,50)
 assert.equal(rows.at(-1).time,1)
})
test('reject invalid counts',()=>{
 for(const pair of [[-1,2],[1,0],[2,1],[0.5,2],['cv',4],[1,NaN]])assert.throws(()=>scorePayload(...pair))
})
import {accountStorage} from '../web/storage.mjs'
test('only PKCE verifier survives navigation',()=>{
 const tab=new Map()
 const storage=accountStorage({setItem:(k,v)=>tab.set(k,v),getItem:k=>tab.get(k),removeItem:k=>tab.delete(k)})
 storage.setItem('rl-session','token')
 storage.setItem('rl-session-code-verifier','challenge')
 assert.deepEqual([...tab.values()],['challenge'])
 storage.removeItem('rl-session-code-verifier')
 storage.clear()
 assert.equal(storage.getItem('rl-session'),null)
 assert.equal(tab.size,0)
})
