/* 小豆芽 · 热更新（Web 层，不涉及原生壳）：检查 hot.json → 下载文件 → 校验 SHA-256 → 存入 IndexedDB → 重载生效 */
(function () {
  'use strict';
  var XDY = window.XDY;
  if (!XDY) return;

  function parseVer(v) {
    return String(v || '0').replace(/^v/i, '').split('-')[0].split('.').map(function (n) { return parseInt(n, 10) || 0; });
  }
  function cmpVer(a, b) {
    var x = parseVer(a), y = parseVer(b);
    var len = Math.max(x.length, y.length);
    for (var i = 0; i < len; i++) {
      var d = (x[i] || 0) - (y[i] || 0);
      if (d) return d > 0 ? 1 : -1;
    }
    return 0;
  }
  function hex(buf) {
    var u = new Uint8Array(buf), out = '';
    for (var i = 0; i < u.length; i++) out += ('0' + u[i].toString(16)).slice(-2);
    return out;
  }
  function sha256(buf) {
    if (!window.crypto || !window.crypto.subtle || !window.crypto.subtle.digest) {
      return Promise.reject(new Error('crypto unavailable'));
    }
    return window.crypto.subtle.digest('SHA-256', buf).then(hex);
  }

  function currentInfo() {
    var hot = window.XDY_BOOT && window.XDY_BOOT.source === 'hot';
    return { version: window.XDY_VERSION || '0.0.0', source: hot ? 'hot' : 'apk', hot: hot };
  }

  function normBase(b) { return b.charAt(b.length - 1) === '/' ? b : b + '/'; }

  function fetchManifestFrom(base) {
    return new Promise(function (resolve, reject) {
      var done = false;
      var timer = setTimeout(function () { if (!done) { done = true; reject(new Error('timeout')); } }, 8000);
      fetch(base + 'hot.json?t=' + Date.now(), { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function (m) {
        if (!m || !m.version || !m.files) throw new Error('bad manifest');
        if (!done) { done = true; clearTimeout(timer); resolve({ base: base, manifest: m }); }
      }).catch(function (e) {
        if (!done) { done = true; clearTimeout(timer); reject(e); }
      });
    });
  }

  // 并行查询全部镜像，取版本号最高的清单（避免某个 CDN 缓存了旧 hot.json 遮住新版本）
  function fetchManifest() {
    var bases = (window.XDY_UPDATE_BASES || []).map(normBase);
    return Promise.all(bases.map(function (b) {
      return fetchManifestFrom(b).catch(function () { return null; });
    })).then(function (list) {
      var ok = list.filter(Boolean);
      if (!ok.length) throw new Error('no mirror reachable');
      ok.sort(function (a, b) { return cmpVer(b.manifest.version, a.manifest.version); });
      return { base: ok[0].base, manifest: ok[0].manifest, bases: bases };
    });
  }

  function downloadBundle(found, prev) {
    var m = found.manifest;
    var paths = Object.keys(m.files || {});
    if (!paths.length) return Promise.reject(new Error('empty manifest'));
    var bases = [found.base].concat((found.bases || []).filter(function (b) { return b !== found.base; }));
    var files = {}, shas = {}, idx = 0;
    var canReuse = !!(prev && prev.sha && prev.files);

    function fetchFile(p) {
      var i = 0;
      function tryNext() {
        if (i >= bases.length) return Promise.reject(new Error('all mirrors failed @' + p));
        var url = bases[i++] + 'v/' + m.version + '/' + p;
        return fetch(url, { cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error('HTTP ' + res.status + ' @' + p);
          return res.arrayBuffer();
        }).catch(function () { return tryNext(); });
      }
      return tryNext();
    }

    function step() {
      if (idx >= paths.length) {
        return Promise.resolve({
          version: m.version, note: m.note || '', publishedAt: m.publishedAt || '',
          installedAt: new Date().toISOString(), files: files, sha: shas
        });
      }
      var p = paths[idx++];
      var meta = m.files[p];
      if (!meta || !meta.sha256) return Promise.reject(new Error('missing sha256 @' + p));
      // 与当前已安装热更包中同路径文件哈希一致时，直接复用本地内容，不重复下载
      if (canReuse && prev.sha[p] === meta.sha256 && typeof prev.files[p] === 'string') {
        files[p] = prev.files[p]; shas[p] = meta.sha256;
        return step();
      }
      return fetchFile(p).then(function (buf) {
        return sha256(buf).then(function (h) {
          if (h !== meta.sha256) throw new Error('checksum mismatch @' + p);
          files[p] = new TextDecoder('utf-8').decode(buf);
          shas[p] = h;
          return step();
        });
      });
    }
    return step();
  }

  function failedVersion() {
    try { return localStorage.getItem('xiaodoya:v3:hotfail') || ''; } catch (e) { return ''; }
  }
  function clearFail() {
    try { localStorage.removeItem('xiaodoya:v3:hotfail'); } catch (e) {}
  }

  var busy = false;

  function check(opts) {
    opts = opts || {};
    if (busy) return Promise.resolve({ status: 'busy' });
    busy = true;
    var cur = currentInfo();
    return fetchManifest().then(function (found) {
      var m = found.manifest;
      // 先比较版本：当前版本已不低于线上版本时直接视为最新，清掉旧的失败标记（如 APK 升级后遗留）
      if (cmpVer(m.version, cur.version) <= 0) {
        clearFail();
        if (opts.manual) XDY.toast('已经是最新版本 v' + cur.version);
        return { status: 'latest', version: cur.version };
      }
      if (m.version === failedVersion()) {
        if (opts.manual) XDY.toast('v' + m.version + ' 更新包异常，已跳过');
        return { status: 'skipped', version: m.version };
      }
      if (opts.manual) XDY.toast('发现新版本 v' + m.version + '，正在下载…');
      var prevP = (window.XDY_HOT && window.XDY_HOT.get) ? window.XDY_HOT.get().catch(function () { return null; }) : Promise.resolve(null);
      return prevP.then(function (prev) { return downloadBundle(found, prev); }).then(function (rec) {
        if (!window.XDY_HOT) throw new Error('hot store unavailable');
        return window.XDY_HOT.put(rec).then(function () {
          XDY.log('hot_downloaded', { from: cur.version, to: rec.version });
          var route = (XDY.view && XDY.view.name) || '';
          // 练习中/建档填写中不打断，下次启动生效；其余页面直接重载
          var canReload = route !== 'practice' && route !== 'onboarding';
          if (canReload) {
            if (opts.manual) XDY.toast('已下载 v' + rec.version + '，马上生效…');
            setTimeout(function () { location.reload(); }, opts.manual ? 700 : 1300);
          } else if (opts.manual) {
            XDY.toast('已下载 v' + rec.version + '，下次打开自动生效');
          }
          return { status: 'updated', version: rec.version };
        });
      });
    }).catch(function (e) {
      XDY.log('hot_fail', { msg: (e && e.message) || String(e) });
      if (opts.manual) XDY.toast('检查更新失败，检查网络后再试');
      return { status: 'error', error: (e && e.message) || String(e) };
    }).then(function (r) { busy = false; return r; }, function (e) { busy = false; if (opts.manual) XDY.toast('更新失败'); return { status: 'error' }; });
  }

  function autoCheck() {
    setTimeout(function () {
      if (navigator.onLine === false) return;
      check({ manual: false }).catch(function () {});
    }, 1800);
  }

  XDY.updater = { compare: cmpVer, info: currentInfo, check: check, autoCheck: autoCheck };
})();
