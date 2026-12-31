/* V3 · 教材目录 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function currentVolume(ctx) {
    var book = XDY.view.book;
    var sid = book.subject || ctx.params.id || 'chinese';
    var subj = XDY.data.subject(sid);
    if (!subj) { sid = 'chinese'; subj = XDY.data.subject(sid); }
    book.subject = sid;
    var vol = book.volumeId ? XDY.data.volume(book.volumeId) : null;
    if (!vol || vol.subject !== sid) {
      vol = XDY.data.volumeOf(sid, ctx.child.grade, ctx.child.semester) || subj.volumes[0];
    }
    return { subject: subj, volume: vol };
  }

  window.Pages.textbook = {
    render: function (ctx) {
      var cur = currentVolume(ctx);
      var book = XDY.view.book;
      var st = ctx.state;

      var h = XDY.topBar(ctx);
      h += "<div class='row between' style='min-height:44px'>" +
        "<div class='row' style='gap:8px'><span class='t-display t-22'>教材目录</span>" + XDY.svg.underline('#FFC900') + '</div>' +
        "<button class='chip volume-btn' id='volume-btn'>" + cur.volume.title + ' ▾</button></div>';

      /* 学科切换 */
      h += "<div class='subject-chips' role='tablist' aria-label='学科'>";
      ctx.meta.subjects.forEach(function (s) {
        var active = s.id === cur.subject.id;
        h += "<button class='subject-chip" + (active ? ' active' : '') + "' data-subject='" + s.id + "' role='tab' aria-selected='" + (active ? 'true' : 'false') + "'>" +
          "<span class='dot-color' style='background:" + s.color + "'></span>" + s.name + '</button>';
      });
      h += '</div>';

      /* 单元列表 */
      var syncVol = XDY.sync ? XDY.sync.volume(cur.volume.id) : null;
      var syncPending = !!(syncVol && XDY.sync && !XDY.sync.loaded(cur.volume.id));
      if (syncPending) {
        var failed = book._syncFail === cur.volume.id;
        h += "<div class='card empty-state col sync-loading' style='padding:12px'>" +
          "<div class='t-meta'>" + (failed ? '本册同步练加载失败，检查网络后重新进入本页' : '正在加载本册同步练…') + '</div></div>';
      }
      var syncByUnit = {};
      var syncExtra = [];
      if (syncVol && !syncPending) {
        (syncVol.units || []).forEach(function (g) { syncByUnit[g.unitId] = g.lessons || []; });
        syncExtra = syncVol.extraUnits || [];
      }
      function lessonRow(l) {
        return "<button class='topic-row sync-row' data-lesson='" + l.id + "'>" +
          "<span class='badge" + (l.kind === 'exam' ? ' soon' : '') + "' style='flex:0 0 auto'>" + (l.kind === 'exam' ? '挑战' : '同步') + '</span>' +
          "<span class='col grow' style='gap:2px;text-align:left'><span class='topic-name'>" + XDY.esc(l.title) + '</span>' +
          "<span class='t-muted'>" + l.q + ' 题</span></span>' +
          "<span class='t-meta'>去练 →</span></button>";
      }

      if (book.openInit !== cur.volume.id) {
        book.openInit = cur.volume.id;
        book.open = {};
        var defUnit = cur.volume.units.length ? cur.volume.units[0].id : null;
        if (ctx.task && ctx.task.kind === 'learn' && ctx.task.topic.volumeId === cur.volume.id) {
          defUnit = ctx.task.topic.unitId;
        }
        if (defUnit) book.open[defUnit] = true;
      }
      var open = book.open;
      var currentGrade = ctx.child.grade;
      cur.volume.units.forEach(function (unit) {
        var mastered = 0;
        unit.topics.forEach(function (tid) { if (XDY.topicStatus(st, tid) === 'm') mastered++; });
        var lessons = syncByUnit[unit.id] || [];
        var isOpen = open[unit.id] !== undefined ? open[unit.id] : false;
        h += "<section class='unit'>" +
          "<button class='unit-head row between' data-unit='" + unit.id + "' aria-expanded='" + (isOpen ? 'true' : 'false') + "'>" +
          "<span class='col' style='gap:2px;text-align:left'><span class='unit-title'>" + XDY.esc(unit.title) + '</span>' +
          "<span class='t-muted'>" + unit.topics.length + ' 个知识点' + (lessons.length ? ' · ' + lessons.length + ' 课同步练' : '') + ' · 已掌握 ' + mastered + '</span></span>' +
          "<span class='unit-arrow" + (isOpen ? ' open' : '') + "'>▾</span></button>";
        if (isOpen) {
          h += "<div class='unit-body'>";
          unit.topics.forEach(function (tid) {
            var t = XDY.data.topic(tid);
            if (!t) return;
            var ts = XDY.topicStatus(st, tid);
            h += "<button class='topic-row' data-topic='" + tid + "'>" + XDY.svg.dot(ts) +
              "<span class='col grow' style='gap:2px;text-align:left'><span class='topic-name'>" + XDY.esc(t.name) + '</span>' +
              "<span class='t-muted'>" + XDY.labels.typeOf(t.type) + (t.domain ? ' · ' + XDY.esc(t.domain) : '') + '</span></span>' +
              "<span class='t-meta'>" + XDY.labels.statusOf(ts) + '</span></button>';
          });
          if (lessons.length) {
            h += "<div class='sync-head'><span class='t-title'>课本同步练</span><span class='t-muted'>聪聪学堂 · " + lessons.length + ' 课</span></div>';
            lessons.forEach(function (l) { h += lessonRow(l); });
          }
          h += '</div>';
        }
        h += '</section>';
      });

      syncExtra.forEach(function (g) {
        var xid = 'x-' + g.unitId;
        var isOpen = open[xid] !== undefined ? open[xid] : false;
        h += "<section class='unit'>" +
          "<button class='unit-head row between' data-unit='" + xid + "' aria-expanded='" + (isOpen ? 'true' : 'false') + "'>" +
          "<span class='col' style='gap:2px;text-align:left'><span class='unit-title'>" + XDY.esc(g.title || '其他同步练') + '</span>' +
          "<span class='t-muted'>课本同步练 ' + g.lessons.length + ' 课</span></span>" +
          "<span class='unit-arrow" + (isOpen ? ' open' : '') + "'>▾</span></button>";
        if (isOpen) {
          h += "<div class='unit-body'>";
          g.lessons.forEach(function (l) { h += lessonRow(l); });
          h += '</div>';
        }
        h += '</section>';
      });

      h += "<div class='t-muted' style='text-align:center;padding:6px 0 4px'>当前 " + currentGrade + '年级 · 可点上方册次切换其他年级</div>';

      return h;
    },

    bind: function (root, ctx) {
      var cur = currentVolume(ctx);
      var book = XDY.view.book;

      // 按册懒加载：进入未加载的册次时异步加载 data/sync/vol/<vid>.js，完成后重绘
      var sv = XDY.sync ? XDY.sync.volume(cur.volume.id) : null;
      if (sv && !XDY.sync.loaded(cur.volume.id) && XDY.load && book._loading !== cur.volume.id && book._syncFail !== cur.volume.id) {
        book._loading = cur.volume.id;
        XDY.load.volume(cur.volume.id).then(function (ok) {
          book._loading = null;
          if (ok) { book._syncFail = null; XDY.render(); }
          else { book._syncFail = cur.volume.id; XDY.render(); }
        });
      }

      root.querySelectorAll('[data-subject]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var sid = btn.getAttribute('data-subject');
          if (sid === book.subject) return;
          book.subject = sid;
          book.volumeId = null;
          book.open = {};
          XDY.log('book_subject', { subject: sid });
          if (location.hash === '#/textbook/' + sid) XDY.render();
          else XDY.go('textbook', sid);
        });
      });

      var vbtn = root.querySelector('#volume-btn');
      if (vbtn) vbtn.addEventListener('click', function () {
        var subj = XDY.data.subject(book.subject);
        var html = "<div class='sheet-list'>";
        subj.volumes.forEach(function (v) {
          var active = v.id === cur.volume.id;
          var isCurGrade = v.grade === ctx.child.grade && v.semester === ctx.child.semester;
          html += "<button class='card volume-option" + (active ? ' active' : '') + "' data-act='vol:" + v.id + "'>" +
            "<span class='col' style='text-align:left'><span class='t-body' style='font-weight:700'>" + v.title + '</span>' +
            "<span class='t-meta'>" + v.units.length + ' 个单元 · ' + v.units.reduce(function (n, u) { return n + u.topics.length; }, 0) + ' 个知识点' +
            (isCurGrade ? ' · 当前年级' : '') + '</span></span>' +
            (active ? "<span class='badge done'>当前</span>" : '') + '</button>';
        });
        html += '</div>';
        XDY.sheet({
          title: subj.name + ' · 选册次',
          html: html,
          onAction: function (act) {
            if (act.indexOf('vol:') !== 0) return;
            var vid = act.slice(4);
            book.volumeId = vid;
            book.open = {};
            XDY.closeSheet();
            XDY.log('book_volume', { volumeId: vid });
            XDY.render();
          }
        });
      });

      root.querySelectorAll('[data-unit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var uid = btn.getAttribute('data-unit');
          var curOpen = book.open[uid] !== undefined ? book.open[uid] : false;
          book.open[uid] = !curOpen;
          XDY.render();
        });
      });

      root.querySelectorAll('[data-topic]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          XDY.log('topic_open', { topicId: btn.getAttribute('data-topic'), from: 'textbook' });
          XDY.go('topic', btn.getAttribute('data-topic'));
        });
      });

      root.querySelectorAll('[data-lesson]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          XDY.log('sync_lesson_open', { lessonId: btn.getAttribute('data-lesson'), from: 'textbook' });
          XDY.go('lesson', btn.getAttribute('data-lesson'));
        });
      });
    }
  };
})();
