'use strict';
const BASE='https://kgbmctymmdfeusntwnek.supabase.co';
const KEY='sb_publishable_TSs0ek5fx0yhkIiPKjW1NA_auLI4TOJ';
async function api(path,{method='GET',body,token,headers={}}={}){
 const h={apikey:KEY,...headers}; if(token)h.Authorization='Bearer '+token;
 if(body!==undefined && !(body instanceof FormData)){h['Content-Type']='application/json';body=JSON.stringify(body);}
 const res=await fetch(BASE+path,{method,headers:h,body,cache:'no-store'});
 const raw=await res.text(); let data;try{data=JSON.parse(raw)}catch{data=raw;}
 if(!res.ok)throw new Error(data?.message||data?.msg||data?.error_description||data?.error||'HTTP '+res.status);
 return data;
}
function httpsURL(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
