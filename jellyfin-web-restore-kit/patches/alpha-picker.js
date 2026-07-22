<script id="codex-alpha-picker-patch">
(function(){
  var ru='\u0410\u0411\u0412\u0413\u0414\u0415\u0401\u0416\u0417\u0418\u0419\u041a\u041b\u041c\u041d\u041e\u041f\u0420\u0421\u0422\u0423\u0424\u0425\u0426\u0427\u0428\u0429\u042a\u042b\u042c\u042d\u042e\u042f'.split('');
  var en='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var cache={};
  function esc(s){return String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');}
  function btn(value,label,vertical){return '<button data-value="'+esc(value)+'" class="alphaPickerButton'+(vertical?' alphaPickerButton-vertical':'')+'">'+esc(label)+'</button>';}
  function row(items,vertical){return '<div class="alphaPickerRow'+(vertical?' alphaPickerRow-vertical':'')+'">'+items.join('')+'</div>';}
  function routeParam(name){var m=location.href.match(new RegExp('[?&]'+name+'=([^&#]+)','i'));return m?decodeURIComponent(m[1].replace(/\+/g,' ')):'';}
  function includeTypes(){var h=location.href.toLowerCase();if(h.indexOf('tv')>=0||h.indexOf('series')>=0||h.indexOf('show')>=0)return 'Series';if(h.indexOf('movie')>=0||h.indexOf('film')>=0)return 'Movie';return 'Movie,Series';}
  function cacheKey(){return [routeParam('topParentId')||routeParam('parentId')||'',includeTypes()].join('|');}
  function stripPrefix(s){var x=(s||'').trim();var l=x.toLocaleLowerCase('ru');if(l.indexOf('\u0430\u0430 ')===0||l.indexOf('\u044f\u044f ')===0)return x.slice(3).trim();if(l.indexOf('\u044f\u044f\u044f ')===0)return x.slice(4).trim();return x;}
  function letter(item){var s=stripPrefix(item.SortName||item.Name||'');var ch=(s.charAt(0)||'').toLocaleUpperCase('ru');if(!ch)return '';if(/[0-9]/.test(ch))return '#';if(ru.indexOf(ch)>=0)return ch;if(en.indexOf(ch)>=0)return ch;return '';}
  function fullSet(){var set={'#':true};ru.concat(en).forEach(function(x){set[x]=true;});return set;}
  function render(p,set){var vertical=p.classList.contains('alphaPicker-vertical');var left=[];if(set['#'])left.push(btn('#','#',vertical));ru.forEach(function(x){if(set[x])left.push(btn('\u0410\u0410 '+x,x,vertical));});var right=[];en.forEach(function(x){if(set[x])right.push(btn('\u042f\u042f '+x,x,vertical));});p.innerHTML=row(left,vertical)+row(right,vertical);}
  function loadAvailable(){var key=cacheKey();if(cache[key])return cache[key];cache[key]=new Promise(function(resolve){
    try{
      if(!window.ApiClient||!ApiClient.getItems||!ApiClient.getCurrentUserId){resolve(fullSet());return;}
      var q={Recursive:true,IncludeItemTypes:includeTypes(),Fields:'SortName',Limit:100000};
      var parent=routeParam('topParentId')||routeParam('parentId');if(parent)q.ParentId=parent;
      ApiClient.getItems(ApiClient.getCurrentUserId(),q).then(function(r){var set={};(r.Items||[]).forEach(function(item){var x=letter(item);if(x)set[x]=true;});resolve(set);}).catch(function(){resolve(fullSet());});
    }catch(e){resolve(fullSet());}
  });return cache[key];}
  function isTargetPicker(p){
    if(!p)return false;
    if(p.querySelector('[data-value="backspace"], .space_bar'))return false;
    return p.classList.contains('alphaPicker-vertical')||p.classList.contains('alphabetPicker-right')||p.classList.contains('alphaPicker-fixed-right');
  }
  function patchPicker(p){
    if(!isTargetPicker(p))return;
    var key=cacheKey();
    if(p.dataset.codexAlphaPatched==='3'&&p.dataset.codexAlphaKey===key)return;
    render(p,fullSet());
    p.dataset.codexAlphaPatched='3';p.dataset.codexAlphaKey=key;
    loadAvailable().then(function(set){if(p&&p.isConnected&&p.dataset.codexAlphaKey===key)render(p,set);});
  }
  var scanPending=false;
  function scan(){scanPending=false;document.querySelectorAll('.alphaPicker').forEach(patchPicker);}
  function scheduleScan(delay){if(scanPending)return;scanPending=true;setTimeout(function(){(window.requestAnimationFrame||setTimeout)(scan,0);},delay||80);}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){scheduleScan(0);});else scheduleScan(0);
  new MutationObserver(function(){scheduleScan(120);}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  window.addEventListener('hashchange',function(){scheduleScan(80);});
})();
</script>

