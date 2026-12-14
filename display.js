/* TEXT SIZE, CONTRAST AND THEME. Three size presets (each also makes buttons and spacing roomier), a high-contrast
   switch and a light/dark choice. Saved on this device only. early.js applies them before the page is drawn. */
(function(){
  'use strict';
  var KEY='bfsuma-display',TOUR_KEY='bfsuma-tour-v1',h=document.documentElement;
  var SIZES=[['std','Standard'],['comfy','Comfortable'],['large','Large print']];
  var THEMES=[['auto','Match my phone'],['light','Light'],['dark','Dark']];
  function raw(){try{return localStorage.getItem(KEY)}catch(e){return null}}
  function load(){try{var d=JSON.parse(raw()||'null');return d&&typeof d==='object'?d:{}}catch(e){return {}}}
  function save(d){try{localStorage.setItem(KEY,JSON.stringify(d))}catch(e){}}
  function cur(){var d=load();return{size:d.size==='comfy'||d.size==='large'?d.size:'std',contrast:typeof d.contrast==='boolean'?d.contrast:null,theme:d.theme==='light'||d.theme==='dark'?d.theme:'auto'}}
  function phoneWantsContrast(){try{return matchMedia('(prefers-contrast: more)').matches}catch(e){return false}}
  function contrastOn(c){return c.contrast===null?phoneWantsContrast():c.contrast}
  var metas=[].slice.call(document.querySelectorAll('meta[name="theme-color"]')),orig=metas.map(function(m){return m.getAttribute('content')});
  function apply(){
    var c=cur();
    c.size==='std'?h.removeAttribute('data-size'):h.setAttribute('data-size',c.size);
    contrastOn(c)?h.setAttribute('data-contrast','high'):h.removeAttribute('data-contrast');
    c.theme==='auto'?h.removeAttribute('data-theme'):h.setAttribute('data-theme',c.theme);
    /* keep the phone's status bar the same colour as the app when the person picks a theme */
    var bg={light:contrastOn(c)?'#ffffff':'#f6f8f4',dark:contrastOn(c)?'#000000':'#0f1713'}[c.theme];
    metas.forEach(function(m,i){m.setAttribute('content',bg||orig[i])});
  }
  function set(p){var d=load();Object.keys(p).forEach(function(k){d[k]=p[k]});save(d);apply();sync()}
  function sync(){
    var c=cur(),root=document.getElementById('disp-panel');if(!root)return;
    [].forEach.call(root.querySelectorAll('[data-disp][role=radio]'),function(b){
      var on=(b.dataset.disp==='size'&&b.dataset.v===c.size)||(b.dataset.disp==='theme'&&b.dataset.v===c.theme);
      b.setAttribute('aria-checked',on?'true':'false')});
    var cb=root.querySelector('input[data-disp=contrast]');if(cb)cb.checked=contrastOn(c);
  }
  function opts(kind,list,sel,cls){
    return list.map(function(o){return '<button type="button" role="radio" class="disp-opt'+(cls?' pv-'+o[0]:'')+'" data-disp="'+kind+'" data-v="'+o[0]+'" aria-checked="'+(o[0]===sel?'true':'false')+'">'+(cls?'<b>Aa</b>':'')+'<span>'+o[1]+'</span></button>'}).join('');
  }
  function panelHtml(){
    var c=cur();
    return '<div class="panel" id="disp-panel"><h2>Display</h2>'+
      '<div class="note u-margin-bottom-10px">Choose what is comfortable to read. Changes happen straight away and stay on this phone.</div>'+
      '<h3 class="disp-h" id="disp-h-size">Text size</h3><div class="disp-opts" role="radiogroup" aria-labelledby="disp-h-size">'+opts('size',SIZES,c.size,true)+'</div>'+
      '<label class="check disp-check"><input type="checkbox" data-disp="contrast"'+(contrastOn(c)?' checked':'')+'><span>High contrast<br><small class="note">Darker text, stronger borders and clearer colours.</small></span></label>'+
      '<h3 class="disp-h" id="disp-h-theme">Light or dark</h3><div class="disp-opts row3" role="radiogroup" aria-labelledby="disp-h-theme">'+opts('theme',THEMES,c.theme,false)+'</div></div>';
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-disp][role=radio]');if(!b)return;
    var k=b.dataset.disp;if(k==='size'||k==='theme'){var p={};p[k]=b.dataset.v;set(p)}
  });
  document.addEventListener('change',function(e){var t=e.target;if(t&&t.matches&&t.matches('input[data-disp=contrast]'))set({contrast:!!t.checked})});

  /* FIRST RUN: a brand-new device is asked once, before the tour, whether the text is comfortable. */
  function comfort(){
    h.setAttribute('data-comfort','');   /* help.js waits for this to go before it starts the tour */
    var root=document.createElement('div');root.className='lock comfort';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Choose text size');
    var card=document.createElement('div');card.className='lock-card comfort-card';
    var t=document.createElement('h2');t.textContent='Is this comfortable to read?';
    var p=document.createElement('p');p.className='note';p.textContent='Pick the one you like. You can change it later in Settings.';
    var box=document.createElement('div');box.className='disp-opts';box.setAttribute('role','radiogroup');box.setAttribute('aria-label','Text size');
    SIZES.forEach(function(o){
      var b=document.createElement('button');b.type='button';b.setAttribute('role','radio');b.className='disp-opt pv-'+o[0];b.dataset.v=o[0];
      b.setAttribute('aria-checked',o[0]==='std'?'true':'false');
      var a=document.createElement('b');a.textContent='Aa';var s=document.createElement('span');s.textContent=o[1];b.appendChild(a);b.appendChild(s);
      b.addEventListener('click',function(){
        [].forEach.call(box.children,function(x){x.setAttribute('aria-checked',x===b?'true':'false')});
        var d=load();d.size=o[0];save(d);apply();
      });
      box.appendChild(b);
    });
    var go=document.createElement('button');go.type='button';go.className='btn';go.textContent='Continue';
    go.addEventListener('click',function(){var d=load();if(!d.size)d.size='std';save(d);root.remove();h.removeAttribute('data-comfort')});
    card.appendChild(t);card.appendChild(p);card.appendChild(box);card.appendChild(go);root.appendChild(card);document.body.appendChild(root);go.focus();
  }
  function init(){
    apply();
    var tourSeen=null,lock=null;try{tourSeen=localStorage.getItem(TOUR_KEY);lock=localStorage.getItem('bfsuma-lock')}catch(e){}
    if(raw()===null&&!tourSeen&&!lock)comfort();
  }
  window.bfDisplay=Object.freeze({panelHtml:panelHtml,get:cur});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
