(function(){
if(window.claude&&typeof window.claude.use==='function')return;
/* Your records are kept in TWO places on this device (localStorage and IndexedDB). If the browser
   clears one, the other is used to bring everything back. Data never leaves this device. */
var KEY='bfsuma-hub-v1',META='bfsuma-hub-meta',DBN='bfsuma-hub',STORE='kv',DAY=864e5,COLS=['clients','posts','inbox','settings','captions'];
var BAD={'__proto__':1,'constructor':1,'prototype':1},MAXFILE=4e6;
/* SECURITY: everything read from storage or from a backup file is copied through clean(). It drops the keys that
   can poison JavaScript objects, shortens oversized text and limits how deep and wide the data can be. */
function clean(v,d){if(d>8)return null;if(typeof v==='string')return v.length>20000?v.slice(0,20000):v;if(typeof v==='number')return isFinite(v)?v:0;if(typeof v==='boolean'||v===null)return v;
  if(Array.isArray(v))return v.slice(0,5000).map(function(x){return clean(x,d+1)});
  if(v&&typeof v==='object'){var o={},n=0;Object.keys(v).forEach(function(k){if(BAD[k]||n>=200)return;n++;o[k]=clean(v[k],d+1)});return o}return null}
function cleanData(d){var out={};COLS.forEach(function(c){var src=d&&typeof d==='object'&&d[c]&&typeof d[c]==='object'&&!Array.isArray(d[c])?d[c]:{},o={},n=0;
  Object.keys(src).forEach(function(id){if(BAD[id]||n>=20000||!src[id]||typeof src[id]!=='object'||Array.isArray(src[id]))return;n++;o[id]=clean(src[id],0)});out[c]=o});return out}
var data={},subs=[],idb=null,meta={savedAt:0,lastBackupAt:0,firstDataAt:0,remindAfter:0};
var status={persisted:null,secondCopy:false,error:'',restored:''};
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v);return true}catch(e){return false}}
function tell(n){try{window.dispatchEvent(new CustomEvent(n))}catch(e){}}
function openIdb(){return new Promise(function(res){var done=false;function fin(v){if(!done){done=true;res(v)}}setTimeout(function(){fin(null)},3000);try{var r=indexedDB.open(DBN,1);r.onupgradeneeded=function(){r.result.createObjectStore(STORE)};r.onsuccess=function(){fin(r.result)};r.onerror=r.onblocked=function(){fin(null)}}catch(e){fin(null)}})}
function idbRead(){return new Promise(function(res){if(!idb)return res(null);try{var q=idb.transaction(STORE).objectStore(STORE).get('main');q.onsuccess=function(){res(q.result||null)};q.onerror=function(){res(null)}}catch(e){res(null)}})}
function idbWrite(rec){return new Promise(function(res){if(!idb)return res(false);try{var t=idb.transaction(STORE,'readwrite');t.objectStore(STORE).put(rec,'main');t.oncomplete=function(){res(true)};t.onerror=t.onabort=function(){res(false)}}catch(e){res(false)}})}
function hasRecords(d){return !!d&&['clients','posts','inbox'].some(function(c){return d[c]&&Object.keys(d[c]).length})}
function writeAll(){var a=lsSet(KEY,JSON.stringify(data)),b=lsSet(META,JSON.stringify(meta));return idbWrite({data:data,savedAt:meta.savedAt,meta:meta}).then(function(c){status.secondCopy=!!idb&&c;return (a&&b)||c})}
function save(){meta.savedAt=Date.now();if(!meta.firstDataAt&&hasRecords(data))meta.firstDataAt=meta.savedAt;
  return writeAll().then(function(ok){status.error=ok?'':'This device could not store your data. Download a backup now.';tell(ok?'bf-saved':'bf-save-error');tell('bf-status')})}
function askPersist(){try{if(!(navigator.storage&&navigator.storage.persisted))return;navigator.storage.persisted().then(function(p){if(p){status.persisted=true;tell('bf-status');return}return navigator.storage.persist().then(function(g){status.persisted=!!g;tell('bf-status')})}).catch(function(){})}catch(e){}}
var ready=(async function(){
  var raw=lsGet(KEY),parsed=null;
  if(raw){try{parsed=JSON.parse(raw)}catch(e){lsSet(KEY+'.corrupt',raw);status.error='Your saved data looked damaged. A copy was kept.'}}
  try{var m=JSON.parse(lsGet(META)||'null');if(m)Object.assign(meta,m)}catch(e){}
  idb=await openIdb();var rec=await idbRead();status.secondCopy=!!idb;
  if(rec&&rec.data&&(!parsed||(+rec.savedAt||0)>(+meta.savedAt||0))){if(!parsed&&hasRecords(rec.data))status.restored='the second copy';parsed=rec.data;if(rec.meta)Object.assign(meta,rec.meta)}
  data=cleanData(parsed);
  if(hasRecords(data)&&(raw===null||!rec||status.restored))writeAll();
  askPersist();
})();
function snap(c){var docs=Object.keys(data[c]||{}).sort().map(function(id){var v=data[c][id];return{id:id,exists:true,data:function(){return v},metadata:{}}});return{docs:docs,size:docs.length,empty:!docs.length,metadata:{},docChanges:function(){return[]}}}
function emit(c){subs.filter(function(s){return s.c===c}).forEach(function(s){s.f(snap(c))})}
function col(c){return{onSnapshot:function(f){var s={c:c,f:f};subs.push(s);setTimeout(function(){f(snap(c))});return function(){subs.splice(subs.indexOf(s),1)}},
doc:function(id){return{set:async function(v){if(BAD[id]||!v||typeof v!=='object')throw{code:'invalid_argument',message:'bad record'};(data[c]=data[c]||{})[id]=clean(v,0);save();emit(c)},
update:async function(v){var d=(data[c]||{})[id];if(!d)throw{code:'invalid_argument',message:'missing'};Object.assign(d,clean(v,0));save();emit(c)},
delete:async function(){if(data[c])delete data[c][id];save();emit(c)}}}}}
var user={id:async function(){return'local'},profiles:async function(ids){var o={};[].concat(ids).forEach(function(i){o[i]={id:i,name:'You'}});return o},canEdit:async function(){return true}};
window.claude={use:async function(n){if(n==='db'){await ready;return{collection:col}}return n==='user'?user:null}};
window.__local={
  export:function(){meta.lastBackupAt=Date.now();writeAll();tell('bf-status');return JSON.stringify(data)},
  peek:function(){return JSON.stringify(data)},
  markBackup:function(){meta.lastBackupAt=Date.now();writeAll();tell('bf-status')},
  import:function(s){if(typeof s!=='string'||s.length>MAXFILE)throw 0;var d=JSON.parse(s);if(!d||typeof d!=='object'||Array.isArray(d)||!COLS.some(function(c){return d[c]&&typeof d[c]==='object'}))throw 0;
    lsSet(KEY+'.before-import',JSON.stringify(data));data=cleanData(d);save();COLS.forEach(emit)},
  status:function(){return{persisted:status.persisted,secondCopy:status.secondCopy,error:status.error,restored:status.restored,savedAt:meta.savedAt,lastBackupAt:meta.lastBackupAt,firstDataAt:meta.firstDataAt,remindAfter:meta.remindAfter}},
  snooze:function(days){meta.remindAfter=Date.now()+days*DAY;writeAll()},
  /* Used only by the lock screen's "Forgot my PIN": erases this app's records and settings from the device. The display choice stays. */
  wipe:async function(word){
    if(word!=='ERASE')throw 0;
    data=cleanData({});subs.length=0;
    try{if(idb){idb.close();idb=null}}catch(e){}
    await new Promise(function(res){try{var q=indexedDB.deleteDatabase(DBN);q.onsuccess=q.onerror=q.onblocked=function(){res()}}catch(e){res()}setTimeout(res,3000)});
    try{indexedDB.deleteDatabase('bfsuma-bk')}catch(e){}
    try{Object.keys(localStorage).filter(function(k){return k.indexOf('bfsuma')===0&&k!=='bfsuma-display'}).forEach(function(k){localStorage.removeItem(k)})}catch(e){}
  },
  ready:ready};
Object.freeze(window.__local);
})();
