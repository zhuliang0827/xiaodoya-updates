/* V4.0 · 同步练分册懒加载
 * 数据拆为 data/sync/vol/<vid>.js（每册 200–500 KB），进入该册或需要该册错题时再加载。
 * - APK/本地资源：动态插入 <script src>；
 * - 热更包：boot.js 已把全部文件文本挂在 XDY_BOOT.hotFiles，按需内联执行。
 */
(function () {
  'use strict';
  var XDY = window.XDY = window.XDY || {};
  var pending = {};
  var VOL_RE = 'data/sync/vol/';

  function take(vid) {
    var box = window.XDY_SYNC_VOL;
    var obj = box && box[vid];
    if (obj) {
      XDY.sync.attach(obj);
      try { delete box[vid]; } catch (e) { box[vid] = undefined; }
    }
    return !!obj;
  }

  function hotCode(vid) {
    var b = window.XDY_BOOT;
    if (!b || b.source !== 'hot' || !b.hotFiles) return null;
    var code = b.hotFiles[VOL_RE + vid + '.js'];
    return typeof code === 'string' ? code : null;
  }

  XDY.load = {
    volume: function (vid) {
      if (!vid) return Promise.resolve(false);
      if (XDY.sync.loaded(vid)) return Promise.resolve(true);
      if (pending[vid]) return pending[vid];
      pending[vid] = new Promise(function (resolve) {
        var code = hotCode(vid);
        if (code !== null) {
          var inline = document.createElement('script');
          inline.textContent = code;
          document.body.appendChild(inline);
          take(vid);
          delete pending[vid];
          resolve(XDY.sync.loaded(vid));
          return;
        }
        var s = document.createElement('script');
        s.src = VOL_RE + vid + '.js';
        s.async = true;
        s.onload = function () {
          take(vid);
          delete pending[vid];
          resolve(XDY.sync.loaded(vid));
        };
        s.onerror = function () {
          delete pending[vid];
          try { console.warn('[xiaodoya] sync volume load failed: ' + vid); } catch (e) {}
          resolve(false);
        };
        document.body.appendChild(s);
      });
      return pending[vid];
    },

    // 课次 id → 所属册次（只查 meta，不需要加载题目）
    volumeOfLesson: function (lid) {
      var meta = XDY.sync && XDY.sync.meta;
      if (!meta || !meta.volumes || !lid) return null;
      var vids = Object.keys(meta.volumes);
      for (var i = 0; i < vids.length; i++) {
        var g = meta.volumes[vids[i]];
        var groups = (g.units || []).concat(g.extraUnits || []);
        for (var k = 0; k < groups.length; k++) {
          var ls = groups[k].lessons || [];
          for (var j = 0; j < ls.length; j++) if (ls[j].id === lid) return vids[i];
        }
      }
      return null;
    },

    // 学习记录里未解析的同步练题（错题本）→ 需要补加载的册次
    missingForState: function (state) {
      var out = [];
      var meta = XDY.sync && XDY.sync.meta;
      if (!state || !state.wrong || !meta || !meta.volumes) return out;
      var qids = Object.keys(state.wrong);
      if (!qids.length) return out;
      var byBook = {};
      Object.keys(meta.volumes).forEach(function (vid) {
        var b = meta.volumes[vid].bookId;
        if (b) byBook[b] = vid;
      });
      var books = Object.keys(byBook).sort(function (a, b) { return b.length - a.length; });
      qids.forEach(function (qid) {
        if (qid.indexOf('sync:') === 0 || qid.indexOf('exam:') === 0 || qid.indexOf('gen:') === 0 || qid.indexOf('extra:') === 0) return;
        if (XDY.data.questionById(qid)) return;
        for (var i = 0; i < books.length; i++) {
          if (qid.indexOf(books[i] + '-') === 0) {
            var vid = byBook[books[i]];
            if (!XDY.sync.loaded(vid) && out.indexOf(vid) < 0) out.push(vid);
            return;
          }
        }
      });
      return out;
    }
  };
})();
