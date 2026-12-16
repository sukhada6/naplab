export function provider(env,send=fetch){
 async function api(path,method="GET",body){
  const r=await send("https://api.hetzner.cloud/v1/"+path,{
    method,headers:{Authorization:"Bearer "+env.HCLOUD_TOKEN,"Content-Type":"application/json"},
    body:body && JSON.stringify(body),signal:AbortSignal.timeout(12000)
  })
  if(!r.ok)throw Error("Hetzner HTTP "+r.status)
  return r.status===204?{}:r.json()
 }
 const name="naplab-"+env.LAB_ID
 async function find(){
   const {servers}=await api("servers?name="+encodeURIComponent(name))
   if(servers.length>1)throw Error("Ambiguous host")
   const server=servers[0]
   if(server && (server.labels?.naplab!==env.LAB_ID || !server.volumes.includes(Number(env.VOLUME_ID))))throw Error("Unexpected host identity")
   return server
 }
 return {find,async wake(){
   const existing=await find()
   if(existing)return existing.id
   const {server}=await api("servers","POST",{name,labels:{naplab:env.LAB_ID},
     server_type:env.SERVER_TYPE,location:env.LOCATION,image:Number(env.SNAPSHOT_ID),
     volumes:[Number(env.VOLUME_ID)],automount:false,firewalls:[{firewall:Number(env.FIREWALL_ID)}]})
   return server.id
 }}
}
