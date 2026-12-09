// Exercise the real webhook + game API, replacing only outbound Telegram delivery.
const realFetch=globalThis.fetch;
globalThis.fetch=(url,options)=>String(url).startsWith('https://api.telegram.org/') ? Promise.resolve(new Response(JSON.stringify({ok:true,result:true}))) : realFetch(url,options);
