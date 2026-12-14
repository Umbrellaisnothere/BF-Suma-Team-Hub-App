/* Pull down to refresh. Only runs in the installed app on a touch screen: a browser tab already has its own pull-to-refresh,
   and a laptop has no use for it. It checks for a newer version of the app (and loads it), then redraws the current screen. */
(function(){
  'use strict';
  var standalone=!!(window.bfInstall&&bfInstall.isInstalledApp())||(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  var touch=window.matchMedia&&matchMedia('(pointer: coarse)').matches;
  if(!standalone||!touch)return;
  var doc=document.documentElement,TRIGGER=72,MAX=120;
  doc.classList.add('ptr-on');
  var box=document.createElement('div');box.className='ptr';box.setAttribute('aria-hidden','true');
  var dot=document.createElement('div');dot.className='ptr-dot';box.appendChild(dot);document.body.appendChild(box);
  var live=document.createElement('div');live.className='u-sr';live.setAttribute('role','status');document.body.appendChild(live);
  var y0=null,dy=0,busy=false,pulling=false;
  function blocked(t){
    if(!(t instanceof Element))return true;
    if(t.closest('input,textarea,select,[contenteditable],.drawer,.tour-card,.bk-shield,.lock,[role=dialog]'))return true;
    if(doc.hasAttribute('data-locked'))return true;
    var d=document.getElementById('drawer');return !!(d&&!d.hidden);
  }
  function set(px,state){
    box.style.setProperty('--pull',px+'px');
    box.classList.toggle('show',px>4||state==='busy');
    box.classList.toggle('ready',px>=TRIGGER&&state!=='busy');
    box.classList.toggle('busy',state==='busy');
  }
  addEventListener('touchstart',function(e){
    if(busy||e.touches.length!==1||(window.scrollY||doc.scrollTop)>0||blocked(e.target)){y0=null;return}
    y0=e.touches[0].clientY;dy=0;pulling=false;
  },{passive:true});
  addEventListener('touchmove',function(e){
    if(y0===null)return;
    var d=e.touches[0].clientY-y0;
    if(d<=0||(window.scrollY||doc.scrollTop)>0){if(pulling)set(0);y0=null;pulling=false;return}
    if(d<10&&!pulling)return;                 /* a tap or a small wobble is not a pull */
    pulling=true;dy=Math.min(MAX,d*0.5);       /* it gets harder to pull the further you go */
    if(e.cancelable)e.preventDefault();
    set(dy);
  },{passive:false});
  function end(){
    if(y0===null||!pulling){y0=null;return}
    var go=dy>=TRIGGER;y0=null;pulling=false;
    if(!go){set(0);return}
    run();
  }
  addEventListener('touchend',end,{passive:true});
  addEventListener('touchcancel',function(){y0=null;if(pulling){pulling=false;set(0)}},{passive:true});
  function done(msg){busy=false;set(0);live.textContent=msg;if(window.bfToast)window.bfToast(msg)}
  function run(){
    busy=true;set(TRIGGER,'busy');live.textContent='Refreshing';
    var started=Date.now(),updated=false;
    function finish(){
      var wait=Math.max(0,500-(Date.now()-started));   /* keep the spinner up long enough to see */
      setTimeout(function(){
        if(updated){location.reload();return}
        try{if(window.bfRefresh)window.bfRefresh()}catch(_){}
        done('Up to date');
      },wait);
    }
    if(!('serviceWorker' in navigator)){finish();return}
    navigator.serviceWorker.getRegistration().then(function(reg){
      if(!reg){finish();return}
      var had=navigator.serviceWorker.controller;
      function onchange(){if(had)updated=true}
      navigator.serviceWorker.addEventListener('controllerchange',onchange,{once:true});
      return Promise.race([reg.update(),new Promise(function(r){setTimeout(r,4000)})]).then(function(){
        return new Promise(function(r){setTimeout(r,400)});   /* give a new version a moment to take over */
      }).then(finish);
    }).catch(finish);
  }
})();
