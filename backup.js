/* BACKUP: reminders, share sheet (Google Drive, WhatsApp, email, Files), optional password protection,
   and a Wi-Fi preference where the phone lets the app see the connection type.
   A web app cannot run while it is closed, so "automatic" here means: when you open the app and a backup is due,
   it asks you once, and one tap sends the file to the place you choose. Nothing is uploaded by the app itself. */
(function(){'use strict';
const KEY='bfsuma-backup-prefs',DAY=864e5,ITER=310000,MAXFILE=4e6;
const DAYS=[[0,'Off'],[1,'Every day'],[7,'Every week'],[14,'Every 2 weeks'],[30,'Every month']];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function prefs(){let p={};try{p=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
  return{days:DAYS.some(d=>d[0]===+p.days)?+p.days:7,wifiOnly:!!p.wifiOnly,encrypt:!!p.encrypt,dest:p.dest==='pick'||p.dest==='downloads'?p.dest:'share',place:typeof p.place==='string'?p.place.slice(0,120):''}}
function setPrefs(x){try{localStorage.setItem(KEY,JSON.stringify({...prefs(),...x}))}catch(e){}}
/* ---- what kind of connection is the phone on? Only Android Chrome tells apps this. ---- */
function net(){const c=navigator.connection;if(!c)return{known:false,cell:false,label:'unknown'};
  const t=c.type;if(t==='wifi'||t==='ethernet')return{known:true,cell:false,label:'Wi-Fi'};
  if(t==='cellular')return{known:true,cell:true,label:'mobile data'};return{known:false,cell:false,label:'unknown'}}
if(navigator.connection&&navigator.connection.addEventListener)navigator.connection.addEventListener('change',()=>{if(typeof refresh==='function')try{refresh()}catch(e){}});
/* ---- password protection: AES-256-GCM, key made from the password with PBKDF2 (310,000 rounds) ---- */
const te=new TextEncoder(),td=new TextDecoder();
const b64=u=>{let s='';const a=new Uint8Array(u);for(let i=0;i<a.length;i+=0x8000)s+=String.fromCharCode.apply(null,a.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function derive(pw,salt,iter){const k=await crypto.subtle.importKey('raw',te.encode(pw),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(text,pw){const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await derive(pw,salt,ITER),te.encode(text));
  return JSON.stringify({bfsuma:'enc1',kdf:'PBKDF2-SHA256',iter:ITER,salt:b64(salt),iv:b64(iv),ct:b64(ct)})}
function isEncrypted(text){try{return JSON.parse(text).bfsuma==='enc1'}catch(e){return false}}
/* A locked file is checked before the password is asked for, so a damaged or hostile file never gets as far as the slow key step. */
function envelope(text){let o;try{o=JSON.parse(text)}catch(e){throw new Error('invalid')}
  if(!o||o.bfsuma!=='enc1'||typeof o.salt!=='string'||typeof o.iv!=='string'||typeof o.ct!=='string')throw new Error('invalid');
  const iter=+o.iter;if(!(iter>=100000&&iter<=1000000))throw new Error('invalid');
  try{unb64(o.salt);unb64(o.iv);unb64(o.ct)}catch(e){throw new Error('invalid')}
  if(unb64(o.iv).length!==12||unb64(o.salt).length<8)throw new Error('invalid');return{o,iter}}
async function unseal(text,pw){const {o,iter}=envelope(text);
  try{return td.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(o.iv)},await derive(pw,unb64(o.salt),iter),unb64(o.ct)))}
  catch(e){throw new Error('wrong-password')}}
/* ---- small dialogs (the viewer blocks prompt() and confirm(), and these look better) ---- */
function dialog(opts){return new Promise(resolve=>{
  const shield=document.createElement('div');shield.className='bk-shield';
  const card=document.createElement('div');card.className='bk-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');
  const h=document.createElement('h2');h.textContent=opts.title;card.appendChild(h);
  const p=document.createElement('p');p.textContent=opts.text;card.appendChild(p);
  const inputs=[];(opts.fields||[]).forEach(f=>{const l=document.createElement('label');l.textContent=f;const i=document.createElement('input');i.type='password';i.autocomplete='off';i.maxLength=128;l.appendChild(i);card.appendChild(l);inputs.push(i)});
  const err=document.createElement('div');err.className='bk-err';err.setAttribute('role','alert');card.appendChild(err);
  const row=document.createElement('div');row.className='row bk-actions';
  const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent=opts.no||'Cancel';
  const yes=document.createElement('button');yes.type='button';yes.className='btn';yes.textContent=opts.yes||'OK';
  row.appendChild(no);row.appendChild(yes);card.appendChild(row);shield.appendChild(card);document.body.appendChild(shield);
  const prev=document.activeElement;(inputs[0]||yes).focus();
  const done=v=>{shield.remove();document.removeEventListener('keydown',key,true);try{prev&&prev.focus&&prev.focus()}catch(e){}resolve(v)};
  const submit=()=>{const vals=inputs.map(i=>i.value);const bad=opts.check?opts.check(vals):'';if(bad){err.textContent=bad;return}done(opts.fields?vals[0]:true)};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();done(null)}else if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();submit()}};
  document.addEventListener('keydown',key,true);no.onclick=()=>done(null);yes.onclick=submit})}
const askNew=()=>dialog({title:'Choose a password',text:'This password locks your backup file. There is no way to recover it. If you forget it, the backup cannot be opened.',fields:['Password (8 or more characters)','Type it again'],yes:'Lock and back up',
  check:v=>v[0].length<8?'Use at least 8 characters.':v[0]!==v[1]?'The two passwords do not match.':''});
const askOpen=()=>dialog({title:'This backup is locked',text:'Type the password you chose when you made it.',fields:['Password'],yes:'Unlock',check:v=>v[0]?'':'Type the password.'});
const askMobile=()=>dialog({title:'You are on mobile data',text:'You asked to back up on Wi-Fi only. The file is small, usually under 1 MB. Back up now anyway?',yes:'Back up anyway',no:'Wait for Wi-Fi'});
/* ---- making and sending the file ---- */
const pad=n=>String(n).padStart(2,'0'),stamp=()=>{const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
async function makeFile(pw){const text=window.__local.peek(),p=prefs();
  return new File([p.encrypt?await seal(text,pw):text],'bf-suma-backup-'+stamp()+(p.encrypt?'-locked':'')+'.json',{type:'application/json'})}
function download(f){const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
/* ---- a place chosen with Android's own Save dialog (Google Drive, Downloads, SD card...) ----
   The chosen file is remembered in its own small database, so later backups update that same file. */
const canPick=()=>{try{return typeof window.showSaveFilePicker==='function'&&window.isSecureContext&&window.top===window.self&&typeof indexedDB!=='undefined'}catch(e){return false}};
function hdb(){return new Promise((res,rej)=>{const q=indexedDB.open('bfsuma-bk',1);q.onupgradeneeded=()=>q.result.createObjectStore('h');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)})}
async function getH(){try{const d=await hdb();return await new Promise(r=>{const g=d.transaction('h').objectStore('h').get('file');g.onsuccess=()=>{d.close();r(g.result||null)};g.onerror=()=>{d.close();r(null)}})}catch(e){return null}}
async function putH(h){try{const d=await hdb();await new Promise(r=>{const t=d.transaction('h','readwrite'),s=t.objectStore('h');h?s.put(h,'file'):s.delete('file');t.oncomplete=()=>{d.close();r()};t.onerror=t.onabort=()=>{d.close();r()}})}catch(e){}}
async function forgetPlace(){await putH(null);setPrefs({place:''})}
async function writeTo(h,f){const w=await h.createWritable();try{await w.write(f);await w.close()}catch(e){try{await w.abort()}catch(x){}throw e}}
async function saveToPlace(f){
  let h=await getH();
  if(h){try{let q=await h.queryPermission({mode:'readwrite'});if(q!=='granted')q=await h.requestPermission({mode:'readwrite'});if(q!=='granted')h=null}catch(e){h=null}}
  if(h){try{await writeTo(h,f);return{ok:true,name:h.name}}catch(e){await forgetPlace();h=null}}   /* the file was moved or deleted: choose again */
  try{h=await window.showSaveFilePicker({suggestedName:'BF-Suma-backup.json',types:[{description:'BF Suma backup',accept:{'application/json':['.json']}}]})}
  catch(e){if(e&&e.name==='AbortError')return{ok:false,cancelled:true};throw e}
  await writeTo(h,f);await putH(h);setPrefs({place:h.name||'your chosen file'});return{ok:true,name:h.name}}
/* mode "auto" follows the saved choice. "share" opens the phone's share list (Google Drive, WhatsApp, email, Files).
   "download" saves a copy to the Downloads folder. */
async function run(mode){
  if(!window.__local)return'unavailable';
  const p=prefs();
  const dest=mode==='download'?'downloads':mode==='share'?'share':(p.dest==='pick'&&!canPick()?'share':p.dest);
  if(dest!=='downloads'&&p.wifiOnly&&net().cell&&!(await askMobile()))return'waiting';
  let pw='';if(p.encrypt){pw=await askNew();if(pw===null)return'cancelled'}
  let f;try{f=await makeFile(pw)}catch(e){toast('Could not make the backup file.');return'failed'}
  if(dest==='pick'){
    try{const r=await saveToPlace(f);
      if(r.cancelled)return'cancelled';
      window.__local.markBackup();toast('Backup saved to “'+(r.name||'your chosen place')+'”.',true);return'saved'}
    catch(e){toast('Could not save there, so the share list opens instead.')}}
  if(dest!=='downloads'&&navigator.canShare&&navigator.canShare({files:[f]})){
    try{await navigator.share({files:[f],title:'BF Suma backup'});window.__local.markBackup();toast('Backup sent. Check that it arrived in the place you chose.',true);return'shared'}
    catch(e){if(e&&e.name==='AbortError')return'cancelled'}}
  download(f);window.__local.markBackup();
  toast(dest==='downloads'?'Backup saved to your Downloads folder. Move a copy somewhere safe, such as Google Drive.':'Your phone cannot open a share list here, so the backup was saved to your Downloads instead.',true);return'downloaded'}
async function restore(text){
  if(typeof text!=='string'||text.length>MAXFILE)throw new Error('invalid');
  if(isEncrypted(text)){envelope(text);const pw=await askOpen();if(pw===null)throw new Error('cancelled');text=await unseal(text,pw)}
  window.__local.import(text)}
/* ---- when is a backup due? ---- */
function due(){const L=window.__local;if(!L)return{due:false};const p=prefs();if(!p.days)return{due:false};
  const s=L.status(),now=Date.now();if(now<s.remindAfter)return{due:false};
  const need=s.lastBackupAt?now-s.lastBackupAt>=p.days*DAY:!!(s.firstDataAt&&now-s.firstDataAt>=Math.min(3,p.days)*DAY);
  return{due:need,waitWifi:need&&p.wifiOnly&&net().cell}}
/* ---- the settings block ---- */
function destNote(p){
  if(p.dest==='pick')return p.place?`Saving to <b>${esc(p.place)}</b>. The same file is updated each time. After a while the phone may ask you to allow this again.`:'You will choose the place the first time you back up: Google Drive, Downloads, an SD card or another folder. After that the same file is updated each time.';
  if(p.dest==='downloads')return 'Saved straight to your Downloads folder. Open the Files app later to copy it to Google Drive.';
  return 'A list of apps opens and you choose where to send it: Google Drive, WhatsApp, email or Files. On iPhone, choose Save to Files to use iCloud Drive.'}
function panelHtml(){const p=prefs(),n=net(),pick=canPick(),dest=p.dest==='pick'&&!pick?'share':p.dest;
  return `<div class="bkprefs"><h3>Automatic backup</h3>
  <div class="note u-margin-bottom-10px">When a backup is due, the app asks you when you open it. One tap sends the file to the place you choose.</div>
  <label>How often<select id="bk-days">${DAYS.map(d=>`<option value="${d[0]}"${d[0]===p.days?' selected':''}>${d[1]}</option>`).join('')}</select></label>
  <label>Where to save backups<select id="bk-dest"><option value="share"${dest==='share'?' selected':''}>Share list (Google Drive, WhatsApp, email)</option>${pick?`<option value="pick"${dest==='pick'?' selected':''}>A place I choose (Drive, Downloads, SD card)</option>`:''}<option value="downloads"${dest==='downloads'?' selected':''}>Downloads folder on this phone</option></select></label>
  <div class="note" id="bk-dest-note">${destNote({...p,dest})}${pick?'':' This browser cannot open a save dialog, so it uses the share list.'}</div>
  <div class="u-margin-top-12px" id="bk-place-wrap"${dest==='pick'&&p.place?'':' hidden'}><button class="btn ghost small" id="bk-place" type="button">Choose a different place</button></div>
  <label class="check"><input id="bk-wifi" type="checkbox"${p.wifiOnly?' checked':''}> Remind me only on Wi-Fi</label>
  <div class="note">${n.known?'Your phone is on '+esc(n.label)+' right now.':'This phone does not tell the app whether it is on Wi-Fi, so this setting cannot be enforced here. Choose Wi-Fi yourself when sending.'}</div>
  <label class="check"><input id="bk-enc" type="checkbox"${p.encrypt?' checked':''}> Lock backups with a password</label>
  <div class="note">Recommended. Backups hold client names, phone numbers and health notes. You type the password each time. It is never saved, and it cannot be recovered.</div></div>`}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.id)return;
  if(t.id==='bk-days')setPrefs({days:+t.value});else if(t.id==='bk-wifi')setPrefs({wifiOnly:t.checked});else if(t.id==='bk-enc')setPrefs({encrypt:t.checked});
  else if(t.id==='bk-dest'){const v=t.value;setPrefs({dest:v==='pick'||v==='downloads'?v:'share'});if(v!=='pick')forgetPlace();const q=prefs(),n=document.getElementById('bk-dest-note'),w=document.getElementById('bk-place-wrap');if(n)n.innerHTML=destNote(q);if(w)w.hidden=!(q.dest==='pick'&&q.place)}
  else return;if(typeof refresh==='function')try{refresh()}catch(x){}});
document.addEventListener('click',e=>{const t=e.target;if(t&&t.id==='bk-place'){forgetPlace().then(()=>run('auto')).then(()=>{if(typeof refresh==='function')try{refresh()}catch(x){}})}});
window.bfBackup=Object.freeze({run,restore,due,panelHtml,isEncrypted,net,prefs,canPick});
})();
