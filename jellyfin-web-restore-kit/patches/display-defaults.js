<script id="codex-display-defaults-patch">
(function(){
  var defaults={libraryPageSize:'0'};
  function applyDefaults(force){try{Object.keys(defaults).forEach(function(key){var value=localStorage.getItem(key);if(force||value===null||value==='')localStorage.setItem(key,defaults[key]);});}catch(e){}}
  function protectStorageMethod(name){try{var proto=Storage&&Storage.prototype;if(!proto||!proto[name]||proto['codex_'+name])return;var original=proto[name];Object.defineProperty(proto,'codex_'+name,{value:original});proto[name]=function(){var result=original.apply(this,arguments);setTimeout(function(){applyDefaults(false);},0);return result;};}catch(e){}}
  applyDefaults(false);
  protectStorageMethod('removeItem');
  protectStorageMethod('clear');
  window.addEventListener('storage',function(){applyDefaults(false);});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState!=='hidden')applyDefaults(false);});
})();
</script>

