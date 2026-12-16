import {DurableObject} from "cloudflare:workers"
import {initial,enqueue,claim,finish} from "./state.js"
import {plan} from "./controller.js"
import {provider} from "./hetzner.js"

export class Lab extends DurableObject {
 async read(){return (await this.ctx.storage.get("lab"))??initial()}
 async save(s){await this.ctx.storage.put("lab",s)}
 async alarm(){
  await this.ctx.blockConcurrencyWhile(async()=>{
   const s=await this.read()
   if(!s.machine&&!s.jobs.length)return
   await this.ctx.storage.setAlarm(Date.now()+30000)
   const cloud=provider(this.env)
   const action=plan(s,Date.now(),this.env)
   await this.save(s)
   if(action==="create"){
    s.machine.id=await cloud.wake()
   }else if(action==="stop"){
    if(await cloud.find())await cloud.sleep(s.machine.id)
    else s.machine=null
   }
   await this.save(s)
  })
 }
 async fetch(request){
  const body=await request.json()
  return this.ctx.blockConcurrencyWhile(async()=>{
   const s=await this.read(), now=Date.now()
   try{
    if(body.action==="status")return Response.json({machine:s.machine,rooms:s.rooms,queued:s.jobs.length,backup:s.backup,hours:s.hours})
    if(body.action==="host"){
      const m=s.machine
      if(!m?.id || m.id!==body.serverId)throw Error("Wrong host")
      let jobs=[]
      if(body.done)finish(s,body.done.id,body.done.token,body.done.ok===true,now)
      if(body.backedUp===true)s.backup=now
      if(m.phase==="draining" && body.drained===true && body.backedUp===true)m.phase="stopping"
      if(["starting","online"].includes(m.phase)){
        m.phase="online"
        jobs=claim(s,now)
      }
      await this.save(s)
      return Response.json({jobs,phase:m.phase,backupDue:now-s.backup>=3600000})
    }
    enqueue(s,body.action,body.name,body.input,now)
    await this.ctx.storage.setAlarm(now+100)
    await this.save(s)
    return Response.json({queued:true})
   }catch(e){return Response.json({error:e.message},{status:400})}
  })
 }
}
