export const initial = () => ({
  machine: null, jobs: [], rooms: {}, hours: {}, lastActive: 0, backup: 0,
})
export function checkName(name) {
  if(typeof name!=="string" || !/^[a-z][a-z0-9-]{0,29}$/.test(name) || name.endsWith("-") || name in Object.prototype) throw Error("Use a lowercase workspace slug")
}
export function enqueue(s, action, name, input, now) {
  checkName(name)
  const room = s.rooms[name]
  if(action==="create" || action==="fork"){
    if(action==="fork"){
      checkName(input)
      if(s.rooms[input]?.status!=="ready") throw Error("Source must be ready")
    }
    if(room) throw Error("Name in use")
    if(Object.keys(s.rooms).length>=3) throw Error("Three workspace limit")
    s.rooms[name]={status:"pending"}
  } else if(["run","delete"].includes(action)){
    if(room?.status!=="ready" && !(action==="delete" && room?.status==="failed")) throw Error("Workspace unavailable")
    if(action==="run" && (typeof input!=="string" || !input.trim() || input.length>8000)) throw Error("Invalid task")
    if(action==="delete" && s.jobs.some(j=>j.action==="fork" && j.input===name)) throw Error("Fork pending")
    room.status=action==="run"?"busy":"deleting"
  } else throw Error("Unknown action")
  s.jobs.push({id:crypto.randomUUID(),action,name,input})
  s.lastActive=now
}
