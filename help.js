/* =====================================================================
   ONBOARDING AND HELP
   1. A short tour opens the first time the app is used on a device (when there are no clients yet).
      Replay it any time from the "?" button at the top or from the Settings tab.
   2. Press and hold almost any button for HELP_HOLD_MS to see what it does.
   Edit the words below. Each HELP_MAP line links a CSS selector to an entry in HELP.
   ===================================================================== */
(function(){
const HELP_HOLD_MS=1500;      /* press and hold this long (milliseconds) to open help */
const RING_AFTER_MS=300;      /* the progress ring only appears after this, so normal taps stay clean */
const MOVE_CANCEL_PX=10;      /* moving the finger more than this cancels the hold (the person is scrolling) */
const TOUR_KEY='bfsuma-tour-v1',HINT_KEY='bfsuma-help-used';

/* The tour. "tab" opens that screen first. "target" is what gets highlighted. */
const TOUR=[
 {title:'Welcome to BF Suma Team Hub',text:'A one-minute tour of where everything is. Your records stay on this device. You can skip at any time.'},
 {tab:'today',target:'nav [data-tab=today]',title:'Today',text:'Start here every day. It lists who to follow up with and who is about to run out of product. Overdue clients show in red and a due-today client in amber.'},
 {tab:'inbox',target:'nav [data-tab=inbox]',title:'Inbox',text:'Paste a message a client sent you on WhatsApp. The app suggests health categories, but nothing is added to your clients until you confirm it.'},
 {tab:'clients',target:'nav [data-tab=clients]',title:'Clients',text:'All your clients in one place. Search, filter by category or stage, and tap Open to add notes, concerns and purchases.'},
 {tab:'posts',target:'nav [data-tab=posts]',title:'Posts',text:'Log what you post on WhatsApp, Facebook, Instagram or TikTok. A few days later, record the likes, comments and leads it brought.'},
 {tab:'dash',target:'nav [data-tab=dash]',title:'Dashboard',text:'Totals and charts: who is overdue, which concerns come up most, and which posts bring you leads.'},
 {tab:'settings',target:'nav [data-tab=settings]',title:'Settings',text:'Rename your pipeline stages and choose how many days until each follow-up. Download a backup here too, so your records are safe if the phone is lost.'},
 {tab:'today',target:'#help-btn',title:'Forgot what something does?',text:'Press and hold any button for 1.5 seconds and a help card explains it. Try it on this ? button. Tap it once and it asks if you would like the tour again.'},
 {tab:'clients',title:'You are ready',text:'Open the Clients tab and tap Add client to start. Your first follow-up date is set for you from the client’s stage.'}
];

/* Help cards. what = what it does. how = how to use it. */
const HELP={
 tab_today:{title:'Today',what:'Your daily to-do list: overdue follow-ups, follow-ups due today, and reorders that are coming up.',how:'Tap a client’s WhatsApp button to message them, then tap Done.'},
 tab_inbox:{title:'Inbox',what:'Where messages you paste from WhatsApp are sorted into health categories.',how:'Paste the message, tap Suggest categories, then review and add it. Nothing is saved to Clients until you confirm.'},
 tab_clients:{title:'Clients',what:'Everyone you look after, with their stage, health interests and next follow-up.',how:'Use the search box and filters, or tap Add client. Tap Open on a card to edit it.'},
 tab_posts:{title:'Posts',what:'A record of what you post on social media and how it performed.',how:'Log each post, then come back after 2 to 3 days and enter likes, comments and leads.'},
 tab_dash:{title:'Dashboard',what:'Totals and charts of your clients, their concerns and your posts.',how:'Use it weekly to see who needs attention and which posts bring leads.'},
 tab_settings:{title:'Settings',what:'Your pipeline stages, reorder reminder time, backup and help.',how:'Change a stage name or its follow-up days, then tap Save settings.'},
 help:{title:'Help and tour',what:'Offers the tour.',how:'Tap once and it asks if you want the tour. Press and hold any other button to see what it does.'},
 status:{title:'Saved on this device',what:'Confirms your records were stored on this phone or computer. It fades away by itself and shows again after each save.',how:'If it turns red, download a backup from Settings right away.'},
 done:{title:'Done',what:'Marks this follow-up finished and sets the next follow-up date from the client’s stage.',how:'Tap it after you have messaged or called the client.'},
 tomorrow:{title:'Tomorrow',what:'Moves this follow-up to tomorrow.',how:'Use it when you could not reach the client today.'},
 reordered:{title:'Reordered',what:'Records that the client bought this product again and works out the next reorder date.',how:'Tap it when the client has paid for the new order.'},
 rsnooze:{title:'Remind in 7 days',what:'Hides this reorder reminder for a week.',how:'Use it when the client is not ready to reorder yet.'},
 whatsapp:{title:'WhatsApp',what:'Opens a chat with this client in WhatsApp.',how:'Nothing is sent until you write a message and press send in WhatsApp.'},
 open:{title:'Open',what:'Opens this client’s full record: notes, health concerns, purchases and follow-up date.',how:'Make your changes, then tap Save client.'},
 up:{title:'Coming up this week',what:'A client whose follow-up is due in the next 7 days.',how:'Tap the row to open the client.'},
 goto_inbox:{title:'Open Inbox',what:'Takes you to messages waiting for you to confirm.',how:'Review each one and add it to Clients, or discard it.'},
 goto_posts:{title:'Log a post',what:'Takes you to the Posts tab, where you record what you shared today.',how:'Pick the platform, add a short description and save.'},
 pills:{title:'Today at a glance',what:'How many follow-ups are overdue, how many are due today and how many reorders are coming.',how:'Work from the top of the list down.'},
 due:{title:'How late',what:'Shows how overdue this follow-up is, or that it is due today. The coloured edge on the card matches it: red is overdue, amber is today.',how:'Clear the red ones first.'},
 refer:{title:'Refer to doctor',what:'The notes mention symptoms that may need a doctor. This is a prompt for you, not a diagnosis.',how:'Kindly suggest the client sees a doctor or clinic. BF Suma products do not replace medical care.'},
 reorderchip:{title:'Reorder date',what:'The date this client’s product is expected to run out, from the day it was bought and how long it lasts.',how:'Message them a few days before this date.'},
 stage:{title:'Stage',what:'Where this client is in your pipeline, such as New lead or Customer.',how:'Change the stage on the card or in Settings. The next follow-up date follows the stage.'},
 copylink:{title:'Copy link',what:'Copies a WhatsApp link with your number in it.',how:'Share the link. When a client taps it, WhatsApp opens a chat with you.'},
 suggest:{title:'Suggest categories',what:'Reads the pasted message and suggests health categories and safety flags.',how:'Check the suggestions. Nothing is added to Clients yet.'},
 review:{title:'Review and add',what:'Opens a new client form filled in from the message.',how:'Check the details and tap Confirm and add client.'},
 discard:{title:'Discard',what:'Deletes this waiting message.',how:'Tap twice to confirm.'},
 addclient:{title:'Add client',what:'Starts a new client record.',how:'Enter a name and phone number, choose a stage and save.'},
 savepost:{title:'Save post',what:'Adds this post to your list.',how:'Come back later to enter the likes, comments and leads.'},
 saveclient:{title:'Save client',what:'Stores this client on your device.',how:'The follow-up date is filled in from the stage unless you change it.'},
 stadd:{title:'Add stage',what:'Adds a new step to your pipeline.',how:'Name it, set the days until follow-up, then tap Save settings.'},
 stsave:{title:'Save settings',what:'Stores your stage names, follow-up days and reorder reminder time.',how:'Changes apply to clients as they move between stages.'},
 backup:{title:'Download backup',what:'Saves all your records in one file.',how:'Keep the file in your email or Google Drive. It is the only protection if the phone is lost or wiped.'},
 restore:{title:'Restore backup',what:'Loads records from a backup file you saved earlier.',how:'This replaces what is on this device. A copy of the current data is kept first.'},
 backupnow:{title:'Download backup',what:'Saves a backup file now.',how:'Then keep the file somewhere safe outside this phone.'},
 close:{title:'Close',what:'Closes this panel and goes back to the list.',how:'Changes are saved when you tap Save client.'},
 donefollow:{title:'Done, set next follow-up',what:'Finishes this follow-up and sets the next date from the client’s stage.',how:'Tap it after you have been in touch.'},
 delclient:{title:'Delete client',what:'Removes this client for good.',how:'Tap twice to confirm. Download a backup first if you are unsure.'}
};

/* First match wins, so put specific selectors before general ones. */
const HELP_MAP=[
 ['[data-help]',null],
 ['#help-btn','help'],['#who','status'],
 ['[data-tab=today]','tab_today'],['[data-tab=inbox]','tab_inbox'],['[data-tab=clients]','tab_clients'],['[data-tab=posts]','tab_posts'],['[data-tab=dash]','tab_dash'],['[data-tab=settings]','tab_settings'],
 ['.up','up'],['[data-act=done]','done'],['[data-act=tomorrow]','tomorrow'],['[data-act=reordered]','reordered'],['[data-act=rsnooze]','rsnooze'],
 ['a[href*="wa.me"]','whatsapp'],['[data-goto=inbox]','goto_inbox'],['[data-goto=posts]','goto_posts'],['[data-bk=now]','backupnow'],
 ['#close-drawer','close'],['#done-follow','donefollow'],['#del-client','delclient'],['[data-open]','open'],
 ['.pills','pills'],['.due','due'],['.chip.crit','refer'],['.chip.warn','reorderchip'],['.tags .stage','stage'],
 ['#copy-link','copylink'],['[data-review]','review'],['[data-discard]','discard'],['#add-client','addclient'],
 ['#st-add','stadd'],['#st-save','stsave'],['#bk-export','backup']
];
const HELP_KEY={suggest:1,savepost:1,saveclient:1,restore:1};

const $q=(s,r)=>(r||document).querySelector(s);
let ui=null,mode=null,step=0,returnFocus=null,hold=null,suppressUntil=0,suppressEl=null,tourTimer=null;
const root=document.documentElement;
root.style.setProperty('--hold-ms',(HELP_HOLD_MS-RING_AFTER_MS)+'ms');

function resolve(el){
  if(!el||!el.closest)return null;
  for(const [sel,key] of HELP_MAP){
    const m=el.closest(sel);
    if(m){const k=key||m.getAttribute('data-help');if(k&&HELP[k])return{el:m,key:k}}
  }
  return null;
}
function build(){
  if(ui)return ui;
  const shield=document.createElement('div');shield.className='tour-shield';shield.hidden=true;
  const spot=document.createElement('div');spot.className='tour-spot';
  const card=document.createElement('div');card.className='tour-card';card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','tour-title');card.tabIndex=-1;
  const ring=document.createElementNS('http://www.w3.org/2000/svg','svg');ring.setAttribute('class','hold-ring');ring.setAttribute('viewBox','0 0 52 52');ring.innerHTML='<circle cx="26" cy="26" r="22"></circle>';
  document.body.append(shield,spot,card,ring);
  shield.addEventListener('click',e=>{if(mode==='help'&&e.target===shield&&Date.now()-(ui.openedAt||0)>700)closeCard()});
  ui={shield,spot,card,ring};return ui;
}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function place(target){
  const {spot,card,shield}=build();
  if(target){
    try{const r0=target.getBoundingClientRect();if(r0.top<0||r0.bottom>innerHeight)target.scrollIntoView({block:'center'})}catch(e){}
    const r=target.getBoundingClientRect(),pad=6;
    spot.style.left=(r.left-pad)+'px';spot.style.top=(r.top-pad)+'px';spot.style.width=(r.width+pad*2)+'px';spot.style.height=(r.height+pad*2)+'px';
    spot.classList.add('on');shield.classList.remove('dim');
    const low=(r.top+r.height/2)>innerHeight/2;card.classList.remove('center');card.classList.toggle('top',low);card.classList.toggle('bottom',!low);
  }else{spot.classList.remove('on');shield.classList.add('dim');card.classList.remove('top','bottom');card.classList.add('center')}
}
function open(html,target){
  const {card,shield}=build();
  if(card.hidden)returnFocus=document.activeElement;
  card.innerHTML=html;shield.hidden=false;card.hidden=false;ui.openedAt=Date.now();place(target);
  const f=card.querySelector('[data-focus]')||card;try{f.focus({preventScroll:true})}catch(e){}
}
function closeCard(){
  if(!ui)return;ui.card.hidden=true;ui.shield.hidden=true;ui.spot.classList.remove('on');mode=null;
  try{if(returnFocus&&returnFocus.focus)returnFocus.focus({preventScroll:true})}catch(e){}
}
function markSeen(){try{localStorage.setItem(TOUR_KEY,'1')}catch(e){}}

/* ---- the tour ---- */
function showStep(){
  const s=TOUR[step],last=step===TOUR.length-1;
  if(s.tab&&typeof setTab==='function'&&typeof state!=='undefined'&&state.tab!==s.tab)setTab(s.tab);
  requestAnimationFrame(()=>{
    const t=s.target?$q(s.target):null;
    open(`<div class="step">Step ${step+1} of ${TOUR.length}</div><h2 id="tour-title">${esc(s.title)}</h2><p>${esc(s.text)}</p>
      <div class="tour-actions"><div class="tour-dots" aria-hidden="true">${TOUR.map((_,i)=>`<i class="${i===step?'on':''}"></i>`).join('')}</div><span class="grow"></span>
      ${step>0?'<button class="btn ghost small" data-tour="back">Back</button>':''}<button class="btn small" data-tour="next" data-focus>${last?'Finish':step===0?'Start the tour':'Next'}</button></div>
      ${last?'':'<div class="tour-actions"><button class="skip" data-tour="skip">Skip the tour</button></div>'}`,t);
  });
}
function startTour(){mode='tour';step=0;showStep()}
function endTour(){markSeen();closeCard();if(typeof setTab==='function')setTab('today')}

/* ---- help card for one control ---- */
function showHelp(r){
  mode='help';const e=HELP[r.key];
  open(`<h2 id="tour-title">${esc(e.title)}</h2><p>${esc(e.what)}</p><div class="how"><b>How to use it:</b> ${esc(e.how)}</div>
    <div class="tour-actions"><button class="skip" data-tour="replay">Replay the tour</button><span class="grow"></span><button class="btn small" data-tour="close" data-focus>Got it</button></div>`,r.el);
}

/* ---- press and hold ---- */
function ringOff(){if(ui)ui.ring.classList.remove('on')}
function cancelHold(){if(!hold)return;clearTimeout(hold.t);clearTimeout(hold.r);ringOff();hold=null}
document.addEventListener('pointerdown',e=>{
  suppressUntil=0;suppressEl=null;   /* every new press starts clean */
  if(e.button!==0||e.isPrimary===false||(ui&&!ui.card.hidden))return;
  const r=resolve(e.target);if(!r)return;
  cancelHold();hold={x:e.clientX,y:e.clientY,r:setTimeout(()=>{const {ring}=build();ring.style.left=hold.x+'px';ring.style.top=hold.y+'px';ring.classList.remove('on');void ring.getBoundingClientRect();ring.classList.add('on')},RING_AFTER_MS),
    t:setTimeout(()=>{ringOff();hold=null;suppressUntil=Date.now()+900;suppressEl=r.el;try{navigator.vibrate&&navigator.vibrate(12)}catch(x){}showHelp(r)},HELP_HOLD_MS)};
},{passive:true});
document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>MOVE_CANCEL_PX)cancelHold()},{passive:true});
['pointerup','pointercancel','dragstart','scroll','blur'].forEach(n=>addEventListener(n,cancelHold,{passive:true,capture:true}));
document.addEventListener('visibilitychange',cancelHold);
/* After a successful hold, the release must not also count as a tap. */
document.addEventListener('click',e=>{if(Date.now()<suppressUntil&&suppressEl&&(suppressEl.contains(e.target)||e.target.contains(suppressEl))){e.preventDefault();e.stopPropagation();e.stopImmediatePropagation()}},true);
document.addEventListener('contextmenu',e=>{if(hold||(suppressEl&&Date.now()<suppressUntil+1000))e.preventDefault()});


/* ---- the ? button: ask first, so the tour is never forced on anyone ---- */
function askTour(){
  if(document.getElementById('asktour'))return;
  const opener=document.getElementById('help-btn');
  const root=document.createElement('div');root.id='asktour';root.className='asktour';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','asktour-t');
  const card=document.createElement('div');card.className='asktour-card';
  const t=document.createElement('h2');t.id='asktour-t';t.textContent='Take the 1-minute tour?';
  const p=document.createElement('p');p.className='note';p.textContent='It shows each tab and what the buttons do. You can also press and hold any button to see what it does.';
  const go=document.createElement('button');go.type='button';go.className='btn';go.textContent='Start the tour';
  const no=document.createElement('button');no.type='button';no.className='btn ghost';no.textContent='Not now';
  function close(){document.removeEventListener('keydown',key,true);root.remove();if(opener)try{opener.focus()}catch(e){}}
  function key(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return}
    if(e.key==='Tab'){e.preventDefault();(document.activeElement===go?no:go).focus()}
  }
  go.addEventListener('click',()=>{close();startTour()});
  no.addEventListener('click',close);
  root.addEventListener('click',e=>{if(e.target===root)close()});
  document.addEventListener('keydown',key,true);
  const row=document.createElement('div');row.className='asktour-actions';row.appendChild(go);row.appendChild(no);
  card.appendChild(t);card.appendChild(p);card.appendChild(row);root.appendChild(card);document.body.appendChild(root);go.focus();
}

/* ---- buttons inside the cards, keyboard ---- */
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-tour]');
  if(b){
    const a=b.dataset.tour;
    if(a==='next'){if(step>=TOUR.length-1)endTour();else{step++;showStep()}}
    else if(a==='back'){if(step>0){step--;showStep()}}
    else if(a==='skip')endTour();
    else if(a==='close')closeCard();
    else if(a==='replay'){closeCard();startTour()}
    return;
  }
  if(e.target.closest&&e.target.closest('#help-btn')){const hb=document.getElementById('help-btn');if(hb)hb.classList.remove('hint');try{localStorage.setItem(HINT_KEY,'1')}catch(x){}if(!(ui&&!ui.card.hidden))askTour()}
  else if(e.target.closest&&e.target.closest('#tour-start,[data-tour-start]')){startTour()}
});
document.addEventListener('keydown',e=>{
  const open_=ui&&!ui.card.hidden;
  if(open_){
    if(e.key==='Escape'){e.preventDefault();mode==='tour'?endTour():closeCard();return}
    if(e.key==='Tab'){const f=[...ui.card.querySelectorAll('button')];if(!f.length)return;const i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length].focus()}
    if(mode==='tour'&&e.key==='ArrowRight'){const n=ui.card.querySelector('[data-tour=next]');n&&n.click()}
    if(mode==='tour'&&e.key==='ArrowLeft'){const n=ui.card.querySelector('[data-tour=back]');n&&n.click()}
    return;
  }
  if(e.key==='?'&&!/INPUT|TEXTAREA|SELECT/.test((document.activeElement||{}).tagName||'')){const r=resolve(document.activeElement);if(r){e.preventDefault();showHelp(r)}}
});
addEventListener('resize',()=>{if(ui&&!ui.card.hidden&&mode==='tour')showStep()});

/* ---- first run ---- */
function maybeAutoStart(){
  let seen=null,ok=true;try{seen=localStorage.getItem(TOUR_KEY)}catch(e){ok=false}
  /* The "?" button pulses until it is used once, so people who skip the tour can still find help. */
  let used=null;try{used=localStorage.getItem(HINT_KEY)}catch(e){}
  const hb=document.getElementById('help-btn');
  if(hb&&!used&&!seen)hb.classList.add('hint');
  if(seen)return;
  if(!ok&&sessionStorage.getItem('bfsuma-tour-shown'))return;
  let n=0;tourTimer=setInterval(()=>{
    if(document.documentElement.hasAttribute('data-comfort')||document.documentElement.hasAttribute('data-locked'))return;   /* wait for the text-size question and the lock screen */
    if(++n>240){clearInterval(tourTimer);return}   /* waits up to a minute for slow phones */
    if(typeof state==='undefined'||!state.loaded||!state.loaded.clients)return;
    clearInterval(tourTimer);
    if(state.clients.length){markSeen();return}   /* people who already have clients do not get the tour pushed on them */
    setTimeout(()=>{if(!ui||ui.card.hidden){try{sessionStorage.setItem('bfsuma-tour-shown','1')}catch(e){}startTour()}},900);
  },250);
}
window.bfTour={start:startTour,help:k=>showHelp({el:null,key:k}),holdMs:HELP_HOLD_MS};
if(document.readyState==='complete')maybeAutoStart();else addEventListener('load',maybeAutoStart);
})();
