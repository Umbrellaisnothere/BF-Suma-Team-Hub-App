/* INSTALL HELP. It tells apart three situations, because they need different words:
   1. you are INSIDE the installed app (the Android app, or the home-screen app),
   2. you are in a BROWSER on a phone that already has the app installed, and
   3. you are in a BROWSER and the app is not installed yet.
   Android gets a real "Install app" button; iPhone gets the three steps Safari needs (Safari has no install button). */
(function(){'use strict';
const DISMISS='bfsuma-install-dismissed',SEEN='bfsuma-installed',TWA='bfsuma-twa',WAIT=14*864e5;
const ua=navigator.userAgent||'';
const ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const phone=ios||android;
const mm=q=>{try{return matchMedia(q).matches}catch(e){return false}};
const ss=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){}return null};
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null};
/* The Android app (a Trusted Web Activity) does not always report "standalone". Android tells the page it was opened
   from an app instead, but only on the first page, so the answer is kept for the rest of the visit. */
if((document.referrer||'').startsWith('android-app://'))ss(TWA,'1');
function running(){
  if(ss(TWA)==='1')return 'apk';
  if(navigator.standalone===true)return 'ios';
  if(mm('(display-mode: standalone)')||mm('(display-mode: fullscreen)')||mm('(display-mode: minimal-ui)')||mm('(display-mode: window-controls-overlay)'))return android?'home':phone?'ios':'desktop';
  return '';
}
function seen(){try{const o=JSON.parse(ls(SEEN)||'null');return o&&(o.kind==='apk'||o.kind==='home')?o.kind:''}catch(e){return ''}}
function remember(kind){ls(SEEN,JSON.stringify({kind,t:Date.now()}))}
/* Opening the app once is the proof. The browser and the Android app share their saved settings, so a browser tab can read it later. */
{const r=running();if(r==='apk'||r==='home')remember(r)}
function state(){
  const r=running();if(r)return{s:'app',kind:r};
  const k=ios?'':seen();if(k)return{s:'elsewhere',kind:k};
  return{s:'browser'}}
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;
  if(seen()==='home')ls(SEEN,null);   /* the browser only offers this when the home-screen app is NOT installed */
  poke()});
addEventListener('appinstalled',()=>{deferred=null;remember('home');poke()});
function poke(){if(typeof refresh==='function')try{refresh()}catch(e){}}
/* Chrome can also say whether the Android app or the home-screen app is installed, when the page declares them. */
try{if(!running()&&navigator.getInstalledRelatedApps)navigator.getInstalledRelatedApps().then(a=>{
  if(!a||!a.length||running())return;
  remember(a.some(x=>x.platform==='play')?'apk':'home');poke()}).catch(()=>{})}catch(e){}
function dismissed(){const t=+ls(DISMISS);return !!t&&Date.now()-t<WAIT}
const steps=ios?`<ol class="install-steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an arrow pointing up) at the bottom of the screen.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then tap <b>Add</b>.</li></ol>`
 :`<ol class="install-steps"><li>Open the menu in your browser (three dots).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm. The app appears with your other apps.</li></ol>`;
const KIND={apk:'Android app',home:'home-screen app',ios:'home-screen app',desktop:'desktop app'};
function bannerHtml(){
  if(state().s!=='browser'||dismissed()||!(ios||deferred))return '';
  return `<div class="banner install"><div class="grow"><b>Add this app to your phone.</b><div class="meta">${ios?'Opens like a normal app, keeps your data safer, and works without internet.':'One tap. Opens like a normal app and works without internet.'}</div></div>${deferred?'<button class="btn" data-install="now" type="button">Install app</button>':'<button class="btn" data-install="how" type="button">Show me how</button>'}<button class="btn ghost" data-install="dismiss" type="button">Not now</button></div>`}
function panelHtml(){
  const st=state();
  if(st.s==='app')return `<div class="panel" id="install-panel"><h2>This app is installed</h2><div class="note">You are using the installed ${KIND[st.kind]||'app'}. It opens from its own icon, works without internet and updates itself when you are online. Nothing to do here.</div></div>`;
  if(st.s==='elsewhere')return `<div class="panel" id="install-panel"><h2>Already on this phone</h2><div class="note u-margin-bottom-10px">BF Suma is already installed on this phone${st.kind==='apk'?' as the Android app':''}. You are looking at it in your browser. Open it from your home screen or app list instead, so it opens full screen with your lock and records.</div><button class="btn ghost small" data-install="reset" type="button">I removed it. Show the install steps</button></div>`;
  if(!phone)return `<div class="panel" id="install-panel"><h2>Install on this computer</h2><div class="note u-margin-bottom-10px">Chrome and Edge show an install icon at the right end of the address bar. The app then opens in its own window. To use it on a phone, open this page on the phone.</div>${deferred?'<button class="btn small" data-install="now" type="button">Install app</button>':''}</div>`;
  return `<div class="panel" id="install-panel"><h2>Install on your phone</h2><div class="note u-margin-bottom-10px">You are using BF Suma in your browser, so it is not installed yet. ${ios?'On iPhone, installing from Safari also stops the phone from clearing your records after a week without use.':'Installing gives the app its own icon, makes it open faster and keeps your records safer.'}</div>${deferred?'<button class="btn small" data-install="now" type="button">Install app</button>':steps}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-install]');if(!b)return;
  const a=b.dataset.install;
  if(a==='now'&&deferred){const d=deferred;deferred=null;d.prompt();d.userChoice.finally(poke)}
  else if(a==='dismiss'){ls(DISMISS,String(Date.now()));poke()}
  else if(a==='reset'){ls(SEEN,null);poke()}
  else if(a==='how'){if(typeof setTab==='function')setTab('settings');setTimeout(()=>{const p=document.getElementById('install-panel');if(p)p.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})},60)}
});
window.bfInstall=Object.freeze({bannerHtml,panelHtml,state,isInstalledApp:()=>state().s==='app',isIos:ios,isAndroid:android});
})();
