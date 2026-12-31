/* V4.0 · 考核页：周考 / 月考、结果、历史趋势 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function fmtRange(key) {
    var r = XDY.period.range(key);
    if (!r) return '';
    return (r.start.getMonth() + 1) + '/' + r.start.getDate() + ' – ' + (r.end.getMonth() + 1) + '/' + r.end.getDate();
  }

  function statusOf(rec, type) {
    if (!rec) return { cls: 'soon', text: '未开始', btn: '开始考核', act: 'start' };
    if (rec.status === 'done') {
      var total = (rec.qs || []).length || rec.total || 1;
      var rate = Math.round((rec.score || 0) / total * 100);
      return { cls: rate >= 60 ? 'done' : 'error', text: '已交卷 · 得分率 ' + rate + '%', btn: '查看结果', act: 'view' };
    }
    var answered = Object.keys(rec.answers || {}).length;
    return { cls: 'soon', text: '进行中 · 已答 ' + answered + ' / ' + ((rec.qs || []).length), btn: '继续答题', act: 'view' };
  }

  function card(type, rec, title) {
    var key = XDY.period.key(type);
    var st = statusOf(rec, type);
    var def = XDY.exam.DEF[type];
    return "<section class='card task-card col' data-exam-card='" + type + "'>" +
      "<div class='row between'><span class='badge " + st.cls + "'>" + def.label + '</span>' +
      "<span class='t-muted'>" + fmtRange(key) + ' · ' + def.count + ' 题</span></div>' +
      "<div class='task-title'>" + title + '</div>' +
      "<div class='t-meta'>" + st.text + ' · ' + (type === 'week' ? '课内 10 题 + 课外 5 题' : '课内 20 题 + 课外 10 题') + '</div>' +
      "<button class='cta' data-exam-act='" + st.act + "' data-exam-type='" + type + "'><span class='t-display'>" + st.btn + '</span></button>' +
      '</section>';
  }

  window.Pages.exam = {
    render: function (ctx) {
      var c = ctx.child;
      var weekRec = XDY.exam.current(c.id, 'week');
      var monthRec = XDY.exam.current(c.id, 'month');
      var hist = XDY.exam.history(c.id).filter(function (e) { return e.status === 'done'; });

      var h = XDY.topBar(ctx);
      h += "<div class='row between' style='min-height:44px'>" +
        "<div class='row' style='gap:8px'><span class='t-display t-22'>考核</span>" + XDY.svg.underline('#FFC900') + '</div>' +
        "<span class='t-muted'>" + c.grade + '年级' + (c.semester === '上' ? '上册' : '下册') + '</span></div>';

      h += "<div class='t-muted' style='margin:4px 0 8px'>每周一次周考、每月一次月考，按当前册次课内知识 + 课外拓展组卷。每个周期只有一次计分机会，答错的题会自动收进错题本。</div>";

      h += card('week', weekRec, '本周考核');
      h += card('month', monthRec, '本月考核');

      /* 历史趋势 */
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>考核记录</span>" + XDY.svg.underline('#FF90E8') + '</div></div>';
      if (!hist.length) {
        h += "<div class='card empty-state col' style='padding:16px'><div class='t-meta'>还没有完成的考核，先完成一次周考吧 ✦</div></div>";
      } else {
        h += "<section class='card col' style='gap:10px'>";
        hist.slice(0, 12).forEach(function (e) {
          h += "<div class='col' style='gap:4px'>" +
            "<div class='row between'><span class='t-body' style='font-weight:700'>" + e.label + ' · ' + XDY.esc(e.key) + '</span>' +
            "<span class='t-num'>" + e.score + ' / ' + e.total + '（' + e.rate + '%）</span></div>' +
            "<div class='track' style='height:10px'><div class='track-fill' style='--target:" + e.rate + "%;background:" + (e.rate >= 85 ? '#23A094' : e.rate >= 60 ? '#FFC900' : '#FF4D6D') + "'></div></div></div>";
        });
        h += '</section>';
      }

      h += "<button class='card pressable entry-card row between' id='goto-wrong' style='width:100%;text-align:left'>" +
        "<span class='row' style='gap:8px'><span class='badge " + (ctx.wrongCount ? 'error' : 'done') + "'>" + ctx.wrongCount + ' 道</span>' +
        "<span class='t-body' style='font-weight:700'>错题本</span></span>" +
        "<span class='t-body' style='font-weight:600'>去订正 →</span></button>";

      return h;
    },

    bind: function (root, ctx) {
      var childId = ctx.child.id;
      root.querySelectorAll('[data-exam-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var type = btn.getAttribute('data-exam-type');
          var rec = XDY.exam.start(childId, type);
          if (!rec) { XDY.toast('暂时无法组卷'); return; }
          XDY.log('exam_open', { type: type, key: rec.key });
          XDY.go('practice', 'exam:' + rec.key);
        });
      });
      var gw = root.querySelector('#goto-wrong');
      if (gw) gw.addEventListener('click', function () { XDY.go('wrong'); });
    }
  };
})();
