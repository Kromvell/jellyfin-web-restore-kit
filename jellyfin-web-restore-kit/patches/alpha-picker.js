<script id="codex-jellyfin-ui-revival">
(function () {
  'use strict';

  var ru = '\u0410\u0411\u0412\u0413\u0414\u0415\u0401\u0416\u0417\u0418\u0419\u041a\u041b\u041c\u041d\u041e\u041f\u0420\u0421\u0422\u0423\u0424\u0425\u0426\u0427\u0428\u0429\u042a\u042b\u042c\u042d\u042e\u042f'.split('');
  var en = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  var cache = {};

  function routeParam(name) {
    var match = location.href.match(new RegExp('[?&]' + name + '=([^&#]+)', 'i'));
    return match ? decodeURIComponent(match[1].replace(/\+/g, ' ')) : '';
  }

  function includeTypes() {
    var href = location.href.toLowerCase();
    if (href.indexOf('/tv') >= 0 || href.indexOf('series') >= 0 || href.indexOf('show') >= 0) return 'Series';
    if (href.indexOf('movie') >= 0 || href.indexOf('film') >= 0) return 'Movie';
    return 'Movie,Series';
  }

  function cacheKey() {
    return [routeParam('topParentId') || routeParam('parentId') || '', includeTypes()].join('|');
  }

  function withoutSortPrefix(value) {
    var text = (value || '').trim();
    var lower = text.toLocaleLowerCase('ru');
    if (lower.indexOf('\u0430\u0430 ') === 0 || lower.indexOf('\u044f\u044f ') === 0) return text.slice(3).trim();
    if (lower.indexOf('\u044f\u044f\u044f ') === 0) return text.slice(4).trim();
    return text;
  }

  function letter(item) {
    var text = (item.Name || '').trim();
    if (!text) text = withoutSortPrefix(item.SortName || '');
    var first = (text.charAt(0) || '').toLocaleUpperCase('ru');
    if (!first) return '';
    if (/[0-9]/.test(first)) return '#';
    if (ru.indexOf(first) >= 0 || en.indexOf(first) >= 0) return first;
    return '';
  }

  function loadAvailable(fallbackSet) {
    var key = cacheKey();
    if (cache[key]) return cache[key];
    cache[key] = new Promise(function (resolve) {
      try {
        if (!window.ApiClient || !ApiClient.getItems || !ApiClient.getCurrentUserId) {
          resolve(fallbackSet);
          return;
        }
        var pageSize = 100;
        var query = {
          UserId: ApiClient.getCurrentUserId(), Recursive: true,
          IncludeItemTypes: includeTypes(), Fields: 'Name,SortName',
          Limit: pageSize, StartIndex: 0, EnableTotalRecordCount: true,
          EnableUserData: false
        };
        var parent = routeParam('topParentId') || routeParam('parentId');
        if (parent) query.ParentId = parent;
        var set = {};
        var seen = 0;
        function fetchPage() {
          ApiClient.getItems(null, query).then(function (result) {
            var items = result.Items || result.items || [];
            items.forEach(function (item) {
              var value = letter(item);
              if (value) set[value] = true;
            });
            seen += items.length;
            var total = Number(result.TotalRecordCount != null ? result.TotalRecordCount : result.totalRecordCount);
            var moreAvailable = isFinite(total) ? seen < total : items.length >= pageSize;
            if (items.length && moreAvailable) {
              query.StartIndex = seen;
              fetchPage();
            } else {
              resolve(set);
            }
          }).catch(function () { resolve(fallbackSet); });
        }
        fetchPage();
      } catch (_) {
        resolve(fallbackSet);
      }
    });
    return cache[key];
  }

  function findPickers() {
    var found = [];
    Array.prototype.slice.call(document.querySelectorAll('.alphaPicker-fixed-right')).forEach(function (box) {
      var group = box.matches('.MuiToggleButtonGroup-root') ? box : box.querySelector('.MuiToggleButtonGroup-root');
      if (!group || !group.querySelector('button')) return;
      var count = group.querySelectorAll('button').length;
      if (count < 20 || count > 70) return;
      var host = box.matches('.alphaPicker-fixed-right') ? box : group;
      if (found.indexOf(host) < 0) found.push(host);
    });
    return found;
  }

  function nativeValues(host) {
    var buttons = host.querySelectorAll('.MuiToggleButtonGroup-root button,button');
    var set = {};
    Array.prototype.forEach.call(buttons, function (node) {
      var value = (node.getAttribute('value') || node.getAttribute('data-value') || node.textContent || '').trim().toLocaleUpperCase('ru');
      if (value) set[value] = true;
    });
    return set;
  }

  function apply(host, set) {
    if (!host.isConnected) return;
    Array.prototype.forEach.call(host.querySelectorAll('.MuiToggleButtonGroup-root button,button'), function (node) {
      var value = (node.getAttribute('value') || node.getAttribute('data-value') || node.textContent || '').trim().toLocaleUpperCase('ru');
      if (value === '#' || ru.indexOf(value) >= 0 || en.indexOf(value) >= 0) {
        node.classList.toggle('codex-alpha-letter-hidden', !set[value]);
      }
    });
    host.dataset.codexUiReady = '1';
  }

  function patch(host) {
    var key = cacheKey();
    if (host.dataset.codexUiKey === key && host.dataset.codexUiReady === '1') return;
    host.dataset.codexUiKey = key;
    host.dataset.codexUiReady = '0';
    loadAvailable(nativeValues(host)).then(function (set) {
      if (host.isConnected && host.dataset.codexUiKey === key) apply(host, set);
    });
  }

  var pending = false;
  function scan() {
    pending = false;
    findPickers().forEach(patch);
  }
  function schedule() {
    if (pending) return;
    pending = true;
    setTimeout(scan, 100);
  }

  function clearSavedAlphabet() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        var raw = key && localStorage.getItem(key);
        if (!raw) continue;
        try {
          var settings = JSON.parse(raw);
          if (settings && typeof settings === 'object' && !Array.isArray(settings) &&
              Object.prototype.hasOwnProperty.call(settings, 'Alphabet')) {
            delete settings.Alphabet;
            localStorage.setItem(key, JSON.stringify(settings));
          }
        } catch (_) {}
      }
    } catch (_) {}
  }

  function clearSelectedAlphabet() {
    Array.prototype.slice.call(document.querySelectorAll(
      '.alphaPicker-fixed-right button.Mui-selected,' +
      '.alphaPicker-fixed-right button[aria-pressed="true"]'
    )).forEach(function (button) {
      button.click();
    });
  }

  var lastRoute = location.pathname + location.search + location.hash;
  function onRouteChange() {
    var route = location.pathname + location.search + location.hash;
    if (route !== lastRoute) {
      lastRoute = route;
      clearSelectedAlphabet();
      clearSavedAlphabet();
      // React may persist the last render while it is unmounting the old view.
      setTimeout(clearSavedAlphabet, 0);
    }
    schedule();
  }

  // Jellyfin stores Alphabet alongside durable library view preferences in
  // localStorage. Keep the letter transient while preserving all other settings.
  clearSavedAlphabet();
  ['pushState', 'replaceState'].forEach(function (method) {
    var original = history[method];
    if (typeof original !== 'function') return;
    try {
      history[method] = function () {
        var result = original.apply(this, arguments);
        onRouteChange();
        return result;
      };
    } catch (_) {}
  });

  document.addEventListener('DOMContentLoaded', schedule);
  window.addEventListener('hashchange', onRouteChange);
  window.addEventListener('popstate', onRouteChange);
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  schedule();
}());
</script>
