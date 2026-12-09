// Local fixture: a legitimate profile update lands while sendMessage is in flight.
const real=globalThis.fetch;
globalThis.fetch=async (url,opts)=>{
  if(!String(url).startsWith('https://api.telegram.org/')) return real(url,opts);
  if(JSON.parse(opts.body).chat_id==='4710'){
    const db=async body=>(await (await real(process.env.KV_REST_API_URL,{method:'POST',body:JSON.stringify(body)})).json()).result;
    const key='user:4710', p=JSON.parse(await db(['GET',key]));p.balance+=83;p.notif.on=false;await db(['SET',key,JSON.stringify(p)]);
  }
  return new Response(JSON.stringify({ok:true,result:true}));
};
