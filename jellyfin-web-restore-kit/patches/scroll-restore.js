<script id="codex-scroll-restore-patch">
(function(){
  var prefix='codex:jellyfin-scroll:';
  var saveTimer=0;
  var restoreUntil=0;
  var muteSaveUntil=0;
  var userActiveUntil=0;
  function key(){return prefix+location.pathname+location.search+location.hash;}
  function uniq(list){var out=[];list.forEach(function(x){if(x&&out.indexOf(x)<0)out.push(x);});return out;}
  function candidates(){
    var q='.mainAnimatedPage,.page,.libraryPage,.scrollFrameY,.skinBody,main';
    return uniq([document.scrollingElement,document.documentElement,document.body].concat(Array.prototype.slice.call(document.querySelectorAll(q)))).filter(function(el){try{return el&&el.scrollHeight>el.clientHeight+80;}catch(e){return false;}});
  }
  function topOf(el){try{return el===document.body||el===document.documentElement?Math.max(document.documentElement.scrollTop||0,document.body.scrollTop||0):el.scrollTop||0;}catch(e){return 0;}}
  function maxTop(el){try{return Math.max(0,(el.scrollHeight||0)-(el.clientHeight||0));}catch(e){return 0;}}
  function setTop(el,y){try{var v=Math.min(Math.max(0,y),maxTop(el));if(el===document.body||el===document.documentElement){document.documentElement.scrollTop=v;document.body.scrollTop=v;window.scrollTo(window.scrollX||0,v);}else el.scrollTop=v;}catch(e){}}
  function currentTop(){var y=window.pageYOffset||0;candidates().forEach(function(el){y=Math.max(y,topOf(el));});return y;}
  function saveNow(){if(Date.now()<muteSaveUntil)return;try{sessionStorage.setItem(key(),String(Math.round(currentTop())));}catch(e){}}
  function saveSoon(){clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,120);}
  function savedTop(){try{var y=parseInt(sessionStorage.getItem(key())||'0',10);return isFinite(y)?y:0;}catch(e){return 0;}}
  function restoreOnce(){var y=savedTop();if(y<30)return;if(Date.now()<userActiveUntil)return;if(currentTop()>80)return;var list=candidates();if(!list.length)return;muteSaveUntil=Date.now()+350;list.forEach(function(el){setTop(el,y);});}
  function restoreLoop(){restoreOnce();if(Date.now()<restoreUntil)setTimeout(restoreLoop,250);}
  function beginRestore(){restoreUntil=Date.now()+5000;setTimeout(restoreLoop,60);setTimeout(restoreLoop,350);setTimeout(restoreLoop,1000);}
  document.addEventListener('scroll',saveSoon,true);
  ['wheel','touchstart','touchmove','pointerdown','keydown'].forEach(function(type){document.addEventListener(type,function(){userActiveUntil=Date.now()+1200;},true);});
  window.addEventListener('beforeunload',saveNow);
  window.addEventListener('pagehide',saveNow);
  window.addEventListener('hashchange',beginRestore);
  window.addEventListener('popstate',beginRestore);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveNow();else beginRestore();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',beginRestore);else beginRestore();
})();
</script>

