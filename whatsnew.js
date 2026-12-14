/* WHAT'S NEW: a "New" button beside the ? button, a dot while there is something unread, and a pop-up once per update.
   To announce a future update, add one entry at the TOP of LOG with the next number. Nothing else needs changing. */
(function(){'use strict';
var LOG=[
 {n:150,ver:'1.5',items:[
  {t:'Caption library',d:'Save captions, star them, search them, and copy one to post on your WhatsApp Status. Captions you use are saved automatically.',go:'posts',at:'cap-panel'}]},
 {n:140,ver:'1.4',items:[
  {t:'Choose where backups are saved',d:'Pick Google Drive or any folder through Android’s own Save window. Later backups update the same file.',go:'settings'},
  {t:'Knows when the app is installed',d:'Settings now tells you clearly if this is the installed app or just a web page.',go:'settings'}]},
 {n:130,ver:'1.3',items:[
  {t:'Bigger text and high contrast',d:'Choose standard, comfortable or large text, and a high-contrast look that is easier to read.',go:'settings'},
  {t:'App lock',d:'Protect the app with a PIN, fingerprint or face. It locks itself after a short time away.',go:'settings'}]}
];
var KEY='bfsuma-whatsnew',h=document.documentElement;
function load(){try{var r=JSON.parse(localStorage.getItem(KEY));if(r&&typeof r==='object')return{seen:+r.seen||0,popped:+r.popped||0}}catch(e){}return null}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(e){}}
var LATEST=LOG[0].n,st=load();
if(!st){   /* first ever run of this feature: a brand-new user has nothing "new"; someone who already uses the app sees what they missed */
  var old=false;try{old=!!localStorage.getItem('bfsuma-tour-v1')}catch(e){}
  st=old?{seen:0,popped:0}:{seen:LATEST,popped:LATEST};save(st)}
function unseen(){return LOG.filter(function(e){return e.n>st.seen})}
var btn=document.getElementById('new-btn');
function paint(){if(!btn)return;var u=unseen().length>0;btn.classList.toggle('has-new',u);btn.setAttribute('aria-label',u?'What’s new, there are new things to see':'What’s new')}
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function goTo(tab,at){var b=document.querySelector('#tabs button[data-tab="'+tab+'"]');if(b)b.click();if(at)setTimeout(function(){var x=document.getElementById(at);if(x)try{x.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){x.scrollIntoView()}},250)}
function show(fromButton){
  if(document.getElementById('whatsnew'))return;
  var fresh=unseen(),shownFresh=fresh.length>0,list=[LOG[0]],opener=fromButton?btn:null;
  var root=el('div','asktour');root.id='whatsnew';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','wn-t');
  var card=el('div','asktour-card wn-card');
  card.appendChild(el('h2',null,shownFresh?'What’s new':'You are up to date')).id='wn-t';
  if(!shownFresh)card.appendChild(el('p','note','Nothing new since you last looked. This is the latest update.'));else if(fresh.length>1)card.appendChild(el('p','note','Latest update first. Earlier ones you have not seen are below.'));
  function addItems(box,entries){entries.forEach(function(e){e.items.forEach(function(it){
    var row=el('div','wn-item');row.appendChild(el('b',null,it.t));row.appendChild(el('p','note',it.d));
    var g=el('button','btn small ghost','Show me');g.type='button';g.addEventListener('click',function(){close();goTo(it.go,it.at)});row.appendChild(g);box.appendChild(row)})})}
  var box=el('div','wn-list');addItems(box,list);card.appendChild(box);
  if(LOG.length>1){var det=el('details','wn-old');det.appendChild(el('summary',null,'Earlier updates'));var ob=el('div','wn-list');addItems(ob,LOG.filter(function(e){return list.indexOf(e)<0}));det.appendChild(ob);card.appendChild(det)}
  var ok=el('button','btn','Got it');ok.type='button';card.appendChild(ok);
  function close(){document.removeEventListener('keydown',key,true);root.remove();if(opener)try{opener.focus()}catch(e){}}
  function key(e){if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}}
  ok.addEventListener('click',close);root.addEventListener('click',function(e){if(e.target===root)close()});
  document.addEventListener('keydown',key,true);root.appendChild(card);document.body.appendChild(root);card.tabIndex=-1;card.focus();
  st.popped=LATEST;if(fromButton)st.seen=LATEST;save(st);paint()}
if(btn)btn.addEventListener('click',function(){show(true)});
paint();
/* The pop-up appears once per update, only when nothing else is asking for attention (text-size question, lock, tour). */
function busy(){return h.hasAttribute('data-comfort')||h.hasAttribute('data-locked')||document.getElementById('asktour')||document.getElementById('lock')||document.querySelector('.tour-card:not([hidden])')||!document.getElementById('drawer').hidden}
var tries=0;(function wait(){
  if(st.popped>=LATEST||tries++>40)return;
  var tourDone=false;try{tourDone=!!localStorage.getItem('bfsuma-tour-v1')}catch(e){}
  if(!busy()&&tourDone&&!document.getElementById('whatsnew'))return setTimeout(function(){if(!busy())show(false);else setTimeout(wait,1000)},1200);
  setTimeout(wait,1000)})();
})();
