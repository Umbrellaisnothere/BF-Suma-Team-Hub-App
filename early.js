/* Runs before the page is drawn, so the saved text size, contrast and theme (and the lock screen) are in place
   from the first frame. It only sets attributes on <html>; styles.css does the rest. */
(function(){
  var h=document.documentElement;
  function g(k){try{return localStorage.getItem(k)}catch(e){return null}}
  try{
    var d=JSON.parse(g('bfsuma-display')||'null')||{};
    if(d.size==='comfy'||d.size==='large')h.setAttribute('data-size',d.size);
    var hc=typeof d.contrast==='boolean'?d.contrast:false;
    if(typeof d.contrast!=='boolean'){try{hc=matchMedia('(prefers-contrast: more)').matches}catch(e){}}
    if(hc)h.setAttribute('data-contrast','high');
    if(d.theme==='light'||d.theme==='dark')h.setAttribute('data-theme',d.theme);
  }catch(e){}
  if(g('bfsuma-lock'))h.setAttribute('data-locked','');   /* hides the app until lock.js has checked the PIN */
})();
