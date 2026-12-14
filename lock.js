/* APP LOCK. A PIN (4 to 6 digits), with fingerprint or face as an extra. It keeps your clients private when the
   phone is lent, left on a table or picked up by someone else. HONEST LIMIT: it is a screen lock, not encryption.
   The records underneath are not scrambled, so it does not stop a determined expert with tools. The PIN is never stored,
   only a salted PBKDF2 hash of it. Forgetting the PIN means erasing the app's data and restoring a backup. */
(function(){
  'use strict';
  var KEY='bfsuma-lock',AWAY='bfsuma-away',ITER=150000,h=document.documentElement;
  var OK=!!(window.crypto&&crypto.subtle&&crypto.getRandomValues),enc=new TextEncoder();
  var AUTOS=[[0,'Right away'],[60000,'1 minute'],[300000,'5 minutes']];
  var locked=false,bioAvail=false,pad=null;

  function rec(){
    try{var r=JSON.parse(localStorage.getItem(KEY)||'null');
      if(r&&r.v===1&&typeof r.hash==='string'&&typeof r.salt==='string'&&(r.len===4||r.len===5||r.len===6)&&r.iter>=1e4&&r.iter<=1e6){
        r.auto=AUTOS.some(function(a){return a[0]===r.auto})?r.auto:60000;r.fails=+r.fails||0;r.until=+r.until||0;r.bio=typeof r.bio==='string'?r.bio:null;return r}}catch(e){}
    return null;
  }
  function put(r){try{localStorage.setItem(KEY,JSON.stringify(r));return true}catch(e){return false}}
  function b64(buf){var a=new Uint8Array(buf),s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s)}
  function unb64(s){var b=atob(s),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a}
  function rnd(n){var a=new Uint8Array(n);crypto.getRandomValues(a);return a}
  async function derive(pin,salt,iter){
    var k=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits']);
    return b64(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:iter},k,256));
  }
  function weak(p){
    if(/^(\d)\1+$/.test(p))return true;
    var up='0123456789',down='9876543210';return up.indexOf(p)>=0||down.indexOf(p)>=0;
  }
  function toast(m,ok){if(window.bfToast&&ok)window.bfToast(m);else{var n=document.createElement('div');n.className='toast'+(ok?' ok':'');n.textContent=m;document.body.appendChild(n);setTimeout(function(){n.remove()},3500)}}
  function note(){try{window.dispatchEvent(new CustomEvent('bf-status'))}catch(e){}}

  /* ---- checking a PIN, with a growing wait after wrong guesses (kept even if the app is closed) ---- */
  async function verify(pin){
    var r=rec();if(!r)return{ok:true};
    var now=Date.now();if(now<r.until)return{ok:false,wait:r.until-now};
    var hash=await derive(pin,unb64(r.salt),r.iter);
    if(hash===r.hash){r.fails=0;r.until=0;put(r);return{ok:true}}
    r.fails++;var wait=0;
    if(r.fails>=5)wait=r.fails===5?30000:r.fails===6?60000:r.fails===7?300000:900000;
    r.until=wait?Date.now()+wait:0;put(r);
    return{ok:false,left:Math.max(0,5-r.fails),wait:wait};
  }

  /* ---- the number pad (one component, used for unlock, set-up and "enter your PIN to continue") ---- */
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e}
  var FP='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 11v4m-4-3a4 4 0 0 1 8 0c0 3 .5 5 1.5 7M6 15c0-1.5-.3-2.7-.3-4A6.3 6.3 0 0 1 12 4.5a6.3 6.3 0 0 1 5.5 3.2M9 20c.8-1.5 1.1-3 1.1-5M15 20c-.3-1-.5-2-.5-3"/></svg>';
  function closePad(){if(pad){pad.close()}}
  function openPad(o){
    closePad();
    var root=el('div','lock');root.id='lock';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',o.label||'PIN');
    var card=el('div','lock-card');card.tabIndex=-1;
    var logo=el('div','logo');var lm=el('span','logo-mark');var lw=el('span','logo-word');lm.setAttribute('aria-hidden','true');lw.setAttribute('aria-hidden','true');logo.appendChild(lm);logo.appendChild(lw);
    var title=el('h2','lock-title',o.title);var sub=el('p','note lock-sub',o.sub||'');
    var seg=null;
    if(o.lenChoice){
      seg=el('div','lock-seg');seg.setAttribute('role','radiogroup');seg.setAttribute('aria-label','PIN length');
      [4,6].forEach(function(n){var b=el('button','disp-opt',n+' digits');b.type='button';b.setAttribute('role','radio');b.dataset.n=n;
        b.addEventListener('click',function(){if(pin.length||lenLocked)return;o.len=n;draw()});seg.appendChild(b)});
    }
    var dots=el('div','lock-dots');dots.setAttribute('aria-hidden','true');
    var msg=el('p','lock-msg','');msg.setAttribute('role','status');msg.setAttribute('aria-live','polite');
    var grid=el('div','lock-pad');
    var pin='',busy=false,dead=0,timer=null,lenLocked=false;
    function draw(){
      while(dots.firstChild)dots.removeChild(dots.firstChild);
      for(var i=0;i<o.len;i++){dots.appendChild(el('i',i<pin.length?'on':''))}
      if(seg)[].forEach.call(seg.children,function(b){b.setAttribute('aria-checked',+b.dataset.n===o.len?'true':'false')});
      sub.hidden=!sub.textContent;
    }
    function say(t,bad){msg.textContent=t||'';msg.className='lock-msg'+(bad?' bad':'')}
    function stopTimer(){if(timer){clearInterval(timer);timer=null}}
    function wait(ms){
      stopTimer();dead=Date.now()+ms;
      function tick(){var s=Math.ceil((dead-Date.now())/1000);
        if(s<=0){dead=0;stopTimer();say('You can try again now.');return}
        say('Too many wrong tries. Try again in '+(s>=60?Math.ceil(s/60)+' min':s+' sec')+'.',true)}
      tick();timer=setInterval(tick,1000);
    }
    async function submit(){
      busy=true;var r;
      try{r=await o.onPin(pin,ctl)}catch(e){r={msg:'Something went wrong. Try again.'}}
      busy=false;pin='';if(!pad||pad!==ctl)return;draw();
      if(r&&r.msg){say(r.msg,true);dots.classList.remove('bad');void dots.offsetWidth;dots.classList.add('bad')}
      if(r&&r.wait)wait(r.wait);
    }
    function press(k){
      if(busy||dead)return;
      if(k==='b')pin=pin.slice(0,-1);else if(pin.length<o.len){pin+=k;if(msg.textContent&&!dead)say('')}
      draw();if(pin.length===o.len)submit();
    }
    '123456789'.split('').concat(['bio','0','b']).forEach(function(k){
      if(k==='bio'){
        if(o.bio){var bb=el('button','lock-key lock-bio');bb.type='button';bb.setAttribute('aria-label','Unlock with fingerprint or face');bb.innerHTML=FP;bb.addEventListener('click',function(){o.bio()});grid.appendChild(bb)}
        else grid.appendChild(el('span','lock-gap'));
        return;
      }
      var b=el('button','lock-key',k==='b'?'⌫':k);b.type='button';
      if(k==='b')b.setAttribute('aria-label','Delete last digit');
      b.addEventListener('click',function(){press(k)});grid.appendChild(b);
    });
    function onKey(e){
      if(e.ctrlKey||e.metaKey||e.altKey)return;
      if(/^\d$/.test(e.key)){e.preventDefault();press(e.key)}
      else if(e.key==='Backspace'){e.preventDefault();press('b')}
      else if(e.key==='Escape'&&o.cancel){e.preventDefault();ctl.cancel()}
    }
    document.addEventListener('keydown',onKey);
    card.appendChild(logo);card.appendChild(title);card.appendChild(sub);if(seg)card.appendChild(seg);card.appendChild(dots);card.appendChild(msg);card.appendChild(grid);
    var links=el('div','lock-links');
    if(o.forgot){var f=el('button','lock-link','Forgot my PIN');f.type='button';f.addEventListener('click',function(){if(o.onForgot)o.onForgot()});links.appendChild(f)}
    if(o.cancel){var c=el('button','lock-link','Cancel');c.type='button';c.addEventListener('click',function(){ctl.cancel()});links.appendChild(c)}
    card.appendChild(links);root.appendChild(card);document.body.appendChild(root);draw();
    var ctl={
      say:say,wait:wait,title:function(t,s){title.textContent=t;sub.textContent=s||'';draw()},
      lockLen:function(){lenLocked=true},unlockLen:function(){lenLocked=false},len:function(){return o.len},
      cancel:function(){var f=o.onCancel;ctl.close();if(f)f()},
      close:function(){stopTimer();document.removeEventListener('keydown',onKey);root.remove();if(pad===ctl)pad=null}
    };
    pad=ctl;card.focus();return ctl;
  }

  /* ---- a plain yes/no box in the same look ---- */
  function ask(o){
    return new Promise(function(res){
      closePad();
      var root=el('div','lock');root.id='lock';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',o.title);
      var card=el('div','lock-card');card.tabIndex=-1;
      card.appendChild(el('h2','lock-title',o.title));card.appendChild(el('p','lock-text',o.text));
      var extra=null;
      if(o.check){var lb=el('label','check lock-check');var cb=document.createElement('input');cb.type='checkbox';lb.appendChild(cb);lb.appendChild(el('span','',o.check));card.appendChild(lb);extra=cb}
      var yes=el('button','btn'+(o.danger?' danger':''),o.yes);yes.type='button';if(extra)yes.disabled=true;
      var no=el('button','btn ghost',o.no);no.type='button';
      if(extra)extra.addEventListener('change',function(){yes.disabled=!extra.checked});
      function end(v){root.remove();if(pad===ctl)pad=null;res(v)}
      yes.addEventListener('click',function(){end(true)});no.addEventListener('click',function(){end(false)});
      var row=el('div','lock-actions');row.appendChild(yes);row.appendChild(no);card.appendChild(row);root.appendChild(card);document.body.appendChild(root);card.focus();
      var ctl={close:function(){root.remove();if(pad===ctl)pad=null;res(false)}};pad=ctl;
    });
  }

  /* ---- unlocking ---- */
  function setInert(on){[].forEach.call(document.querySelectorAll('.wrap,#drawer'),function(n){if(on){n.setAttribute('inert','');n.setAttribute('aria-hidden','true')}else{n.removeAttribute('inert');n.removeAttribute('aria-hidden')}})}
  function unlocked(){
    locked=false;h.removeAttribute('data-locked');setInert(false);closePad();
    try{sessionStorage.removeItem(AWAY)}catch(e){}
  }
  var bioBusy=false;
  async function tryBio(){
    var r=rec();if(!r||!r.bio||bioBusy||!locked)return;
    bioBusy=true;
    try{
      await navigator.credentials.get({publicKey:{challenge:rnd(32),rpId:location.hostname,timeout:60000,userVerification:'required',
        allowCredentials:[{type:'public-key',id:unb64(r.bio),transports:['internal']}]}});
      if(locked)unlocked();
    }catch(e){/* cancelled or not recognised: the PIN pad is still there */}
    bioBusy=false;
  }
  function openUnlock(){
    var r=rec();if(!r){unlocked();return}
    locked=true;h.setAttribute('data-locked','');setInert(true);
    var useBio=!!(r.bio&&window.PublicKeyCredential&&navigator.credentials);
    var ctl=openPad({label:'App locked',title:'Enter your PIN',sub:'BF Suma Team Hub is locked.',len:r.len,forgot:true,bio:useBio?tryBio:null,
      onForgot:erasePath,
      onPin:async function(p){var v=await verify(p);
        if(v.ok){unlocked();return{close:true}}
        if(v.wait)return{msg:'',wait:v.wait};
        return{msg:'Wrong PIN. '+(v.left?v.left+' '+(v.left===1?'try':'tries')+' left before a short wait.':'')};}});
    if(r.until>Date.now())ctl.wait(r.until-Date.now());
    else if(useBio&&document.visibilityState==='visible')setTimeout(tryBio,300);
  }
  async function erasePath(){
    var go=await ask({title:'Erase everything on this phone?',danger:true,yes:'Erase everything',no:'Go back',
      text:'This deletes your clients, posts, messages and settings from this phone and turns the lock off. It cannot be undone. Afterwards, open Settings and choose Restore backup to bring your records back.',
      check:'I understand my records on this phone will be deleted.'});
    if(!go){openUnlock();return}
    try{if(window.__local&&window.__local.wipe)await window.__local.wipe('ERASE')}catch(e){}
    try{localStorage.removeItem(KEY);sessionStorage.clear()}catch(e){}
    location.reload();
  }
  function lockNow(){if(rec()&&!locked)openUnlock()}

  /* ---- Settings: turn on, change, turn off ---- */
  function askNew(){
    return new Promise(function(res){
      var first=null;
      openPad({label:'Choose a PIN',title:'Choose a PIN',sub:'Use numbers only you would think of.',len:4,lenChoice:true,cancel:true,onCancel:function(){res(null)},
        onPin:async function(p,ctl){
          if(first===null){
            if(weak(p))return{msg:'That PIN is too easy to guess. Try another.'};
            first=p;ctl.lockLen();ctl.title('Enter it once more','Type the same PIN again to confirm.');return{};
          }
          if(p!==first){first=null;ctl.unlockLen();ctl.title('Choose a PIN','Use numbers only you would think of.');return{msg:'The two PINs did not match. Start again.'}}
          closePad();res(p);return{close:true};
        }});
    });
  }
  function askCurrent(title){
    return new Promise(function(res){
      var r=rec();if(!r){res(true);return}
      var ctl=openPad({label:title,title:title,sub:'Enter your current PIN to continue.',len:r.len,cancel:true,onCancel:function(){res(false)},
        onPin:async function(p){var v=await verify(p);if(v.ok){closePad();res(true);return{close:true}}
          if(v.wait)return{msg:'',wait:v.wait};return{msg:'Wrong PIN.'+(v.left?' '+v.left+' '+(v.left===1?'try':'tries')+' left before a short wait.':'')}}});
      if(r.until>Date.now())ctl.wait(r.until-Date.now());
    });
  }
  async function store(pin,keep){
    var salt=rnd(16),hash=await derive(pin,salt,ITER);
    return put({v:1,len:pin.length,salt:b64(salt),iter:ITER,hash:hash,auto:keep?keep.auto:60000,bio:keep?keep.bio:null,fails:0,until:0});
  }
  async function enable(){
    if(!OK){toast('This phone cannot use the app lock.');return}
    var pin=await askNew();if(!pin)return;
    if(!(await store(pin,null))){toast('Could not save the lock on this phone.');return}
    try{sessionStorage.removeItem(AWAY)}catch(e){}
    header();panelRefresh();toast('App lock is on.',true);
    if(bioAvail){var yes=await ask({title:'Use fingerprint or face too?',text:'You can unlock with your fingerprint or face instead of typing the PIN. The PIN always still works.',yes:'Yes, use it',no:'Not now'});if(yes)await enableBio()}
  }
  async function enableBio(){
    var r=rec();if(!r)return false;
    try{
      var c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'BF Suma Team Hub',id:location.hostname},
        user:{id:rnd(16),name:'bf-suma-user',displayName:'BF Suma user'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
        authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'discouraged'},timeout:60000,attestation:'none'}});
      r.bio=b64(c.rawId);put(r);panelRefresh();toast('Fingerprint or face unlock is on.',true);return true;
    }catch(e){toast('Fingerprint or face unlock was not turned on.');panelRefresh();return false}
  }
  async function changePin(){
    if(!(await askCurrent('Change PIN')))return;
    var pin=await askNew();if(!pin)return;
    var r=rec();await store(pin,r);panelRefresh();toast('PIN changed.',true);
  }
  async function disable(){
    if(!(await askCurrent('Turn off app lock')))return;
    try{localStorage.removeItem(KEY);sessionStorage.removeItem(AWAY)}catch(e){}
    header();panelRefresh();toast('App lock is off.',true);
  }
  function header(){var b=document.getElementById('lock-btn');if(b)b.hidden=!rec()}

  function panelHtml(){
    var r=rec();
    if(!OK)return '<div class="panel" id="lock-panel"><h2>App lock</h2><div class="note">This phone or browser cannot use the app lock.</div></div>';
    var intro='<div class="note u-margin-bottom-10px">Ask for a PIN when someone opens the app, so your clients stay private if your phone is lent or lost. This locks the screen. It does not scramble your data, so keep making backups.</div>';
    if(!r)return '<div class="panel" id="lock-panel"><h2>App lock</h2>'+intro+'<button class="btn" type="button" data-lock="setup">Turn on app lock</button></div>';
    var sel=AUTOS.map(function(a){return '<option value="'+a[0]+'"'+(a[0]===r.auto?' selected':'')+'>'+a[1]+'</option>'}).join('');
    return '<div class="panel" id="lock-panel"><h2>App lock</h2><div class="note u-margin-bottom-10px"><b>App lock is on.</b> Your PIN is '+r.len+' digits.</div>'+
      '<label>Lock the app when I leave it for<select data-lock="auto">'+sel+'</select></label>'+
      (bioAvail?'<label class="check disp-check"><input type="checkbox" data-lock="bio"'+(r.bio?' checked':'')+'><span>Unlock with fingerprint or face</span></label>':'')+
      '<div class="row u-margin-top-12px"><button class="btn small" type="button" data-lock="now">Lock now</button><button class="btn ghost small" type="button" data-lock="change">Change PIN</button><button class="btn danger small" type="button" data-lock="off">Turn off</button></div></div>';
  }
  function panelRefresh(){var p=document.getElementById('lock-panel');if(p)p.outerHTML=panelHtml()}

  document.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-lock]');if(!t||t.tagName==='SELECT'||t.tagName==='INPUT')return;
    var a=t.dataset.lock;
    if(a==='setup')enable();else if(a==='change')changePin();else if(a==='off')disable();else if(a==='now')lockNow();
  });
  document.addEventListener('change',function(e){
    var t=e.target;if(!t||!t.matches||!t.matches('[data-lock]'))return;var r=rec();if(!r)return;
    if(t.dataset.lock==='auto'){r.auto=+t.value;put(r)}
    else if(t.dataset.lock==='bio'){if(t.checked)enableBio();else{r.bio=null;put(r);panelRefresh()}}
  });
  var lb=document.getElementById('lock-btn');if(lb)lb.addEventListener('click',lockNow);

  /* ---- locking again after the app has been left for a while ---- */
  function stamp(){if(rec()&&!locked){try{sessionStorage.setItem(AWAY,String(Date.now()))}catch(e){}}}
  document.addEventListener('visibilitychange',function(){
    if(document.visibilityState==='hidden'){stamp();if(rec())h.setAttribute('data-cover','')}
    else{
      h.removeAttribute('data-cover');var r=rec();if(!r||locked)return;
      var a=0;try{a=+sessionStorage.getItem(AWAY)||0}catch(e){}
      if(a&&Date.now()-a>=r.auto)openUnlock();else try{sessionStorage.removeItem(AWAY)}catch(e){}
    }
  });
  addEventListener('pagehide',stamp);

  function init(){
    header();
    var r=rec();
    if(!r){h.removeAttribute('data-locked');return}
    var a=0;try{a=+sessionStorage.getItem(AWAY)||0}catch(e){}
    if(a&&r.auto>0&&Date.now()-a<r.auto){h.removeAttribute('data-locked');try{sessionStorage.removeItem(AWAY)}catch(e){}}   /* a quick reload does not ask again */
    else openUnlock();
  }
  try{if(window.PublicKeyCredential&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable)
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(function(v){bioAvail=!!v;panelRefresh()}).catch(function(){})}catch(e){}
  window.bfLock=Object.freeze({panelHtml:panelHtml,lockNow:lockNow,isOn:function(){return !!rec()},isLocked:function(){return locked}});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
