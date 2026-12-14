/* =====================================================================
   1. EASY SETTINGS. The lists below are the parts you are most likely to
   change. Edit the words inside the quotes, then save the file.
   (Pipeline stages and reminder days are changed inside the app, on the
   Settings tab, so you do not need to edit code for those.)
   ===================================================================== */

/* Wellness categories shown on every client. */
const CATS=['Immune support','Digestive health','Heart and circulation','Blood sugar balance','Joints and bones','Weight management','Energy and fatigue','Sleep and stress',"Women's wellness","Men's wellness",'Skin and beauty','General wellness'];

/* Words that suggest a category when you paste a client's message in the Inbox.
   Add your own words, in English or Swahili, in lower case. */
const KW={
 'Immune support':['immune','immunity','cold','flu','cough','infection','fever','low resistance','mafua','kikohozi','homa'],
 'Digestive health':['stomach','bloat','constipat','digest','gut','ulcer','acid','heartburn','diarrh','gastric','tumbo','kufunga choo'],
 'Heart and circulation':['blood pressure','hypertension','cholesterol','heart','circulation','shinikizo','moyo',' bp '],
 'Blood sugar balance':['sugar','diabet','glucose','sukari'],
 'Joints and bones':['joint','knee','arthritis','bone','back pain','stiff','osteo','viungo','magoti','mgongo'],
 'Weight management':['weight','belly','obese','overweight','uzito','unene'],
 'Energy and fatigue':['tired','fatigue','energy','weak','stamina','uchovu','nguvu'],
 'Sleep and stress':['sleep','insomnia','stress','anxiety','depress','usingizi','msongo'],
 "Women's wellness":['period','menopause','fertility','pcos','fibroid','hedhi','uzazi'],
 "Men's wellness":['prostate','libido','erectile'],
 'Skin and beauty':['skin','acne','pimple','hair','wrinkle','ngozi','nywele'],
 'General wellness':['detox','wellness','supplement','vitamin','products','price','bei ']
};

/* Words that make the app suggest "Refer to doctor". */
const RED=['chest pain','pregnan','breastfeed','my child','my baby','toddler','insulin','prescription','on medication','dialysis','cancer','chemo','stroke','seizure','epilep','bleeding','arv','mjamzito'];

const PLATFORMS=['WhatsApp','Facebook','Instagram','TikTok','In person','Other'];
const PSTATUS=['Open','In progress','Resolved'];

/* How many days a purchase can last (choices in the Purchases form). */
const SUPPLY_OPTIONS=[7,14,21,30,45,60,90];

/* Starting pipeline. "days" = how long after a client enters that stage the next
   follow-up is set. 0 = no follow-up needed. Change these in the app (Settings tab). */
const DEFAULT_PIPELINE=[
 {id:'s1',name:'New lead',days:1},{id:'s2',name:'Contacted',days:3},{id:'s3',name:'Interested',days:2},
 {id:'s4',name:'Customer',days:14},{id:'s5',name:'Repeat customer',days:21},{id:'s6',name:'Inactive',days:0}];
const DEFAULT_REMIND_DAYS=3;   /* remind this many days before a client runs out */

/* =====================================================================
   2. SMALL HELPERS (dates, text safety, shared state)
   ===================================================================== */
const TABS=['today','inbox','clients','posts','dash','settings'];
const isoOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const todayISO=()=>isoOf(new Date());
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+n);return isoOf(d)};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* SECURITY: a record can come from storage, a backup file or a teammate. normRec() makes sure every field has the
   type and length the screens expect, so a damaged or hostile record can never crash the app. */
const _isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const _str=(v,n)=>typeof v==='string'?v.slice(0,n):(typeof v==='number'||typeof v==='boolean')?String(v).slice(0,n):'';
const _num=(v,lo,hi)=>{v=+v;return Number.isFinite(v)?Math.min(hi,Math.max(lo,v)):0};
const _arr=v=>Array.isArray(v)?v.slice(0,500):[];
const _day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:'';
const _strs=(v,n)=>_arr(v).map(x=>_str(x,n)).filter(Boolean);
function normRec(kind,r){
  r=_isObj(r)?r:{};const id=_str(r.id,64);
  if(kind==='clients')return{...r,id,name:_str(r.name,120),phone:_str(r.phone,40),platform:_str(r.platform,40),stage:_str(r.stage,80),notes:_str(r.notes,5000),owner:_str(r.owner,64),nextFollowUp:_day(r.nextFollowUp),referDoctor:!!r.referDoctor,categories:_strs(r.categories,60),
    problems:_arr(r.problems).filter(_isObj).map(p=>({...p,id:_str(p.id,64),text:_str(p.text,1000),category:_str(p.category,60),status:_str(p.status,20),date:_day(p.date)})),
    purchases:_arr(r.purchases).filter(_isObj).map(u=>({...u,id:_str(u.id,64),product:_str(u.product,120),date:_day(u.date),days:_num(u.days,0,3650),due:_day(u.due)}))};
  if(kind==='posts')return{...r,id,platform:_str(r.platform,40),date:_day(r.date),link:_str(r.link,500),topic:_str(r.topic,200),owner:_str(r.owner,64),likes:_num(r.likes,0,1e9),comments:_num(r.comments,0,1e9),leads:_num(r.leads,0,1e9)};
  if(kind==='inbox')return{...r,id,text:_str(r.text,5000),phone:_str(r.phone,40),owner:_str(r.owner,64),created:_num(r.created,0,9e15),categories:_strs(r.categories,60),flags:_strs(r.flags,60)};
  if(kind==='captions')return{id,text:_str(r.text,2000),tag:_str(r.tag,40),fav:!!r.fav,used:_num(r.used,0,1e6),lastUsed:_day(r.lastUsed),created:_num(r.created,0,9e15),owner:_str(r.owner,64),auto:!!r.auto};
  return r}
const $=id=>document.getElementById(id);
const state={clients:[],posts:[],inbox:[],captions:[],capQ:'',capFilter:'all',settings:{stages:DEFAULT_PIPELINE.map(s=>({...s})),remindDays:DEFAULT_REMIND_DAYS},draft:null,canEdit:false,db:null,uid:null,names:{},tab:'today',filter:{q:'',cat:'',stage:'',mine:false},editing:null,loaded:{clients:false,posts:false,inbox:false}};
const uidNew=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const opts=(arr,sel,blank)=>(blank?`<option value="">${esc(blank)}</option>`:'')+arr.map(v=>`<option${v===sel?' selected':''}>${esc(v)}</option>`).join('');
const waLink=p=>{const n=String(p||'').replace(/[^\d]/g,'');return n?'https://wa.me/'+n:''};
const fmtDate=d=>{if(!d)return'';const [y,m,da]=d.split('-');return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].at(Number(m)-1)+' '+Number(da)};
const owner=id=>id&&id===state.uid?'You':(state.names[id]||'Team member');
const typing=id=>{const a=document.activeElement;return !!(a&&$(id).contains(a)&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))};
function toast(msg,ok){const n=document.createElement('div');n.className='toast'+(ok?' ok':'');n.textContent=msg;document.body.appendChild(n);setTimeout(()=>n.remove(),3500)}

/* Pipeline: stage names and the follow-up rule for each stage. */
const stageNames=()=>state.settings.stages.map(s=>s.name);
const stageDays=name=>{const s=state.settings.stages.find(x=>x.name===name);return s?Number(s.days):7};
const dateForStage=name=>{const d=stageDays(name);return d>0?addDays(todayISO(),d):''};

/* Follow-up status. A stage set to 0 days never shows as overdue. */
const daysLate=c=>Math.round((Date.parse(todayISO())-Date.parse(c.nextFollowUp))/864e5);
const live=c=>!!c.nextFollowUp&&stageDays(c.stage)!==0;
const isOverdue=c=>live(c)&&c.nextFollowUp<todayISO();
const isToday=c=>live(c)&&c.nextFollowUp===todayISO();
const isDue=c=>isOverdue(c)||isToday(c);
const openProblems=c=>(c.problems||[]).filter(p=>p.status!=='Resolved');

/* Reorders: the newest purchase of each product tells us when it runs out. */
const reorders=c=>{const m={};(c.purchases||[]).forEach(p=>{const k=String(p.product).toLowerCase();if(!m[k]||p.date>=m[k].date)m[k]=p});return Object.values(m).filter(p=>p.due)};
const reorderDue=c=>reorders(c).filter(p=>p.due<=addDays(todayISO(),state.settings.remindDays));

/* Suggest categories and safety flags from a message. Nothing is saved from this alone. */
const norm=s=>String(s).toLowerCase().replace(/[’‘`]/g,"'");
function analyse(text){
  const t=' '+norm(text)+' ';
  const cats=CATS.filter(k=>t.includes(norm(k))||(KW[k]||[]).some(w=>t.includes(w)));
  const flags=RED.filter(w=>t.includes(w));
  const m=String(text).match(/\+?\d[\d\s-]{8,16}\d/);
  return {cats,flags,phone:m?m[0].replace(/[\s-]/g,''):''};
}
function chatLink(num,cat){
  const n=String(num||'').replace(/[^\d]/g,'');
  const msg=cat?`Hi, I'd like to know more about ${cat.toLowerCase()}.`:`Hi, I'd like to know more about your products.`;
  return n?'https://wa.me/'+n+'?text='+encodeURIComponent(msg):'';
}

/* =====================================================================
   3. SCREENS. Each tab has one function that draws it.
   ===================================================================== */
function setTab(t){state.tab=t;document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t));TABS.forEach(k=>$('tab-'+k).hidden=k!==t);render();window.scrollTo(0,0);try{history.replaceState(null,'','#'+t)}catch(e){}}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)setTab(b.dataset.tab)});
function actionCount(){let n=state.clients.filter(isDue).length;state.clients.forEach(c=>n+=reorderDue(c).length);return n}
function badges(){
  const n=state.inbox.length,a=actionCount();
  $('inbox-n').hidden=!n;$('inbox-n').textContent=n;
  $('today-n').hidden=!a;$('today-n').textContent=a;
}
function applyBars(){document.querySelectorAll('i[data-w]').forEach(e=>{e.style.width=(+e.dataset.w||0)+'%'})}
function render(){
  badges();queueMicrotask(applyBars);
  if(state.tab==='today')renderToday();
  if(state.tab==='inbox'&&!typing('tab-inbox'))renderInbox();
  if(state.tab==='clients')renderClients();
  if(state.tab==='posts'&&!typing('tab-posts'))renderPosts();
  if(state.tab==='dash')renderDash();
  if(state.tab==='settings'&&!typing('tab-settings'))renderSettings();
}

/* A client card. With quick=true it also shows the one-tap buttons used on the Today screen. */
function clientCard(c,quick){
  const wa=waLink(c.phone),od=isOverdue(c),td=isToday(c),n=od?daysLate(c):0,ro=reorderDue(c);
  const names=stageNames().includes(c.stage)?stageNames():[c.stage,...stageNames()];
  const who=[c.platform||'',c.phone||'',c.owner&&c.owner!==state.uid?'owner: '+owner(c.owner):''].filter(Boolean).join(' · ');
  const open=openProblems(c);
  return `<article class="item${od?' overdue':td?' today':''}">
    <div class="head"><div class="grow"><h3>${esc(c.name)}</h3><div class="meta">${esc(who)}</div></div>
    ${od?`<div class="due late">${n} day${n>1?'s':''} late</div>`:td?'<div class="due now">Due today</div>':''}</div>
    <div class="tags">${quick?'':`<span class="stage">${esc(c.stage)}</span>`}${c.referDoctor?'<span class="chip crit">Refer to doctor</span>':''}${quick?'':ro.map(p=>`<span class="chip warn">Reorder ${esc(p.product)} by ${esc(fmtDate(p.due))}</span>`).join('')}${(c.categories||[]).map(x=>`<span class="chip">${esc(x)}</span>`).join('')}</div>
    ${open.length?`<div class="meta">Open concerns: ${esc(open.map(p=>p.text).join('; '))}</div>`:''}
    ${c.nextFollowUp&&!od&&!td?`<div class="meta">Next follow-up: ${esc(fmtDate(c.nextFollowUp))}</div>`:''}
    <div class="acts">${wa?`<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:''}<button class="btn${wa?' ghost':''}" data-open="${esc(c.id)}">Open</button></div>
    ${quick?`<div class="acts quick"><button class="btn soft small" data-act="done" data-id="${esc(c.id)}">Done</button><button class="btn ghost small" data-act="tomorrow" data-id="${esc(c.id)}">Tomorrow</button><select data-qstage="${esc(c.id)}" aria-label="Change stage">${opts(names,c.stage)}</select></div>`:''}
  </article>`;
}
function reorderCard(c,p){
  const late=p.due<todayISO(),wa=waLink(c.phone);
  return `<article class="item${late?' overdue':' today'}">
    <div class="head"><div class="grow"><h3>${esc(c.name)}</h3><div class="meta">${esc(p.product)}, bought ${esc(fmtDate(p.date))}, lasts ${+p.days} days</div></div>
    <div class="due ${late?'late':'now'}">${late?'Reorder overdue':'Reorder by '+esc(fmtDate(p.due))}</div></div>
    <div class="acts">${wa?`<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:''}<button class="btn${wa?' ghost':''}" data-open="${esc(c.id)}">Open</button></div>
    <div class="acts quick"><button class="btn soft small" data-act="reordered" data-id="${esc(c.id)}" data-pid="${esc(p.id)}">Reordered</button><button class="btn ghost small" data-act="rsnooze" data-id="${esc(c.id)}" data-pid="${esc(p.id)}">Remind in 7 days</button></div></article>`;
}
function bars(rows){const max=Math.max(1,...rows.map(r=>r[1]));return rows.map(([l,n])=>`<div class="bar"><span>${esc(l)}</span><i data-w="${Math.max(0,Math.min(100,Math.round(n/max*100)))}"></i><em>${n}</em></div>`).join('')}

/* Shows a loading or error message instead of a screen while data is not ready. Returns true if it drew one. */
function loadGate(el){
  if(state.loadError&&!state.loaded.clients){el.innerHTML=`<div class="empty"><b>Could not load your records.</b><br>${esc(state.loadError)}<br>Your saved data is safe.<br><button class="btn small u-margin-top-10px" id="retry">Try again</button></div>`;return true}
  if(!state.loaded.clients){el.innerHTML=`<div class="empty">Loading your records…${state.slow?'<br>This is taking longer than usual.<br><button class="btn small u-margin-top-10px" id="retry">Try again</button>':''}</div>`;return true}
  return false}

/* TODAY: what to do right now. */
function renderToday(){
  const el=$('tab-today'),t=todayISO(),cs=state.clients;
  if(loadGate(el))return;
  const od=cs.filter(isOverdue).sort((a,b)=>a.nextFollowUp.localeCompare(b.nextFollowUp));
  const td=cs.filter(isToday);
  const ro=[];cs.forEach(c=>reorderDue(c).forEach(p=>ro.push({c,p})));ro.sort((a,b)=>a.p.due.localeCompare(b.p.due));
  const up=cs.filter(c=>live(c)&&c.nextFollowUp>t&&c.nextFollowUp<=addDays(t,7)).sort((a,b)=>a.nextFollowUp.localeCompare(b.nextFollowUp));
  const noPost=!state.posts.some(p=>p.owner===state.uid&&p.date===t);
  const sec=(title,html,n,kind)=>n?`<div class="group"><h2 class="gh ${kind}">${title}<span>${n}</span></h2><div class="list">${html}</div></div>`:'';
  const todo=od.length+td.length+ro.length;
  el.innerHTML=`<div class="todayhead"><h2>${esc(new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}))}</h2>
    ${todo?`<div class="pills">${od.length?`<span class="pill late">${od.length} overdue</span>`:''}${td.length?`<span class="pill now">${td.length} due today</span>`:''}${ro.length?`<span class="pill">${ro.length} reorder${ro.length>1?'s':''}</span>`:''}</div>`:'<div class="meta">You are all caught up.</div>'}</div>
  ${backupDue()?(()=>{const d=window.bfBackup.due(),last=window.__local.status().lastBackupAt;return `<div class="banner"><div class="grow"><b>${d.waitWifi?'A backup is due. Waiting for Wi-Fi.':'Time to back up your clients.'}</b><div class="meta">${last?'Your last backup was '+daysAgo(last)+'.':'You have not made one yet.'} It protects your clients if this phone is lost or cleared.</div></div><button class="btn" data-bk="now">${d.waitWifi?'Back up anyway':'Back up now'}</button><button class="btn ghost" data-bk="later">Later</button></div>`})():''}
  ${state.inbox.length?`<div class="banner"><div class="grow"><b>${state.inbox.length} message${state.inbox.length>1?'s':''} waiting for you to confirm</b></div><button class="btn" data-goto="inbox">Open Inbox</button></div>`:''}
  ${sec('Overdue follow-ups',od.map(c=>clientCard(c,true)).join(''),od.length,'late')}
  ${sec('Follow up today',td.map(c=>clientCard(c,true)).join(''),td.length,'now')}
  ${sec('Reorders due',ro.map(x=>reorderCard(x.c,x.p)).join(''),ro.length,'reorder')}
  ${window.bfInstall?window.bfInstall.bannerHtml():''}
  ${!todo&&!state.inbox.length?`<div class="empty"><b>Nothing due today.</b><br>${cs.length?'New follow-ups and reorders will show up here by themselves.':'Add your first client, or share a chat link from the Inbox tab.'}</div>`:''}
  ${noPost?`<div class="banner"><div class="grow">You have not logged a post today.</div><button class="btn" data-goto="posts">Log a post</button></div>`:''}
  ${up.length?`<div class="group"><h2 class="gh">Coming up this week<span>${up.length}</span></h2><div class="list">${up.map(c=>`<button class="up" data-open="${esc(c.id)}"><b>${esc(c.name)}</b><span class="meta">${esc(fmtDate(c.nextFollowUp))}, ${esc(c.stage)}</span></button>`).join('')}</div></div>`:''}`;
}

/* DASHBOARD: totals and charts. */
function renderDash(){
  const el=$('tab-dash'),cs=state.clients,ps=state.posts;
  if(loadGate(el))return;
  const overdue=cs.filter(isOverdue).length,flagged=cs.filter(c=>c.referDoctor).length,openP=cs.reduce((n,c)=>n+openProblems(c).length,0);
  const reo=cs.reduce((n,c)=>n+reorderDue(c).length,0);
  const names=[...stageNames(),...new Set(cs.map(c=>c.stage).filter(s=>s&&!stageNames().includes(s)))];
  const byStage=names.map(s=>[s,cs.filter(c=>c.stage===s).length]);
  const byCat=CATS.map(k=>[k,cs.filter(c=>(c.categories||[]).includes(k)).length]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]);
  const tot=ps.reduce((a,p)=>({l:a.l+(+p.likes||0),c:a.c+(+p.comments||0),n:a.n+(+p.leads||0)}),{l:0,c:0,n:0});
  el.innerHTML=`<div class="stats">
    <div class="stat"><b>${cs.length}</b><span>Clients and leads</span></div>
    <div class="stat${overdue?' alert':''}"><b>${overdue}</b><span>Overdue follow-ups</span></div>
    <div class="stat${reo?' alert':''}"><b>${reo}</b><span>Reorders due</span></div>
    <div class="stat"><b>${openP}</b><span>Open client concerns</span></div>
    <div class="stat${flagged?' alert':''}"><b>${flagged}</b><span>Refer to doctor</span></div>
    <div class="stat"><b>${tot.n}</b><span>Leads from ${ps.length} posts</span></div></div>
  ${cs.length?`<div class="cols u-grid-template-columns-repeat-auto-fit-minmax">
    <div class="panel"><h2>Pipeline by stage</h2><div class="bars">${bars(byStage)}</div></div>
    <div class="panel"><h2>Wellness interests</h2>${byCat.length?`<div class="bars">${bars(byCat)}</div>`:'<div class="note">Tag clients with categories to see what customers ask about most.</div>'}</div></div>`
  :`<div class="empty"><b>No clients yet.</b><br>Share a chat link from the Inbox tab, or add your first lead in Clients. This page fills in as you log people, concerns and posts.</div>`}
  ${ps.length?`<div class="panel"><h2>Social engagement</h2><div class="bars">${bars(PLATFORMS.map(p=>[p,ps.filter(x=>x.platform===p).reduce((n,x)=>n+(+x.comments||0)+(+x.likes||0),0)]).filter(r=>r[1]>0))}</div><div class="note u-margin-top-8px">Likes plus comments by platform: ${tot.l} likes, ${tot.c} comments.</div></div>`:''}`;
}

/* INBOX: share a link, paste a message, review suggestions, confirm. */
function renderInbox(){
  const el=$('tab-inbox');
  let num='';try{num=localStorage.getItem('bfs-num')||''}catch(e){}
  const items=state.inbox.slice().sort((x,y)=>(y.created||0)-(x.created||0));
  el.innerHTML=`<div class="panel"><h2>1. Share a chat link</h2>
    <div class="cols"><label>Your WhatsApp number, with country code<input id="g-num" maxlength="30" type="tel" inputmode="tel" value="${esc(num)}" placeholder="2547…"></label>
    <label>Topic of the link<select id="g-cat">${opts(CATS,'','General question')}</select></label></div>
    <div class="row u-margin-top-12px"><div class="grow"><input id="g-link" readonly value="${esc(chatLink(num,''))}" placeholder="Enter your number to get a link" aria-label="Chat link"></div><button class="btn small" id="copy-link">Copy link</button></div>
    <div class="note u-margin-top-8px">Post this link in your bio, status or ads. When someone taps it, WhatsApp opens a chat to you with the message already typed.</div></div>
  <form class="panel" id="inbox-form" autocomplete="off"><h2>2. Paste what the client wrote</h2>
    <div class="cols"><label class="u-grid-column-1-1">Message<textarea id="i-text" maxlength="5000" rows="3" required placeholder="Paste the client’s WhatsApp message here"></textarea></label>
    <label>Client’s number (optional)<input id="i-phone" maxlength="40" type="tel" inputmode="tel" placeholder="2547…"></label></div>
    <div class="row u-margin-top-12px"><button class="btn" type="submit" data-help="suggest">Suggest categories</button><span class="note">Nothing is added to Clients until you confirm it below.</span></div></form>
  <div class="panel"><h2>3. Confirm (${items.length})</h2><div class="list">${items.length?items.map(i=>`<article class="item">
    <div class="head"><div class="meta grow">Pasted by ${esc(owner(i.owner))}${i.created?' · '+esc(fmtDate(isoOf(new Date(i.created)))):''}${i.phone?' · '+esc(i.phone):''}</div>
    <div class="row"><button class="btn small" data-review="${esc(i.id)}">Review and add</button><button class="btn ghost small" data-discard="${esc(i.id)}">Discard</button></div></div>
    <blockquote class="quote">${esc(i.text)}</blockquote>
    <div class="chips">${(i.categories||[]).length?(i.categories).map(x=>`<span class="chip">${esc(x)}</span>`).join(''):'<span class="chip stage">No category detected, choose one when you review</span>'}${(i.flags||[]).length?`<span class="chip crit">Possible doctor referral: ${esc(i.flags.join(', '))}</span>`:''}</div></article>`).join(''):'<div class="empty">Nothing waiting. Pasted messages appear here with suggested categories until you confirm them.</div>'}</div></div>`;
}

/* CLIENTS: search, filter and list. */
function renderClients(){
  const el=$('tab-clients'),f=state.filter;
  if(loadGate(el))return;
  let list=state.clients.slice().sort((a,b)=>(Number(isOverdue(b))-Number(isOverdue(a)))||(Number(isToday(b))-Number(isToday(a)))||((b.updated||0)-(a.updated||0)));
  if(f.q){const q=f.q.toLowerCase();list=list.filter(c=>(c.name+' '+(c.phone||'')+' '+(c.notes||'')+' '+(c.problems||[]).map(p=>p.text).join(' ')).toLowerCase().includes(q))}
  if(f.cat)list=list.filter(c=>(c.categories||[]).includes(f.cat));
  if(f.stage)list=list.filter(c=>c.stage===f.stage);
  if(f.mine)list=list.filter(c=>c.owner===state.uid);
  const keep=document.activeElement&&document.activeElement.id==='f-q';
  el.innerHTML=`<div class="row"><div class="grow"><input id="f-q" maxlength="100" type="search" placeholder="Search clients" value="${esc(f.q)}" aria-label="Search clients"></div>
    <select class="u-width-auto" id="f-cat" aria-label="Filter by category">${opts(CATS,f.cat,'All categories')}</select>
    <select class="u-width-auto" id="f-stage" aria-label="Filter by stage">${opts(stageNames(),f.stage,'All stages')}</select>
    <label class="u-display-flex-align-items-center-gap-6px-flex"><input class="u-width-auto" id="f-mine" type="checkbox"${f.mine?' checked':''}>Mine only</label>
    <button class="btn" id="add-client">Add client</button></div>
  <div class="list">${list.length?list.map(c=>clientCard(c)).join(''):`<div class="empty">${state.clients.length?'No clients match these filters.':'No clients yet. Add the first person you have spoken to, or confirm a message from the Inbox.'}</div>`}</div>`;
  if(keep){const i=$('f-q');i.focus();i.setSelectionRange(i.value.length,i.value.length)}
}


/* CAPTIONS: a library of captions to reuse. WhatsApp has no way for an app to post a Status for you, so "Post to Status"
   copies the caption and opens WhatsApp; you paste it into a new Status. */
const capKey=t=>String(t||'').toLowerCase().replace(/\s+/g,' ').trim();
function captionsHtml(){
  const q=capKey(state.capQ),f=state.capFilter;
  let l=state.captions.filter(c=>c.text).slice().sort((a,b)=>(+b.fav-+a.fav)||((b.lastUsed||'').localeCompare(a.lastUsed||''))||(b.created-a.created));
  if(f==='fav')l=l.filter(c=>c.fav);else if(f==='used')l=l.filter(c=>c.used>0);else if(f==='new')l=l.filter(c=>!c.used);
  if(q)l=l.filter(c=>capKey(c.text).includes(q)||capKey(c.tag).includes(q));
  const tabs=[['all','All'],['fav','Starred'],['used','Used'],['new','Not used yet']].map(([k,n])=>`<button type="button" class="btn ${f===k?'':'ghost'} small" data-capf="${k}" aria-pressed="${f===k}">${n}</button>`).join('');
  return `<section class="panel" id="cap-panel"><h2>Caption library</h2>
    <div class="note">Captions you log or write here are saved automatically. Tap Post to Status to copy one and open WhatsApp, then paste it into a new Status.</div>
    <label class="u-margin-top-12px">New caption<textarea id="cap-new" maxlength="2000" rows="3" placeholder="Write or paste a caption"></textarea></label>
    <div class="row u-margin-top-12px"><input id="cap-tag" maxlength="40" class="u-flex-2-min-width-130px" placeholder="Label (optional), e.g. Immune" aria-label="Label"><button class="btn" type="button" id="cap-save">Save caption</button></div>
    <div class="row u-margin-top-14px">${tabs}</div>
    <label class="u-margin-top-12px">Search<input id="cap-q" maxlength="80" type="search" value="${esc(state.capQ)}" placeholder="Search captions"></label>
    <div class="list u-margin-top-12px">${l.length?l.map(c=>`<article class="item"><div class="head"><div class="grow"><div class="meta">${c.tag?esc(c.tag)+' · ':''}${c.used?`Used ${c.used} time${c.used>1?'s':''}${c.lastUsed?', last '+esc(fmtDate(c.lastUsed)):''}`:'Not used yet'}</div></div>
      <button class="btn ghost small" data-capfav="${esc(c.id)}" aria-pressed="${c.fav}" aria-label="${c.fav?'Remove star':'Star this caption'}">${c.fav?'★':'☆'}</button></div>
      <p class="cap-text">${esc(c.text)}</p>
      <div class="row"><button class="btn small" data-capstatus="${esc(c.id)}">Post to Status</button><button class="btn ghost small" data-capcopy="${esc(c.id)}">Copy</button><button class="btn ghost small" data-capshare="${esc(c.id)}">Share</button><button class="btn danger small" data-capdel="${esc(c.id)}">Delete</button></div></article>`).join(''):`<div class="empty">${state.captions.length?'No captions match.':'No captions yet. Save one above, or add a caption when you log a post.'}</div>`}</div></section>`}
/* Saves a caption once. The same text is never stored twice; reusing it only counts a use. */
async function saveCaption(text,{used=false,tag='',auto=false}={}){
  text=String(text||'').trim().slice(0,2000);if(text.length<3||!state.db)return null;
  const k=capKey(text),ex=state.captions.find(c=>capKey(c.text)===k),now=todayISO();
  try{
    if(ex){const up={updated:Date.now()};if(used){up.used=ex.used+1;up.lastUsed=now}if(tag&&!ex.tag)up.tag=tag.slice(0,40);await state.db.collection('captions').doc(ex.id).update(up);return ex.id}
    if(state.captions.length>=2000){toast('Caption library is full. Delete some old ones first.');return null}
    const c={id:uidNew(),text,tag:tag.slice(0,40),fav:false,used:used?1:0,lastUsed:used?now:'',created:Date.now(),owner:state.uid,auto};
    await state.db.collection('captions').doc(c.id).set(c);return c.id}
  catch(e){toast('Could not save: '+(e.message||e.code));return null}}
async function copyText(t){try{await navigator.clipboard.writeText(t);return true}catch(e){}
  try{const x=document.createElement('textarea');x.value=t;x.setAttribute('readonly','');x.style.position='fixed';x.style.opacity='0';document.body.appendChild(x);x.select();const ok=document.execCommand('copy');x.remove();return ok}catch(e){return false}}
async function useCaption(id,how){
  const c=state.captions.find(x=>x.id===id);if(!c)return;
  if(how==='status'){const w=window.open('https://wa.me/','_blank','noopener,noreferrer');const ok=await copyText(c.text);toast(ok?'Copied. In WhatsApp open Status, tap the pencil, and paste.':'Could not copy. Press and hold the text to copy it.',ok);if(!w)toast('Open WhatsApp yourself, then paste.',true)}
  else if(how==='copy'){const ok=await copyText(c.text);toast(ok?'Caption copied':'Could not copy. Press and hold the text to copy it.',ok)}
  else if(how==='share'){if(navigator.share){try{await navigator.share({text:c.text})}catch(e){if(e&&e.name==='AbortError')return}}else{const ok=await copyText(c.text);toast(ok?'Sharing is not available here. Caption copied.':'Could not copy.',ok)}}
  try{await state.db.collection('captions').doc(id).update({used:c.used+1,lastUsed:todayISO(),updated:Date.now()})}catch(e){}}

/* POSTS: log social posts and their results. */
function renderPosts(){
  const el=$('tab-posts');
  const list=state.posts.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  el.innerHTML=`${captionsHtml()}<form class="panel" id="post-form" autocomplete="off"><h2>Log a post</h2>
    <div class="cols"><label>Platform<select id="p-platform">${opts(PLATFORMS.slice(0,4),'Facebook')}</select></label>
    <label>Date<input id="p-date" type="date" value="${todayISO()}" required></label>
    <label>Link<input id="p-link" maxlength="500" type="url" placeholder="https://"></label>
    <label>Topic<input id="p-topic" maxlength="200" placeholder="e.g. Immune support Reel" required></label></div>
    <label class="u-margin-top-12px">Caption you used (saved to your library)<textarea id="p-cap" maxlength="2000" rows="3" placeholder="Paste the caption here. It is kept so you can use it again."></textarea></label>
    <div class="row u-margin-top-12px"><button class="btn" type="submit" data-help="savepost">Save post</button><span class="note">Update the numbers after 2 to 3 days.</span></div></form>
  <div class="list">${list.length?list.map(p=>`<article class="item"><div class="head"><div class="grow"><h3>${esc(p.topic)}</h3><div class="meta">${esc(p.platform)} · ${esc(fmtDate(p.date))} · by ${esc(owner(p.owner))}${/^https:\/\//.test(p.link||'')?` · <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">Open post</a>`:''}</div></div>
    <button class="btn danger small" data-delpost="${esc(p.id)}">Delete</button></div>
    <div class="row">${['likes','comments','leads'].map(k=>`<label class="u-width-92px">${k[0].toUpperCase()+k.slice(1)}<input type="number" min="0" inputmode="numeric" data-post="${esc(p.id)}" data-k="${k}" value="${+p[k]||0}"></label>`).join('')}</div></article>`).join(''):'<div class="empty">No posts tracked yet. Log each post you share, then record likes, comments and the leads it brought.</div>'}</div>`;
}

/* SETTINGS: pipeline stages and reminder timing. */
function renderSettings(){
  const el=$('tab-settings'),s=state.draft||state.settings,ro=!state.canEdit;
  el.innerHTML=`<div class="panel"><h2>Pipeline stages</h2>
    <div class="note">List the stages in the order a client moves through them. “Follow up after” sets the next follow-up date automatically when a client enters that stage. Use 0 for a stage that needs no follow-up. Clients already in a stage you remove keep its name.</div>
    <div class="u-display-grid-gap-8px-margin-top-12px">${s.stages.map((st,i)=>`<div class="row"><input class="u-flex-2-min-width-130px" data-stname="${i}" maxlength="80" value="${esc(st.name)}" aria-label="Stage name"${ro?' disabled':''}>
      <label class="u-display-flex-flex-direction-row-align-items-">after<input class="u-width-72px" data-stdays="${i}" type="number" min="0" max="365" inputmode="numeric" value="${+st.days}"${ro?' disabled':''}>days</label>
      ${ro?'':`<button class="btn ghost small" data-stup="${i}" aria-label="Move up">↑</button><button class="btn danger small" data-stdel="${i}">Remove</button>`}</div>`).join('')}</div>
    <div class="row u-margin-top-14px-align-items-end"><label class="u-width-220px">Remind me before a reorder is due<input id="s-remind" type="number" min="0" max="30" inputmode="numeric" value="${+s.remindDays}"${ro?' disabled':''}></label><span class="note">days</span></div>
    ${ro?'<div class="note u-margin-top-12px">Only team editors can change the pipeline.</div>':'<div class="row u-margin-top-14px"><button class="btn ghost small" id="st-add">Add stage</button><button class="btn" id="st-save">Save settings</button></div>'}</div>
  ${window.bfInstall?window.bfInstall.panelHtml():''}
  ${window.bfDisplay?window.bfDisplay.panelHtml():''}
  ${window.bfLock?window.bfLock.panelHtml():''}
  <div class="panel"><h2>Help</h2><div class="note u-margin-bottom-10px">Forgot what a button does? Press and hold it for 1.5 seconds. You can also replay the tour.</div><button class="btn small" id="tour-start" type="button">Start the tour</button></div>
  ${window.__local?`<div class="panel"><h2>Backup and storage</h2><div class="note u-margin-bottom-10px">Your records are kept on this device only. Back them up now and then. You can also use a backup to move your data to another phone.</div>${storageInfo()}${window.bfBackup?window.bfBackup.panelHtml():''}<div class="row"><button class="btn small" id="bk-export">Back up now</button><button class="btn ghost small" id="bk-download">Save to this phone</button><label class="u-display-inline-block"><span class="btn ghost small u-cursor-pointer" data-help="restore">Restore backup</span><input id="bk-import" type="file" accept="application/json,.json" hidden></label></div></div>`:''}`;
}
/* BACKUP: a file you keep outside the phone is the only protection if the phone itself is lost or wiped. */
const daysAgo=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<=0?'today':d===1?'1 day ago':d+' days ago'};
/* True when a backup is due, using the schedule chosen in Settings (backup.js). */
function backupDue(){
  if(!window.__local||!state.clients.length)return false;
  return window.bfBackup?window.bfBackup.due().due:false}
function storageInfo(){
  const s=window.__local.status(),app=window.bfInstall?window.bfInstall.isInstalledApp():(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true);
  return `<ul class="facts"><li>Last backup<b>${s.lastBackupAt?daysAgo(s.lastBackupAt):'never'}</b></li><li>Second copy kept on this device<b>${s.secondCopy?'yes':'not available in this browser'}</b></li><li>Protected from automatic clean-up<b>${s.persisted?'yes':'not guaranteed'}</b></li><li>Using the installed app<b>${app?'yes':'no, this is a browser page'}</b></li></ul>
  ${app?'':'<div class="note u-margin-bottom-10px">Not installed yet. In a browser tab, some phones clear a website’s data after a long time without opening it. Add this app to your home screen to avoid that, and download a backup now and then.</div>'}
  ${s.error?`<div class="note u-color-var-crit-margin-bottom-10px">${esc(s.error)}</div>`:''}`}
function readSettingsForm(){
  const cur=state.draft||state.settings;
  const names=[...document.querySelectorAll('[data-stname]')],days=[...document.querySelectorAll('[data-stdays]')];
  const stages=names.map((n,i)=>({id:cur.stages[i].id,name:n.value.trim(),days:Math.max(0,Math.min(365,Math.round(+days[i].value||0)))}));
  const rd=$('s-remind');
  return {stages,remindDays:rd?Math.max(0,Math.min(30,Math.round(+rd.value||0))):cur.remindDays};
}
async function saveSettings(){
  const d=readSettingsForm();
  if(!d.stages.length)return toast('Keep at least one stage.');
  if(d.stages.some(s=>!s.name))return toast('Every stage needs a name.');
  if(new Set(d.stages.map(s=>s.name.toLowerCase())).size!==d.stages.length)return toast('Stage names must all be different.');
  const old=state.settings.stages;
  try{
    await state.db.collection('settings').doc('pipeline').set(d);
    for(const s of d.stages){const o=old.find(x=>x.id===s.id);if(o&&o.name!==s.name){for(const c of state.clients.filter(c=>c.stage===o.name))await state.db.collection('clients').doc(c.id).update({stage:s.name})}}
    state.draft=null;toast('Settings saved.',true);render();
  }catch(e){toast('Could not save: '+(e.message||e.code))}
}

/* =====================================================================
   4. CLIENT RECORD (the slide-over panel)
   ===================================================================== */
function openClient(id,prefill){
  const first=stageNames()[0];
  const base={id:uidNew(),name:'',phone:'',platform:'WhatsApp',stage:first,categories:[],problems:[],purchases:[],notes:'',consent:false,referDoctor:false,nextFollowUp:dateForStage(first),owner:state.uid};
  const c=id?state.clients.find(x=>x.id===id):{...base,...(prefill||{})};
  if(!c)return;
  state.editing={...c,categories:[...(c.categories||[])],problems:[...(c.problems||[])],purchases:[...(c.purchases||[])],isNew:!id};
  drawClient();$('drawer').hidden=false;
}
function drawClient(){
  const c=state.editing,od=isOverdue(c),td=isToday(c),names=stageNames().includes(c.stage)?stageNames():[c.stage,...stageNames()];
  $('sheet').className='sheet'+(od?' overdue':td?' today':'');
  $('sheet').innerHTML=`<div class="row"><h2 class="grow">${c.isNew?'New client':esc(c.name||'Client')}</h2><button class="btn ghost small" id="close-drawer">Close</button></div>
  ${od||td?`<div class="row"><span class="chip ${od?'late':'warn'}">${od?daysLate(c)+' day'+(daysLate(c)>1?'s':'')+' overdue':'Follow up today'}</span><button class="btn small" id="done-follow">Done, set next follow-up</button></div>`:''}
  ${(c.flags||[]).length?`<div class="chip crit u-justify-self-start">Message mentions: ${esc(c.flags.join(', '))}. Consider a doctor referral.</div>`:''}
  <form class="u-display-grid-gap-12px" id="client-form" autocomplete="off">
    <div class="cols"><label>Name<input id="c-name" maxlength="120" value="${esc(c.name)}" required></label>
    <label>Phone, with country code<input id="c-phone" maxlength="40" type="tel" inputmode="tel" value="${esc(c.phone)}" placeholder="2547…"></label>
    <label>Found on<select id="c-platform">${opts(PLATFORMS,c.platform)}</select></label>
    <label>Stage<select id="c-stage">${opts(names,c.stage)}</select></label>
    <label>Next follow-up<input id="c-next" type="date" value="${esc(c.nextFollowUp)}"></label></div>
    <div class="note">Changing the stage fills in the next follow-up date by itself. You can still pick a different date.</div>
    <div class="u-display-grid-gap-4px"><span class="note u-font-weight-600">Wellness interests</span><span class="checks">${CATS.map(k=>`<label><input type="checkbox" data-cat="${esc(k)}"${c.categories.includes(k)?' checked':''}>${esc(k)}</label>`).join('')}</span></div>
    <label>Notes (what the client said, in their words)<textarea id="c-notes" maxlength="5000" rows="3">${esc(c.notes)}</textarea></label>
    <div class="checks"><label><input id="c-consent" type="checkbox"${c.consent?' checked':''}>Client agreed to me saving their details</label>
    <label><input id="c-doc" type="checkbox"${c.referDoctor?' checked':''}>Refer to doctor (serious symptoms, pregnancy, children, prescription medicine)</label></div>
    <div class="row"><button class="btn" type="submit" data-help="saveclient">${c.inboxId?'Confirm and add client':'Save client'}</button>${c.isNew?'':'<button class="btn danger" type="button" id="del-client">Delete client</button>'}</div>
  </form>
  ${c.isNew?'<div class="note">Save the client first, then add purchases and concerns.</div>':`
  <div class="panel"><h2>Purchases and reorders</h2>
    <form id="purchase-form" class="cols" autocomplete="off"><label>Product<input id="pu-product" maxlength="120" required placeholder="Product name"></label>
    <label>Lasts about<select id="pu-days">${SUPPLY_OPTIONS.map(d=>`<option value="${d}"${d===30?' selected':''}>${d} days</option>`).join('')}</select></label>
    <label>Bought on<input id="pu-date" type="date" value="${todayISO()}"></label>
    <div class="u-align-self-end"><button class="btn small" type="submit">Add purchase</button></div></form>
    <div class="u-display-grid-gap-8px-margin-top-12px">${reorders(c).length?reorders(c).map(p=>`<div class="problem"><div>${esc(p.product)}</div><div class="row"><span class="chip ${p.due<todayISO()?'late':'stage'}">Reorder by ${esc(fmtDate(p.due))}</span><span class="meta">bought ${esc(fmtDate(p.date))}</span><button class="btn ghost small" data-delpu="${esc(p.id)}">Remove</button></div></div>`).join(''):'<div class="note">No purchases yet. Add one and the app reminds you before it runs out.</div>'}</div></div>
  <div class="panel"><h2>Concerns</h2>
    <form id="problem-form" class="cols" autocomplete="off"><label>Concern<input id="pr-text" maxlength="1000" required placeholder="e.g. Trouble sleeping for a month"></label>
    <label>Category<select id="pr-cat">${opts(CATS,'')}</select></label>
    <div class="u-align-self-end"><button class="btn small" type="submit">Add concern</button></div></form>
    <div class="u-display-grid-gap-8px-margin-top-12px">${(c.problems||[]).length?c.problems.map((p,i)=>`<div class="problem"><div>${esc(p.text)}</div><div class="row"><span class="chip">${esc(p.category||'Uncategorized')}</span><span class="meta">${esc(fmtDate(p.date))}</span>
      <select class="u-width-auto" data-pstatus="${i}" aria-label="Concern status">${opts(PSTATUS,p.status)}</select><button class="btn ghost small" data-delp="${i}">Remove</button></div></div>`).join(''):'<div class="note">No concerns logged yet.</div>'}</div></div>`}`;
}
function readClientForm(){
  const c=state.editing;
  c.name=$('c-name').value.trim();c.phone=$('c-phone').value.trim();c.platform=$('c-platform').value;c.stage=$('c-stage').value;c.nextFollowUp=$('c-next').value;
  c.notes=$('c-notes').value;c.consent=$('c-consent').checked;c.referDoctor=$('c-doc').checked;
  c.categories=[...document.querySelectorAll('[data-cat]')].filter(x=>x.checked).map(x=>x.dataset.cat);
}
async function saveClient(){
  const c=state.editing;if(!state.db)return toast('Sign in to save.');
  const {isNew,inboxId,flags,...doc}=c;doc.updated=Date.now();if(!doc.owner)doc.owner=state.uid;
  try{
    await state.db.collection('clients').doc(doc.id).set(doc);
    if(inboxId){try{await state.db.collection('inbox').doc(inboxId).delete()}catch(e){}}
    state.editing={...doc,isNew:false};
  }catch(e){toast('Could not save: '+(e.message||e.code))}
}
function closeDrawer(){$('drawer').hidden=true;state.editing=null;render()}

/* One-tap actions from the Today screen. */
async function patchClient(id,fields){try{await state.db.collection('clients').doc(id).update({...fields,updated:Date.now()})}catch(e){toast('Could not save: '+(e.message||e.code))}}
async function act(kind,id,pid){
  const c=state.clients.find(x=>x.id===id);if(!c||!state.db)return;
  const t=todayISO();
  if(kind==='done'){const d=stageDays(c.stage);await patchClient(id,{nextFollowUp:d>0?addDays(t,d):''})}
  if(kind==='tomorrow')await patchClient(id,{nextFollowUp:addDays(t,1)});
  const list=c.purchases||[],p=list.find(x=>x.id===pid);
  if(kind==='reordered'&&p)await patchClient(id,{purchases:[...list,{id:uidNew(),product:p.product,date:t,days:p.days,due:addDays(t,+p.days)}]});
  if(kind==='rsnooze'&&p)await patchClient(id,{purchases:list.map(x=>x.id===pid?{...x,due:addDays(t,7)}:x)});
}

/* =====================================================================
   5. BUTTONS AND FORMS (everything that happens when you tap or type)
   ===================================================================== */
document.addEventListener('click',async e=>{
  const t=e.target.closest('button')||e.target;
  if(t.dataset.goto)return setTab(t.dataset.goto);
  if(t.id==='retry')return location.reload();
  if(t.dataset.act)return act(t.dataset.act,t.dataset.id,t.dataset.pid);
  if(t.id==='add-client')return openClient();
  if(t.dataset.open)return openClient(t.dataset.open);
  if(t.id==='close-drawer'||t===$('drawer'))return closeDrawer();
  if(t.id==='done-follow'){readClientForm();const d=stageDays(state.editing.stage)||7;state.editing.nextFollowUp=addDays(todayISO(),d);await saveClient();drawClient();render();return}
  if(t.id==='del-client'){if(t.dataset.sure){await state.db.collection('clients').doc(state.editing.id).delete();return closeDrawer()}t.dataset.sure='1';t.textContent='Tap again to delete for good';return}
  if(t.dataset.delp!==undefined){readClientForm();state.editing.problems.splice(+t.dataset.delp,1);await saveClient();drawClient();return}
  if(t.dataset.delpu){readClientForm();state.editing.purchases=state.editing.purchases.filter(x=>x.id!==t.dataset.delpu);await saveClient();drawClient();return}
  if(t.dataset.capf){state.capFilter=t.dataset.capf;return renderPosts()}
  if(t.id==='cap-save'){const x=$('cap-new');if(!x.value.trim())return toast('Write a caption first.');const id=await saveCaption(x.value,{tag:$('cap-tag').value.trim()});if(id){x.value='';$('cap-tag').value='';toast('Caption saved',true)}return}
  if(t.dataset.capstatus)return useCaption(t.dataset.capstatus,'status');
  if(t.dataset.capcopy)return useCaption(t.dataset.capcopy,'copy');
  if(t.dataset.capshare)return useCaption(t.dataset.capshare,'share');
  if(t.dataset.capfav){const c=state.captions.find(x=>x.id===t.dataset.capfav);if(c)try{await state.db.collection('captions').doc(c.id).update({fav:!c.fav,updated:Date.now()})}catch(e){}return}
  if(t.dataset.capdel){if(t.dataset.sure){await state.db.collection('captions').doc(t.dataset.capdel).delete();return}t.dataset.sure='1';t.textContent='Tap again';return}
  if(t.dataset.delpost){if(t.dataset.sure){await state.db.collection('posts').doc(t.dataset.delpost).delete();return}t.dataset.sure='1';t.textContent='Tap again';return}
  if(t.dataset.review){const i=state.inbox.find(x=>x.id===t.dataset.review);if(i)openClient(null,{phone:i.phone||'',categories:i.categories||[],notes:i.text,referDoctor:(i.flags||[]).length>0,flags:i.flags||[],inboxId:i.id});return}
  if(t.dataset.discard){if(t.dataset.sure){await state.db.collection('inbox').doc(t.dataset.discard).delete();return}t.dataset.sure='1';t.textContent='Tap again to discard';return}
  if(t.id==='copy-link'){const i=$('g-link');if(!i.value)return toast('Enter your WhatsApp number first.');try{await navigator.clipboard.writeText(i.value);t.textContent='Copied'}catch(err){i.select();t.textContent='Press copy on the selected link'}return}
  if(t.id==='bk-export'){window.bfBackup.run('auto').then(()=>render());return}
  if(t.id==='bk-download'){window.bfBackup.run('download').then(()=>render());return}
  if(t.dataset.bk==='now'){window.bfBackup.run('auto').then(()=>render());return}
  if(t.dataset.bk==='later'){window.__local.snooze(7);render();return}
  if(t.id==='st-add'){const d=readSettingsForm();d.stages.push({id:uidNew(),name:'New stage',days:3});state.draft=d;renderSettings();return}
  if(t.dataset.stdel!==undefined){const d=readSettingsForm();d.stages.splice(+t.dataset.stdel,1);state.draft=d;renderSettings();return}
  if(t.dataset.stup!==undefined){const i=+t.dataset.stup,d=readSettingsForm();if(i>0){[d.stages[i-1],d.stages[i]]=[d.stages[i],d.stages[i-1]]}state.draft=d;renderSettings();return}
  if(t.id==='st-save')return saveSettings();
});
document.addEventListener('submit',async e=>{
  e.preventDefault();const id=e.target.id;
  if(id==='client-form'){readClientForm();if(!state.editing.name)return;await saveClient();drawClient();render()}
  if(id==='problem-form'){readClientForm();const p={text:$('pr-text').value.trim(),category:$('pr-cat').value,status:'Open',date:todayISO()};if(p.text){state.editing.problems.push(p);await saveClient();drawClient()}}
  if(id==='purchase-form'){readClientForm();const product=$('pu-product').value.trim(),days=+$('pu-days').value,date=$('pu-date').value||todayISO();if(product){state.editing.purchases.push({id:uidNew(),product,date,days,due:addDays(date,days)});await saveClient();drawClient()}}
  if(id==='inbox-form'){
    if(!state.db)return toast('Sign in to save.');
    const text=$('i-text').value.trim();if(!text)return;
    const a=analyse(text),phone=$('i-phone').value.trim()||a.phone;
    document.activeElement.blur();
    const doc={id:uidNew(),text,phone,categories:a.cats,flags:a.flags,owner:state.uid,created:Date.now()};
    try{await state.db.collection('inbox').doc(doc.id).set(doc)}catch(err){toast('Could not save: '+(err.message||err.code))}
  }
  if(id==='post-form'){if(!state.db)return toast('Sign in to save.');const p={id:uidNew(),platform:$('p-platform').value,date:$('p-date').value,link:$('p-link').value.trim(),topic:$('p-topic').value.trim(),likes:0,comments:0,leads:0,owner:state.uid,updated:Date.now()};document.activeElement.blur();const cap=$('p-cap').value;try{await state.db.collection('posts').doc(p.id).set(p);if(cap.trim())await saveCaption(cap,{used:true,tag:p.platform,auto:true})}catch(err){toast('Could not save: '+(err.message||err.code))}}
});
document.addEventListener('change',async e=>{
  const t=e.target;
  if(t.id==='cap-new'&&t.value.trim().length>=3){const id=await saveCaption(t.value,{tag:($('cap-tag')||{value:''}).value.trim(),auto:true});if(id)toast('Caption saved automatically',true);return}
  if(t.id==='f-cat'){state.filter.cat=t.value;renderClients()}
  if(t.id==='f-stage'){state.filter.stage=t.value;renderClients()}
  if(t.id==='f-mine'){state.filter.mine=t.checked;renderClients()}
  if(t.id==='c-stage'){$('c-next').value=dateForStage(t.value)}
  if(t.id==='g-cat'){$('g-link').value=chatLink($('g-num').value,t.value)}
  if(t.id==='bk-import'&&t.files[0]){const bkf=t.files[0];t.value='';/* reset so choosing the same file again still works */if(bkf.size>4e6){toast('That file is too large to be a backup.');return}const r=new FileReader();r.onload=()=>{window.bfBackup.restore(String(r.result)).then(()=>toast('Backup restored.',true)).catch(err=>toast(err&&err.message==='wrong-password'?'Wrong password. Nothing was changed.':err&&err.message==='cancelled'?'Restore cancelled. Nothing was changed.':'That file is not a valid backup.'))};r.readAsText(bkf)}
  if(t.dataset.qstage){await patchClient(t.dataset.qstage,{stage:t.value,nextFollowUp:dateForStage(t.value)})}
  if(t.dataset.pstatus!==undefined){readClientForm();state.editing.problems[+t.dataset.pstatus].status=t.value;await saveClient();drawClient()}
  if(t.dataset.post&&state.db){const p=state.posts.find(x=>x.id===t.dataset.post);if(p)try{await state.db.collection('posts').doc(p.id).update({[t.dataset.k]:Math.max(0,+t.value||0),updated:Date.now()})}catch(err){toast('Could not save: '+(err.message||err.code))}}
});
document.addEventListener('input',e=>{
  if(e.target.id==='cap-q'){state.capQ=e.target.value.slice(0,80);const p=$('cap-panel'),pos=e.target.selectionStart;p.outerHTML=captionsHtml();const q=$('cap-q');q.focus();try{q.setSelectionRange(pos,pos)}catch(err){}return}
  if(e.target.id==='f-q'){state.filter.q=e.target.value;renderClients()}
  if(e.target.id==='g-num'){try{localStorage.setItem('bfs-num',e.target.value)}catch(err){}$('g-link').value=chatLink(e.target.value,$('g-cat').value)}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('drawer').hidden)closeDrawer()});

/* =====================================================================
   6. START-UP. Connects to the saved data and keeps the screens current.
   ===================================================================== */
const withTimeout=(p,ms)=>Promise.race([Promise.resolve(p),new Promise(r=>setTimeout(()=>r(undefined),ms))]);
const useCap=n=>typeof claude==='undefined'?Promise.resolve(null):claude.use(n);
async function getUser(){if(state.user===undefined)state.user=(await withTimeout(useCap('user'),6000))||null;return state.user}
/* Who is using the app. Runs in the background: the screens never wait for it. */
async function identify(){
  try{const u=await getUser();if(u){const id=await withTimeout(u.id(),6000);if(id)state.uid=id;state.canEdit=!!(await withTimeout(u.canEdit(),6000))}}catch(e){}
  refresh();
}
/* Turns owner ids into names. Also in the background, and only for ids not seen before. */
async function resolveNames(){
  try{const u=await getUser();if(!u)return;
    const ids=[...new Set([...state.clients,...state.posts,...state.inbox].map(x=>x.owner).filter(x=>x&&!(x in state.names)))];
    if(ids.length){const ps=await withTimeout(u.profiles(ids),6000);if(ps)ids.forEach(i=>{state.names[i]=ps[i]?.name||''})}
  }catch(e){}
}
function refresh(){if(!state.editing||$('drawer').hidden)render();else badges()}
window.bfRefresh=refresh;window.bfToast=msg=>toast(msg,true);
addEventListener('bf-saved',()=>say('Saved on this device',{ms:2200}));
addEventListener('bf-save-error',()=>say(window.__local.status().error,{sticky:true,warn:true}));
addEventListener('bf-status',()=>{if(state.tab==='settings'&&!typing('tab-settings'))renderSettings()});
let whoTimer=null;
/* Shows a short message in the header. It fades away after a few seconds unless it is a problem (sticky). */
function say(msg,o){o=o||{};const el=$('who');if(!el)return;clearTimeout(whoTimer);el.textContent=msg;el.classList.toggle('warn',!!o.warn);requestAnimationFrame(()=>el.classList.add('show'));if(!o.sticky)whoTimer=setTimeout(()=>el.classList.remove('show'),o.ms||3500)}
function fail(msg){state.loadError=msg;say(msg,{sticky:true,warn:true});refresh()}
async function boot(){
  const db=await withTimeout(useCap('db'),12000);
  if(db===undefined)return fail('The team data did not respond.');
  if(!db){say('Sign in to see your team’s records.',{sticky:true,warn:true});state.loaded={clients:true,posts:true,inbox:true};render();return}
  state.db=db;say(window.__local?'Saved on this device':'Shared with your team',{ms:4000});
  const timer=setTimeout(()=>{state.slow=true;say('Still connecting to the team data…',{sticky:true});refresh()},8000);
  const onErr=e=>{clearTimeout(timer);fail('Could not load team data ('+(e&&e.code||'error')+').')};
  /* Show data as soon as it arrives, then fill in names a moment later. */
  const sub=(name,key)=>db.collection(name).onSnapshot(s=>{clearTimeout(timer);state.slow=false;if(key==='clients')state.loadError=null;state[key]=s.docs.map(d=>normRec(key,{...d.data(),id:d.id}));state.loaded[key]=true;refresh();resolveNames().then(refresh)},onErr);
  sub('clients','clients');sub('posts','posts');sub('inbox','inbox');db.collection('captions').onSnapshot(s=>{state.captions=s.docs.map(d=>normRec('captions',{...d.data(),id:d.id}));state.loaded.captions=true;render()},()=>{});
  db.collection('settings').onSnapshot(s=>{const d=s.docs.find(x=>x.id==='pipeline');if(d){const v=d.data();const st=Array.isArray(v.stages)?v.stages.filter(_isObj).slice(0,30).map((x,i)=>({id:_str(x.id,40)||'s'+i,name:_str(x.name,80)||'Stage '+(i+1),days:_num(x.days,0,365)})):[];if(st.length)state.settings={stages:st,remindDays:_num(v.remindDays??DEFAULT_REMIND_DAYS,0,30)}}refresh()},onErr);
  identify();
  if(window.__local){const st=window.__local.status();if(st.restored)setTimeout(()=>toast('Your records were restored from the safe copy kept on this device.',true),600)}
}
render();
const h=(location.hash||'').slice(1);if(TABS.includes(h))setTab(h);
boot();
