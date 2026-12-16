import test from "node:test"
import assert from "node:assert/strict"
import {initial,enqueue,claim,finish} from "../src/state.js"
import {reserve,shouldSleep} from "../src/budget.js"
test("pending rooms count toward capacity",()=>{
 const s=initial()
 for(const n of ["a","b","c"])enqueue(s,"create",n,null,1)
 assert.throws(()=>enqueue(s,"create","d",null,2),/limit/)
 assert.equal(claim(s,2).length,3)
 assert.equal(shouldSleep(s,900000),false)
})
test("names never become options or inherited keys",()=>{
 for(const n of ["-d","constructor","../../tmp","x;ls","A"])assert.throws(()=>enqueue(initial(),"create",n,null,1))
})
