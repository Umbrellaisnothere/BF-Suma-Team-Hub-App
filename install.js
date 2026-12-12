/* INSTALL HELP: Android gets a real "Install app" button, iPhone gets the three steps Safari needs
   (Safari has no install button for web apps). Hidden once the app is already installed. */
(function(){'use strict';
const KEY='bfsuma-install-dismissed',WAIT=14*864e5;
const ua=navigator.userAgent||'';
const ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const android=/Android/i.test(ua);
const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: minimal-ui)').matches||navigator.standalone===true;
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;poke()});
addEventListener('appinstalled',()=>{deferred=null;poke()});
function poke(){if(typeof refresh==='function')try{refresh()}catch(e){}}
function dismissed(){try{const t=+localStorage.getItem(KEY);return t&&Date.now()-t<WAIT}catch(e){return false}}
const steps=ios?`<ol class="install-steps"><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an arrow pointing up) at the bottom of the screen.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then tap <b>Add</b>.</li></ol>`
 :`<ol class="install-steps"><li>Open the menu in your browser (three dots).</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Confirm. The app appears with your other apps.</li></ol>`;
function bannerHtml(){
  if(standalone()||dismissed()||!(ios||deferred))return '';
  return `<div class="banner install"><div class="grow"><b>Add this app to your phone.</b><div class="meta">${ios?'Opens like a normal app, keeps your data safer, and works without internet.':'One tap. Opens like a normal app and works without internet.'}</div></div>${deferred?'<button class="btn" data-install="now" type="button">Install app</button>':'<button class="btn" data-install="how" type="button">Show me how</button>'}<button class="btn ghost" data-install="dismiss" type="button">Not now</button></div>`}
function panelHtml(){
  if(standalone())return `<div class="panel"><h2>Install on your phone</h2><div class="note">This app is installed. Nothing to do here.</div></div>`;
  return `<div class="panel" id="install-panel"><h2>Install on your phone</h2><div class="note u-margin-bottom-10px">${ios?'On iPhone, installing from Safari also stops the phone from clearing your records after a week without use.':'Installing gives the app its own icon, makes it open faster and keeps your records safer.'}</div>${deferred?'<button class="btn small" data-install="now" type="button">Install app</button>':steps}</div>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-install]');if(!b)return;
  const a=b.dataset.install;
  if(a==='now'&&deferred){const d=deferred;deferred=null;d.prompt();d.userChoice.finally(poke)}
  else if(a==='dismiss'){try{localStorage.setItem(KEY,String(Date.now()))}catch(x){}poke()}
  else if(a==='how'){if(typeof setTab==='function')setTab('settings');setTimeout(()=>{const p=document.getElementById('install-panel');if(p)p.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})},60)}});
window.bfInstall=Object.freeze({bannerHtml,panelHtml,isIos:ios,isAndroid:android,standalone});
})();
