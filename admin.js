'use strict';
const $=s=>document.querySelector(s);let session=null,apps=[],editing=null,versionApp=null,editingVersion=null,busy=false;
function status(s){$('#status').textContent=s||''}function E(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e}function B(text,fn,cls){const b=E('button',text,cls);b.type='button';b.onclick=()=>run(fn);return b}function url(value){if(!value.trim())return null;const u=httpsURL(value.trim());if(!u)throw Error('Use a valid HTTPS URL.');return u}async function run(fn){if(busy)return;busy=true;$('#reviewFilter').disabled=true;const buttons=[...document.querySelectorAll('button')].filter(b=>!b.disabled&&!['reviewPrev','reviewNext'].includes(b.id));buttons.forEach(b=>b.disabled=true);try{status('');await fn()}catch(e){status(e.message||'Request failed.')}finally{busy=false;$('#reviewFilter').disabled=false;buttons.forEach(b=>b.disabled=false)}}
async function request(path,opts={}){if(!session)throw Error('Sign in first.');if(session.expires_at<=Date.now()/1000+30){try{const data=await api('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}});session={...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+data.expires_in};}catch(e){reset();throw Error('Session expired. Sign in again.');}}return api(path,{...opts,token:session.access_token})}
function reset(){$('#pushTestForm').reset();$('#pushTestState').textContent='';session=null;apps=[];$('#appList').replaceChildren();clearAnalytics();clearReviews();$('#dashboard').hidden=true;$('#logout').hidden=true;$('#loginPanel').hidden=false;$('#editor').hidden=true;$('#versionEditor').hidden=true;$('#password').value=''}
$('#login').onsubmit=e=>{e.preventDefault();run(async()=>{const email=$('#email').value.trim();const password=$('#password').value;$('#password').value='';const data=await api('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});session={...data,expires_at:data.expires_at||Math.floor(Date.now()/1000)+data.expires_in};try{const members=await request('/rest/v1/admins?select=user_id&user_id=eq.'+encodeURIComponent(data.user.id));if(!members.length)throw Error('This account is not an authorized administrator.');}catch(e){reset();throw e}$('#loginPanel').hidden=true;$('#dashboard').hidden=false;$('#logout').hidden=false;$('#account').textContent='Signed in: '+email;await load();status('Signed in successfully.');})};
$('#logout').onclick=()=>run(async()=>{try{await request('/auth/v1/logout',{method:'POST'})}finally{reset();status('Signed out.')}});
async function load(){apps=await request('/rest/v1/apps?select=*,app_versions(*)&order=created_at.desc');render();await loadAnalytics();await loadReviews()}
function render(){const list=$('#appList');list.replaceChildren();if(!apps.length)list.append(E('p','No applications yet. Add your first application.','muted'));for(const a of apps){const card=E('article');const header=E('div',undefined,'line');if(httpsURL(a.icon_url)){const img=E('img',undefined,'appicon');img.src=httpsURL(a.icon_url);img.alt='';header.append(img)}header.append(E('h2',a.name),E('small',a.published?'Published':'Draft'));card.append(header,E('p',a.description||''));const actions=E('div',undefined,'line');actions.append(B('Edit',()=>openApp(a)),B(a.published?'Hide':'Publish',async()=>{await patch('apps',a.id,{published:!a.published});await load();status('Application updated.')}),B('+ Version',()=>openVersion(a)),B('Delete',async()=>{if(confirm('Delete this application, its versions and reviews? Uploaded images and GitHub files will remain.')){await remove('apps',a.id);$('#editor').hidden=true;$('#versionEditor').hidden=true;await load();status('Application deleted.')}},'danger'));card.append(actions);for(const v of (a.app_versions||[]).sort((x,y)=>new Date(y.created_at)-new Date(x.created_at))){const line=E('div',undefined,'version');line.append(E('strong',v.version),E('p',(v.published?'Published':'Draft')+' · '+(v.apk_size||'Size not set'),'muted'),B('Edit version',()=>openVersion(a,v)),B(v.published?'Hide':'Publish',async()=>{await patch('app_versions',v.id,{published:!v.published});await load();status('Version updated.')}),B('Delete version',async()=>{if(confirm('Delete this version record?')){await remove('app_versions',v.id);$('#versionEditor').hidden=true;await load();status('Version deleted.')}},'danger'));card.append(line)}list.append(card)}}
async function patch(table,id,body){const result=await request('/rest/v1/'+table+'?id=eq.'+encodeURIComponent(id),{method:'PATCH',body,headers:{Prefer:'return=representation'}});if(!result.length)throw Error('No record was updated. Check permissions.');return result}
async function insert(table,body){return request('/rest/v1/'+table,{method:'POST',body,headers:{Prefer:'return=representation'}})}
async function remove(table,id){const result=await request('/rest/v1/'+table+'?id=eq.'+encodeURIComponent(id),{method:'DELETE',headers:{Prefer:'return=representation'}});if(!result.length)throw Error('No record was deleted.');}
function openApp(a){editing=a?.id||null;const f=$('#appForm');f.reset();$('#editTitle').textContent=a?'Edit '+a.name:'New application';if(a){for(const k of ['name','category','description','play_store_url','video_url','icon_url'])f.elements[k].value=a[k]||'';f.elements.screenshots.value=(a.screenshots||[]).join('\n');f.elements.published.checked=a.published}$('#editor').hidden=false;$('#versionEditor').hidden=true;$('#editor').scrollIntoView({behavior:'smooth'})}
async function upload(file){const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[file.type];if(!ext||file.size>5*1024*1024)throw Error('Choose PNG, JPEG or WebP images smaller than 5 MB.');const path=crypto.randomUUID()+'.'+ext;const form=new FormData();form.append('cacheControl','3600');form.append('',file);await request('/storage/v1/object/app-media/'+path,{method:'POST',body:form,headers:{'x-upsert':'false'}});return BASE+'/storage/v1/object/public/app-media/'+path}
$('#appForm').onsubmit=e=>{e.preventDefault();run(async()=>{const f=e.target.elements;const body={name:f.name.value.trim(),category:f.category.value,description:f.description.value.trim(),play_store_url:url(f.play_store_url.value),video_url:url(f.video_url.value),icon_url:url(f.icon_url.value),screenshots:f.screenshots.value.split('\n').map(x=>x.trim()).filter(Boolean).map(url),published:f.published.checked};if(!body.name)throw Error('Enter a name.');const icon=$('#iconFile').files[0];if(icon)body.icon_url=await upload(icon);for(const file of $('#screenFiles').files)body.screenshots.push(await upload(file));if(editing)await patch('apps',editing,body);else await insert('apps',body);$('#editor').hidden=true;await load();status('Application saved.');})};
function openVersion(a,v){versionApp=a.id;editingVersion=v?.id||null;const f=$('#versionForm');f.reset();$('#versionTitle').textContent=(v?'Edit version — ':'New version — ')+a.name;if(v){for(const k of ['version','apk_url','apk_size','changelog'])f.elements[k].value=v[k]||'';f.elements.published.checked=v.published}$('#editor').hidden=true;$('#versionEditor').hidden=false;$('#versionEditor').scrollIntoView({behavior:'smooth'})}
$('#versionForm').onsubmit=e=>{e.preventDefault();run(async()=>{const f=e.target.elements;const body={app_id:versionApp,version:f.version.value.trim(),apk_url:url(f.apk_url.value),apk_size:f.apk_size.value.trim(),changelog:f.changelog.value.trim(),published:f.published.checked};if(!body.version||!body.apk_url)throw Error('Version and APK URL are required.');if(editingVersion)await patch('app_versions',editingVersion,body);else await insert('app_versions',body);$('#versionEditor').hidden=true;await load();status('Version saved.');})};
$('#refresh').onclick=()=>run(load);$('#newApp').onclick=()=>openApp();$('#cancelApp').onclick=()=>$('#editor').hidden=true;$('#cancelVersion').onclick=()=>$('#versionEditor').hidden=true;

const countIds=['uniqueCount','viewCount','todayCount','playCount','apkCount','appCount'];
function clearAnalytics(){for(const id of countIds)$('#'+id).textContent='—';$('#weeklyChart').replaceChildren();$('#appStats').replaceChildren();$('#analyticsState').textContent='Not loaded';}
const dayFormatter=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'});
function dayKey(date){const p=Object.fromEntries(dayFormatter.formatToParts(date).map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
function lastDays(now){const today=dayKey(now);const midnight=new Date(today+'T00:00:00Z');return Array.from({length:7},(_,i)=>new Date(midnight.getTime()-(6-i)*86400000).toISOString().slice(0,10));}
async function loadAnalytics(){
 clearAnalytics();$('#analyticsState').textContent='Loading statistics…';
 try{
  const now=new Date(),days=lastDays(now),weekly=new Map(days.map(d=>[d,0])),visitors=new Set(),byApp=new Map();let views=0,play=0,apk=0,offset=0;
  // A fixed upper time bound keeps pagination stable while new events arrive.
  const base='/rest/v1/analytics_events?select=id,visitor_id,event_type,app_id,created_at&order=created_at.asc,id.asc&created_at=lte.'+encodeURIComponent(now.toISOString());
  for(;;){const rows=await request(base+'&limit=500&offset='+offset);if(!Array.isArray(rows))throw Error('Invalid statistics response.');if(!rows.length)break;
   for(const r of rows){if(r.event_type==='page_view'){views++;visitors.add(r.visitor_id);const d=dayKey(new Date(r.created_at));if(weekly.has(d))weekly.set(d,weekly.get(d)+1);}else if(r.event_type==='play_click'||r.event_type==='apk_click'){const type=r.event_type==='play_click'?'play':'apk';if(type==='play')play++;else apk++;const k=r.app_id||'deleted';const c=byApp.get(k)||{play:0,apk:0};c[type]++;byApp.set(k,c);}}
   offset+=rows.length;
  }
  const counts=[visitors.size,views,weekly.get(days[6]),play,apk,apps.filter(a=>a.published).length];counts.forEach((v,i)=>$('#'+countIds[i]).textContent=v.toLocaleString('en-US'));
  const max=Math.max(1,...weekly.values());for(const [d,n] of weekly){const col=E('div',undefined,'barcol'),track=E('div',undefined,'bartrack'),fill=E('div',undefined,'barfill');fill.style.height=(100*n/max)+'%';track.append(fill);col.append(E('b',String(n)),track,E('small',d.slice(5)));col.setAttribute('aria-label',d+': '+n+' views');$('#weeklyChart').append(col)}
  const items=apps.map(a=>({name:a.name,...(byApp.get(a.id)||{play:0,apk:0})}));if(byApp.has('deleted'))items.push({name:'Deleted applications',...byApp.get('deleted')});items.sort((a,b)=>(b.play+b.apk)-(a.play+a.apk));for(const a of items){const row=E('tr');row.append(E('td',a.name),E('td',String(a.play)),E('td',String(a.apk)));$('#appStats').append(row)}if(!items.length){const row=E('tr'),cell=E('td','No applications yet.');cell.colSpan=3;row.append(cell);$('#appStats').append(row)}
  $('#analyticsState').textContent='Updated '+now.toLocaleString('en-GB',{timeZone:'Asia/Kabul'})+' · Kabul time';
 }catch(e){clearAnalytics();$('#analyticsState').textContent='Statistics unavailable: '+(e.message||'Request failed')+'. Try Refresh stats.';}
}
$('#analyticsRefresh').onclick=()=>run(loadAnalytics);

let reviewOffset=0;const reviewPage=30;
function clearReviews(){reviewOffset=0;$('#reviewList').replaceChildren();$('#reviewState').textContent='';$('#reviewFilter').value='pending';$('#reviewPrev').disabled=true;$('#reviewNext').disabled=true}
async function loadReviews(){
 const list=$('#reviewList'),state=$('#reviewState'),filter=$('#reviewFilter').value;list.replaceChildren();state.textContent='Loading reviews…';$('#reviewPrev').disabled=true;$('#reviewNext').disabled=true;
 try{const path='/rest/v1/app_reviews?select=id,app_id,reviewer_name,rating,review_text,status,created_at&order=created_at.desc,id.desc'+(filter==='all'?'':'&status=eq.'+encodeURIComponent(filter));const rows=await request(path+'&limit='+(reviewPage+1)+'&offset='+reviewOffset);if(!Array.isArray(rows))throw Error('Invalid review response.');if(!rows.length&&reviewOffset>0){reviewOffset=Math.max(0,reviewOffset-reviewPage);return loadReviews()}
  const visible=rows.slice(0,reviewPage);for(const r of visible){const item=E('article'),app=apps.find(a=>a.id===r.app_id);item.append(E('h2',app?.name||'Application'),E('strong',r.reviewer_name),E('p','★'.repeat(Number(r.rating))+'☆'.repeat(5-Number(r.rating))+' · '+r.rating+'/5','review-rating'),E('small',r.status+' · '+new Date(r.created_at).toLocaleString('en-GB',{timeZone:'Asia/Kabul'})),E('p',r.review_text||'Rating only'));const actions=E('div',undefined,'line');for(const [label,statusValue] of [['Approve','approved'],['Reject','rejected'],['Return to pending','pending']])if(r.status!==statusValue)actions.append(B(label,async()=>{await patch('app_reviews',r.id,{status:statusValue});await loadReviews();status('Review updated.')}));actions.append(B('Delete',async()=>{if(confirm('Permanently delete this review?')){await remove('app_reviews',r.id);await loadReviews();status('Review deleted.')}},'danger'));item.append(actions);list.append(item)}
  state.textContent=visible.length?'Showing '+(reviewOffset+1)+'–'+(reviewOffset+visible.length):'No reviews in this category.';$('#reviewPrev').disabled=reviewOffset===0;$('#reviewNext').disabled=rows.length<=reviewPage;
 }catch(e){state.textContent='Reviews unavailable: '+(e.message||'Request failed.');}
}
$('#reviewRefresh').onclick=()=>run(async()=>{reviewOffset=0;await loadReviews()});$('#reviewFilter').onchange=()=>{if(busy)return;run(async()=>{reviewOffset=0;await loadReviews()})};$('#reviewPrev').onclick=()=>run(async()=>{reviewOffset=Math.max(0,reviewOffset-reviewPage);await loadReviews()});$('#reviewNext').onclick=()=>run(async()=>{reviewOffset+=reviewPage;await loadReviews()});

// Test-only push notifications: reuse the existing authenticated admin session.
$('#pushTestForm').onsubmit = (event) => {
  event.preventDefault();
  if (busy || !session || $('#dashboard').hidden) return;
  const title = $('#pushTitle').value.trim();
  const message = $('#pushMessage').value.trim();
  const state = $('#pushTestState');
  if (!title || !message || title.length > 100 || message.length > 2000) {
    state.textContent = 'Enter a valid title and message.';
    return;
  }
  if (!confirm('Send this notification only to your configured test device?')) return;
  run(async () => {
    state.textContent = 'Sending test notification…';
    try {
      const result = await request('/functions/v1/send-notification', {
        method: 'POST', body: { title, message }
      });
      if (result?.ok !== true || typeof result.id !== 'string' || !result.id.trim()) {
        throw Error('The server did not confirm notification creation.');
      }
      state.textContent = 'Accepted by OneSignal. Check your test device. ID: ' + result.id;
      $('#pushTestForm').reset();
    } catch (error) {
      if (!session) return;
      state.textContent = 'Test not confirmed: ' + (error.message || 'Request failed.') + ' Check your device before retrying.';
    }
  });
};
