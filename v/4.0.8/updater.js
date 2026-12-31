/* 小豆芽 · 热更新（Web 层，不涉及原生壳）：检查 hot.json → 下载文件 → 校验 SHA-256 → 存入 IndexedDB → 重载生效 */
(function () {
  'use strict';
  var XDY = window.XDY;
  if (!XDY) return;

  var LAST_KEY = 'xiaodoya:v3:hotlast';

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

  function downloadBundle(found, prev, onProgress) {
    var m = found.manifest;
    var paths = Object.keys(m.files || {});
    if (!paths.length) return Promise.reject(new Error('empty manifest'));
    var bases = [found.base].concat((found.bases || []).filter(function (b) { return b !== found.base; }));
    var files = {}, shas = {}, idx = 0;
    var total = paths.length;
    var canReuse = !!(prev && prev.sha && prev.files);
    // 进度按字节加权（清单里每个文件都有 size；缺失时退化为按文件数）
    var weights = {}, totalW = 0, doneW = 0, bytesMode = true;
    paths.forEach(function (p) { var f = m.files[p]; if (!f || typeof f.size !== 'number' || !(f.size > 0)) bytesMode = false; });
    paths.forEach(function (p) { var w = bytesMode ? m.files[p].size : 1; weights[p] = w; totalW += w; });

    function report() { if (onProgress) onProgress(doneW, totalW); }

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

    report();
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
        doneW += weights[p];
        report();
        return step();
      }
      return fetchFile(p).then(function (buf) {
        return sha256(buf).then(function (h) {
          if (h !== meta.sha256) throw new Error('checksum mismatch @' + p);
          files[p] = new TextDecoder('utf-8').decode(buf);
          shas[p] = h;
          doneW += weights[p];
          report();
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

  /* ---- 更新进度弹窗（锁定，不可误触关闭；带进度条与结果反馈） ---- */
  var uiActive = false;

  function uiOpen(title) {
    if (!XDY.sheet) return;
    XDY.sheet({
      title: title,
      locked: true,
      html: "<div class='upd-body'>" +
        "<div class='upd-ver' id='upd-ver'></div>" +
        "<div class='upd-track' id='upd-track' role='progressbar' aria-valuemin='0' aria-valuemax='100' aria-valuenow='0'><div class='upd-fill' id='upd-fill'></div></div>" +
        "<div class='upd-msg' id='upd-msg' aria-live='polite'></div>" +
        "<div class='row upd-actions' id='upd-actions'></div>" +
        '</div>',
      onAction: function (act) {
        if (act === 'upd-close') { XDY.closeSheet(); uiActive = false; return; }
        if (act === 'upd-retry') { XDY.closeSheet(); uiActive = false; check({ manual: true }); return; }
        if (act === 'upd-reload') { location.reload(); }
      }
    });
    uiActive = true;
  }

  function uiSet(opts) {
    if (!uiActive) return;
    var box = document.getElementById('sheet');
    if (!box) return;
    if (opts.title) {
      var t = box.querySelector('.sheet-title');
      if (t) t.textContent = opts.title;
    }
    var ver = document.getElementById('upd-ver');
    var fill = document.getElementById('upd-fill');
    var track = document.getElementById('upd-track');
    var msg = document.getElementById('upd-msg');
    var actions = document.getElementById('upd-actions');
    if (ver && opts.ver !== undefined) ver.textContent = opts.ver;
    if (fill && opts.pct !== undefined) {
      var pct = Math.max(0, Math.min(100, opts.pct));
      fill.style.width = pct + '%';
      fill.className = 'upd-fill' + (opts.tone ? ' ' + opts.tone : '');
      if (track) track.setAttribute('aria-valuenow', String(Math.round(pct)));
    }
    if (msg && opts.msg !== undefined) msg.textContent = opts.msg;
    if (actions && opts.actions !== undefined) actions.innerHTML = opts.actions;
  }

  var RESULT_RETRY = '<button class="badge" data-act="upd-close">关闭</button>' +
    '<button class="badge soon" data-act="upd-retry">重试</button>';

  function uiError(msg) {
    uiSet({ title: '更新失败', ver: '', pct: 100, tone: 'error', msg: msg || '未能完成更新，请检查网络后重试', actions: RESULT_RETRY });
  }

  /* ---- 更新成功重载后提示一次 ---- */
  function showPostUpdate() {
    var raw = null;
    try { raw = localStorage.getItem(LAST_KEY); } catch (e) { return; }
    if (!raw) return;
    var rec = null;
    try { rec = JSON.parse(raw); } catch (e) { rec = null; }
    if (!rec || !rec.version) { try { localStorage.removeItem(LAST_KEY); } catch (e) {} return; }
    setTimeout(function () {
      var boot = window.XDY_BOOT || {};
      try { localStorage.removeItem(LAST_KEY); } catch (e) {}
      if (boot.source === 'hot' && boot.activeVersion === rec.version && window.__XDY_READY && XDY.toast) {
        XDY.toast('已更新到 v' + rec.version);
      }
    }, 3000);
  }
  showPostUpdate();

  var busy = false;

  function check(opts) {
    opts = opts || {};
    if (busy) {
      if (opts.manual && !uiActive) XDY.toast('正在检查更新，请稍候');
      return Promise.resolve({ status: 'busy' });
    }
    busy = true;
    var cur = currentInfo();
    if (opts.manual) {
      if (!uiActive) uiOpen('检查更新');
      uiSet({ title: '检查更新', ver: '当前 v' + cur.version, pct: 0, tone: '', msg: '正在检查新版本…', actions: '' });
    }
    return fetchManifest().then(function (found) {
      var m = found.manifest;
      // 先比较版本：当前版本已不低于线上版本时直接视为最新，清掉旧的失败标记（如 APK 升级后遗留）
      if (cmpVer(m.version, cur.version) <= 0) {
        clearFail();
        if (uiActive) {
          uiSet({ title: '已是最新版本', ver: '当前 v' + cur.version, pct: 100, tone: 'done', msg: '已检查，无需更新', actions: '<button class="badge done" data-act="upd-close">知道了</button>' });
        }
        return { status: 'latest', version: cur.version };
      }
      if (m.version === failedVersion()) {
        if (uiActive) {
          uiSet({ title: '更新已跳过', ver: 'v' + m.version, pct: 100, tone: 'error', msg: 'v' + m.version + ' 上次启动失败，已跳过', actions: '<button class="badge" data-act="upd-close">知道了</button>' });
        }
        return { status: 'skipped', version: m.version };
      }
      var route = (XDY.view && XDY.view.name) || '';
      // 练习中/建档填写中不打断，下次启动生效
      var canReload = route !== 'practice' && route !== 'onboarding';
      // 自动检查遇到练习/建档时不弹窗；其余情况（含自动检查）弹进度框提示更新过程
      var visible = uiActive || canReload;
      if (visible && !uiActive) uiOpen('发现新版本');
      var verLine = 'v' + cur.version + ' → v' + m.version;
      if (visible) uiSet({ title: '发现新版本', ver: verLine, pct: 0, tone: '', msg: '准备下载…', actions: '' });
      var prevP = (window.XDY_HOT && window.XDY_HOT.get) ? window.XDY_HOT.get().catch(function () { return null; }) : Promise.resolve(null);
      return prevP.then(function (prev) {
        return downloadBundle(found, prev, function (done, total) {
          if (!visible) return;
          var pct = total > 0 ? Math.min(100, Math.round(done / total * 100)) : 0;
          uiSet({ title: '正在下载更新', ver: verLine, pct: pct, tone: '', msg: '已下载 ' + pct + '%', actions: '' });
        });
      }).then(function (rec) {
        if (!window.XDY_HOT) throw new Error('hot store unavailable');
        if (visible) uiSet({ title: '正在安装更新', ver: 'v' + rec.version, pct: 100, tone: '', msg: '正在保存并校验…', actions: '' });
        return window.XDY_HOT.put(rec).then(function () {
          XDY.log('hot_downloaded', { from: cur.version, to: rec.version });
          try { localStorage.setItem(LAST_KEY, JSON.stringify({ version: rec.version, ts: Date.now() })); } catch (e) {}
          if (canReload) {
            if (visible) uiSet({ title: '更新完成', ver: 'v' + rec.version, pct: 100, tone: 'done', msg: '已安装，正在重启生效…', actions: '' });
            setTimeout(function () { location.reload(); }, visible ? 1400 : 1300);
          } else if (visible) {
            uiSet({ title: '更新完成', ver: 'v' + rec.version, pct: 100, tone: 'done', msg: '已下载，下次打开自动生效', actions: '<button class="badge done" data-act="upd-close">知道了</button>' });
          } else {
            XDY.toast('新版本 v' + rec.version + ' 已下载，下次打开生效');
          }
          return { status: 'updated', version: rec.version };
        });
      });
    }).catch(function (e) {
      XDY.log('hot_fail', { msg: (e && e.message) || String(e) });
      if (uiActive) uiError();
      else if (opts.manual) XDY.toast('检查更新失败，请检查网络后重试');
      return { status: 'error', error: (e && e.message) || String(e) };
    }).then(function (r) { busy = false; return r; }, function () {
      busy = false;
      if (uiActive) uiError('更新失败，请重试');
      return { status: 'error' };
    });
  }

  function autoCheck() {
    setTimeout(function () {
      if (navigator.onLine === false) return;
      check({ manual: false }).catch(function () {});
    }, 1800);
  }

  XDY.updater = { compare: cmpVer, info: currentInfo, check: check, autoCheck: autoCheck };
})();
