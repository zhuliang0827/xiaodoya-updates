/* V4.0 · 家长中心：时长设置、开放题批阅、周报导出、自动快照、报错反馈（需家长验证进入） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  var REPORT_KIND_LABEL = { error: '答案/解析有误', unclear: '题目看不懂', image: '图片缺失', other: '其他' };

  function copyText(text) {
    function legacy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return !!ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(legacy);
    }
    return Promise.resolve(legacy());
  }

  function buildReportText(ctx) {
    var ws = XDY.weekStats(ctx.child.id, 0);
    var range = XDY.shortDate(ws.week.start) + '–' + XDY.shortDate(ws.week.end);
    var lines = [];
    lines.push('【小豆芽周报】' + ctx.child.name + ' · ' + ctx.child.grade + '年级' + (ctx.child.semester === '上' ? '上册' : '下册') + ' · ' + range);
    lines.push('本周做题 ' + ws.questions + ' 题，答对 ' + ws.correct + ' 题，正确率 ' + ws.rate + '%，学习 ' + ws.daysActive + ' 天，累计 ' + Math.round((ws.ms || 0) / 60000) + ' 分钟，用提示 ' + (ws.hint || 0) + ' 次');
    lines.push('各科掌握：' + ctx.mastery.map(function (m) { return m.name + ' ' + m.mastered + '/' + m.total; }).join('，'));
    var hist = XDY.exam.history(ctx.child.id).filter(function (e) { return e.status === 'done'; }).slice(0, 4);
    if (hist.length) lines.push('考核：' + hist.map(function (e) { return e.label + ' ' + e.key + ' ' + e.score + '/' + e.total + '（' + e.rate + '%）'; }).join('；'));
    var wrong = XDY.wrongList(ctx.child.id).slice(0, 5);
    if (wrong.length) lines.push('待巩固错题：' + wrong.map(function (w) { return w.topic.name; }).join('、'));
    var tags = {};
    (ctx.state.errlog || []).forEach(function (e) { if (e.tag) tags[e.tag] = (tags[e.tag] || 0) + 1; });
    var tagText = XDY.ERR_TAGS.map(function (t) { return tags[t.id] ? t.name + ' ' + tags[t.id] : ''; }).filter(Boolean).join('，');
    if (tagText) lines.push('错因标注：' + tagText);
    var pending = XDY.open.pendingCount(ctx.child.id);
    if (pending) lines.push('待批阅开放题 ' + pending + ' 道');
    return lines.join('\n');
  }

  function renderLocked() {
    return XDY.subHeader('家长中心') +
      "<div class='card empty-state col'><div class='t-display t-26'>家长专属</div>" +
      "<div class='t-meta'>这里包含时长设置、开放题批阅和周报导出，请家长验证后进入。</div>" +
      "<button class='cta' id='parent-unlock' style='margin-top:8px'><span class='t-display'>家长验证</span></button></div>";
  }

  window.Pages.parent = {
    render: function (ctx) {
      if (!XDY.view.parentUnlocked) return renderLocked();
      var c = ctx.child;
      var st = ctx.state;
      var settings = ctx.settings || XDY.parent.get(c.id);
      var ws = XDY.weekStats(c.id, 0);
      var todayMs = XDY.time.liveMs(c.id);
      var pending = XDY.open.list(c.id, 'pending');
      var graded = XDY.open.list(c.id, 'done').slice(0, 5);
      var snaps = XDY.snapshots.list(c.id);
      var reports = XDY.report.list(c.id).slice(0, 10);
      var xw = XDY.exam.current(c.id, 'week');
      var xm = XDY.exam.current(c.id, 'month');

      var h = XDY.subHeader('家长中心');
      h += "<div class='t-muted' style='margin:0 0 8px'>当前孩子：" + XDY.esc(c.name) + ' · ' + c.grade + '年级' + (c.semester === '上' ? '上册' : '下册') + '</div>';

      /* 概况 */
      h += "<section class='card info-card col'><div class='t-title'>本周概况</div>" +
        "<div class='stat-grid'>" +
        "<div class='stat'><div class='t-num stat-num'>" + Math.round(todayMs / 60000) + "</div><div class='t-muted'>今日分钟</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + ws.questions + "</div><div class='t-muted'>本周做题</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + ws.rate + "%</div><div class='t-muted'>正确率</div></div>" +
        '</div>' +
        "<div class='t-meta'>周考：" + (xw ? (xw.status === 'done' ? '已完成 ' + (xw.score || 0) + '/' + (xw.qs || []).length : '进行中') : '未开始') +
        ' · 月考：' + (xm ? (xm.status === 'done' ? '已完成 ' + (xm.score || 0) + '/' + (xm.qs || []).length : '进行中') : '未开始') + '</div>' +
        "<div class='t-meta'>错题本 " + Object.keys(st.wrong || {}).length + ' 道 · 待批阅开放题 ' + pending.length + ' 道</div></section>';

      /* 时长设置 */
      h += "<section class='card info-card col'><div class='t-title'>学习时长</div>" +
        "<div class='t-muted'>每日上限到点后，孩子端会提示「今天的学习时间到啦」（考核不受限制）；设为 0 表示不限。</div>" +
        "<div class='row' style='gap:8px'>" +
        "<label class='col grow' style='gap:2px'><span class='t-meta'>每日上限（分钟）</span>" +
        "<input class='input' id='set-daily' type='number' min='0' max='180' value='" + settings.dailyLimitMin + "' /></label>" +
        "<label class='col grow' style='gap:2px'><span class='t-meta'>休息提醒间隔（分钟）</span>" +
        "<input class='input' id='set-rest' type='number' min='0' max='120' value='" + settings.restEveryMin + "' /></label>" +
        '</div>' +
        "<button class='cta' id='save-settings'><span class='t-display'>保存设置</span></button></section>";

      /* 开放题批阅 */
      h += "<section class='card info-card col'><div class='row between'><span class='t-title'>开放题批阅</span><span class='badge " + (pending.length ? 'soon' : 'done') + "'>" + pending.length + ' 道待批</span></div>';
      if (!pending.length) {
        h += "<div class='t-muted'>暂时没有待批阅的开放题。孩子提交后会出现在这里。</div>";
      } else {
        pending.forEach(function (o) {
          h += "<div class='open-item col' style='gap:6px;border-top:1px solid var(--line);padding-top:8px'>" +
            "<div class='t-body' style='font-weight:700'>" + XDY.esc(o.prompt) + '</div>' +
            "<div class='t-body' style='background:#fff;border:2px solid var(--ink);border-radius:10px;padding:8px'>" + XDY.esc(o.text) + '</div>' +
            (o.ref ? "<div class='t-meta'>参考答案：" + XDY.esc(o.ref) + '</div>' : '') +
            "<input class='input' id='oc-" + o.id + "' placeholder='评语（可不填）' autocomplete='off' />" +
            "<div class='row' style='gap:8px'><button class='badge done grow' data-grade='ok:" + o.id + "' style='min-height:42px;justify-content:center'>答得好</button>" +
            "<button class='badge error grow' data-grade='no:" + o.id + "' style='min-height:42px;justify-content:center'>还要加强</button></div></div>";
        });
      }
      if (graded.length) {
        h += "<div class='divider'></div><div class='t-meta'>最近已批阅</div>";
        graded.forEach(function (o) {
          h += "<div class='row between'><span class='t-body' style='flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'>" + XDY.esc(o.prompt) + '</span>' +
            "<span class='badge " + (o.ok ? 'done' : 'error') + "'>" + (o.ok ? '答得好' : '还要加强') + '</span></div>';
        });
      }
      h += '</section>';

      /* 周报导出 */
      h += "<section class='card info-card col'><div class='t-title'>周报导出</div>" +
        "<div class='t-muted'>生成一段文字周报，可复制发到微信或备忘录。</div>" +
        "<button class='badge' id='export-report' style='min-height:44px;justify-content:center'>生成并复制周报</button></section>";

      /* 自动快照 */
      h += "<section class='card info-card col'><div class='row between'><span class='t-title'>自动快照</span><span class='t-muted'>保留最近 5 份</span></div>" +
        "<div class='t-muted'>每次保存学习记录时自动留存一份（每分钟最多 1 份）。数据被误改或损坏时，可恢复到最近的快照。</div>";
      if (!snaps.length) h += "<div class='t-muted'>还没有快照，孩子做几道题后会自动生成。</div>";
      snaps.forEach(function (s) {
        h += "<div class='row between'><span class='t-body'>" + s.at + '</span>' +
          "<button class='badge' data-restore='" + s.ts + "' style='min-height:36px'>恢复</button></div>";
      });
      h += '</section>';

      /* 报错反馈 */
      h += "<section class='card info-card col'><div class='row between'><span class='t-title'>题目报错反馈</span>" +
        (reports.length ? "<button class='badge' id='clear-reports'>清空</button>" : '') + '</div>';
      if (!reports.length) {
        h += "<div class='t-muted'>孩子遇到可疑题目时点「报错」，会记录在这里。</div>";
      } else {
        reports.forEach(function (r) {
          var ref = XDY.data.findQuestion(st, r.qid);
          h += "<div class='col' style='gap:2px;border-top:1px solid var(--line);padding-top:6px'>" +
            "<div class='t-body'>" + (REPORT_KIND_LABEL[r.kind] || r.kind) + (r.note ? '：' + XDY.esc(r.note) : '') + '</div>' +
            (ref ? "<div class='t-meta'>" + XDY.esc(String(ref.q.prompt || '').slice(0, 60)) + '</div>' : "<div class='t-meta'>题号 " + XDY.esc(r.qid) + '</div>') +
            '</div>';
        });
      }
      h += '</section>';

      /* 其他入口 */
      h += "<button class='card pressable entry-card row between' id='goto-about' style='width:100%;text-align:left'>" +
        "<span class='row' style='gap:8px'><span class='badge'>备份</span><span class='t-body' style='font-weight:700'>导出 / 导入备份、档案管理</span></span>" +
        "<span class='t-body' style='font-weight:600'>前往 →</span></button>";
      h += "<div class='t-muted' style='text-align:center;padding:4px 0 8px'>小豆芽 V" + XDY.esc(XDY.VERSION) + ' · 家长中心</div>';
      return h;
    },

    bind: function (root, ctx) {
      var childId = ctx.child.id;

      var unlock = root.querySelector('#parent-unlock');
      if (unlock) unlock.addEventListener('click', function () {
        XDY.parentGate('进入家长中心需要验证', function () {
          XDY.view.parentUnlocked = true;
          XDY.render();
        });
      });

      var save = root.querySelector('#save-settings');
      if (save) save.addEventListener('click', function () {
        var d = root.querySelector('#set-daily'), r = root.querySelector('#set-rest');
        var s = XDY.parent.set(childId, { dailyLimitMin: d ? d.value : 20, restEveryMin: r ? r.value : 20 });
        XDY.log('parent_settings', s);
        XDY.toast('已保存：每日上限 ' + (s.dailyLimitMin || '不限') + ' 分钟，每 ' + (s.restEveryMin || '不限') + ' 分钟休息提醒');
        XDY.render();
      });

      root.querySelectorAll('[data-grade]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-grade');
          var i = v.indexOf(':');
          var ok = v.slice(0, i) === 'ok';
          var id = v.slice(i + 1);
          var cEl = root.querySelector('#oc-' + id);
          XDY.open.grade(childId, id, ok, cEl ? cEl.value : '');
          XDY.toast(ok ? '已标记：答得好' : '已标记：还要加强');
          XDY.render();
        });
      });

      var ex = root.querySelector('#export-report');
      if (ex) ex.addEventListener('click', function () {
        var text = buildReportText(ctx);
        copyText(text).then(function (ok) { XDY.toast(ok ? '周报已复制，去粘贴发送吧' : '自动复制失败，请长按下面文字复制'); });
        XDY.sheet({
          title: '本周周报',
          body: '',
          html: "<textarea class='input' readonly style='min-height:150px;font-size:12px;line-height:1.5'>" + XDY.esc(text) + '</textarea>' +
            "<button class='badge soon' style='min-height:46px' data-act='copy' data-close='1'>复制周报</button>",
          onAction: function (act) { if (act === 'copy') copyText(text); }
        });
      });

      root.querySelectorAll('[data-restore]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var ts = Number(btn.getAttribute('data-restore'));
          XDY.parentGate('恢复快照会覆盖当前学习记录', function () {
            if (XDY.snapshots.restore(childId, ts)) {
              XDY.toast('已恢复到快照');
              XDY.render();
            } else {
              XDY.toast('快照不存在或已过期');
            }
          });
        });
      });

      var clr = root.querySelector('#clear-reports');
      if (clr) clr.addEventListener('click', function () {
        XDY.report.clear(childId);
        XDY.toast('已清空报错反馈');
        XDY.render();
      });

      var ga = root.querySelector('#goto-about');
      if (ga) ga.addEventListener('click', function () { XDY.go('about'); });
    }
  };
})();
