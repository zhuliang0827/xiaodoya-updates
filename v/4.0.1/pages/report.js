/* V3 · 学习报告（家长视角） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function weakTopics(childId) {
    var wrong = XDY.wrongList(childId);
    var map = {};
    wrong.forEach(function (w) {
      var k = w.topicId;
      if (!map[k]) map[k] = { topic: w.topic, errors: 0, count: 0 };
      map[k].errors += w.n;
      map[k].count += 1;
    });
    return Object.keys(map).map(function (k) { return map[k]; })
      .sort(function (a, b) { return b.errors - a.errors; })
      .slice(0, 3);
  }

  window.Pages.report = {
    render: function (ctx) {
      var ws = XDY.weekStats(ctx.child.id, XDY.view.weekOffset);
      var label = XDY.view.weekOffset === 0 ? '本周' : '上周';
      var range = XDY.shortDate(ws.week.start) + ' – ' + XDY.shortDate(ws.week.end);
      var weak = weakTopics(ctx.child.id);

      var h = XDY.topBar(ctx);
      h += "<div class='row between' style='min-height:44px'>" +
        "<div class='row' style='gap:8px'><span class='t-display t-22'>学习报告</span>" + XDY.svg.underline('#FFC900') + '</div>' +
        "<button class='chip week-btn' id='week-btn'>" + label + ' ' + range + ' ▾</button></div>';

      /* KPI */
      h += "<div class='kpi-row'>" +
        "<section class='card kpi col'><div class='t-title'>本周做题</div>" +
        "<div class='t-num kpi-value'>" + ws.questions + '</div>' +
        "<div class='t-meta'>学习 " + ws.daysActive + ' 天 · 答对 ' + ws.correct + ' 题</div></section>' +
        "<section class='card kpi pink col'><div class='t-title'>正确率</div>" +
        "<div class='t-num kpi-value'>" + ws.rate + '%</div>' +
        "<div class='t-meta'>" + (ws.questions ? (ws.rate >= 80 ? '很不错，继续保持' : '错题记得重做哦') : '这周还没做题') + '</div></section></div>';

      /* 时长与提示 */
      var minutes = Math.round((ws.ms || 0) / 60000);
      h += "<section class='card row between' style='margin-top:8px'>" +
        "<span class='col' style='gap:2px'><span class='t-title'>学习时长</span><span class='t-meta'>本周累计</span></span>" +
        "<span class='t-num' style='font-size:20px;font-weight:700'>" + minutes + ' 分钟</span>' +
        "<span class='t-muted'>用提示 " + (ws.hint || 0) + ' 次</span></section>';

      /* 考核趋势 */
      var hist = XDY.exam.history(ctx.child.id).filter(function (e) { return e.status === 'done'; }).slice(0, 8);
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>考核趋势</span>" + XDY.svg.underline('#FFC900') + '</div>' +
        "<button class='t-meta' id='goto-exam' style='background:none;border:none'>去考核 →</button></div>";
      if (!hist.length) {
        h += "<div class='card empty-state col' style='padding:16px'><div class='t-meta'>还没有考核记录，周末做一次周考看看掌握情况吧</div></div>";
      } else {
        h += "<section class='card col' style='gap:10px'>";
        hist.forEach(function (e) {
          h += "<div class='col' style='gap:4px'>" +
            "<div class='row between'><span class='t-body' style='font-weight:700'>" + e.label + ' · ' + XDY.esc(e.key) + '</span>' +
            "<span class='t-num'>" + e.score + ' / ' + e.total + '（' + e.rate + '%）</span></div>' +
            "<div class='track' style='height:10px'><div class='track-fill' style='--target:" + e.rate + "%;background:" + (e.rate >= 85 ? '#23A094' : e.rate >= 60 ? '#FFC900' : '#FF4D6D') + "'></div></div></div>";
        });
        h += '</section>';
      }

      /* 错因分布 */
      var tags = {};
      (ctx.state.errlog || []).forEach(function (e) { if (e.tag) tags[e.tag] = (tags[e.tag] || 0) + 1; });
      var tagRows = XDY.ERR_TAGS.map(function (t) { return { name: t.name, n: tags[t.id] || 0 }; }).filter(function (x) { return x.n > 0; });
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>错因分析</span>" + XDY.svg.underline('#FF4D6D') + '</div></div>';
      if (!tagRows.length) {
        h += "<div class='card empty-state col' style='padding:16px'><div class='t-meta'>错题答完后标注「错在哪」，这里会统计粗心、不会、看错题等分布</div></div>";
      } else {
        h += "<section class='card row' style='gap:8px;flex-wrap:wrap'>";
        tagRows.forEach(function (t) { h += "<span class='badge'>" + t.name + ' ' + t.n + '</span>'; });
        h += '</section>';
      }

      /* 掌握度 */
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>各科掌握度</span>" + XDY.svg.underline('#FF90E8') + '</div>' +
        "<span class='t-muted'>" + ctx.child.grade + '年级' + (ctx.child.semester === '上' ? '上册' : '下册') + '</span></div>';
      h += "<section class='card mastery col'>";
      ctx.mastery.forEach(function (m) {
        var pct = m.learned ? Math.round(m.mastered / m.learned * 100) : 0;
        h += "<div class='col' style='gap:4px'>" +
          "<div class='row mastery-row' style='gap:8px;height:auto'>" +
          "<span class='mastery-name'>" + m.name + '</span>' +
          "<div class='mastery-track'><div class='mastery-fill' style='--target:" + pct + "%;background:" + m.color + "'></div></div>" +
          "<span class='t-num mastery-pct'>" + (m.learned ? pct + '%' : '—') + '</span></div>' +
          "<div class='t-muted'>已掌握 " + m.mastered + ' / 已学 ' + m.learned + '（整册共 ' + m.total + ' 个知识点）</div></div>';
      });
      h += '</section>';

      /* 本周打卡 */
      h += "<section class='card checkin-card row between'>" +
        "<span class='col' style='gap:2px'><span class='t-body' style='font-weight:600'>本周学习</span>" +
        "<span class='t-muted'>" + ws.daysActive + ' / 7 天</span></span>' +
        XDY.svg.checkinDots(ws.mask) + '</section>';

      /* 薄弱知识点 */
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>薄弱知识点</span>" + XDY.svg.underline('#FF4D6D') + '</div></div>';
      if (!weak.length) {
        h += "<div class='card empty-state col' style='padding:16px'><div class='t-meta'>暂时没有薄弱知识点，继续保持 ✦</div></div>";
      } else {
        weak.forEach(function (w) {
          h += "<button class='card pressable weak-row' data-weak='" + w.topic.id + "'>" +
            "<span class='badge' style='background:" + XDY.subjectColor(w.topic.subject) + "'>" + XDY.subjectName(w.topic.subject) + '</span>' +
            "<span class='col grow' style='gap:2px;text-align:left'><span class='t-body' style='font-weight:700'>" + XDY.esc(w.topic.name) + '</span>' +
            "<span class='t-muted'>" + (w.count > 1 ? w.count + ' 道错题' : '1 道错题') + ' · 共错 ' + w.errors + ' 次</span></span>' +
            "<span class='t-meta'>去练习 →</span></button>";
        });
      }

      /* 入口 */
      h += "<button class='card pressable entry-card row between' id='goto-wrong' style='width:100%;text-align:left'>" +
        "<span class='row' style='gap:8px'><span class='badge " + (ctx.wrongCount ? 'error' : 'done') + "'>" + ctx.wrongCount + ' 道</span>' +
        "<span class='t-body' style='font-weight:700'>错题本</span></span>" +
        "<span class='t-body' style='font-weight:600'>去订正 →</span></button>";

      h += "<button class='card pressable entry-card row between' id='goto-parent' style='width:100%;text-align:left'>" +
        "<span class='row' style='gap:8px'>" + XDY.svg.pencil +
        "<span class='t-body' style='font-weight:700'>家长中心</span></span>" +
        "<span class='t-body' style='font-weight:600'>进入 →</span></button>";

      h += "<button class='card pressable entry-card row between' id='goto-about' style='width:100%;text-align:left'>" +
        "<span class='row' style='gap:8px'><span class='badge'>关于</span>" +
        "<span class='t-body' style='font-weight:700'>关于与数据来源</span></span>" +
        "<span class='t-body' style='font-weight:600'>查看 →</span></button>";

      return h;
    },

    bind: function (root, ctx) {
      var wb = root.querySelector('#week-btn');
      if (wb) wb.addEventListener('click', function () {
        XDY.view.weekOffset = XDY.view.weekOffset === 0 ? -1 : 0;
        XDY.log('report_week_switch', { weekOffset: XDY.view.weekOffset });
        XDY.render();
        XDY.toast(XDY.view.weekOffset === 0 ? '已切到本周' : '已切到上周');
      });
      root.querySelectorAll('[data-weak]').forEach(function (btn) {
        btn.addEventListener('click', function () { XDY.go('topic', btn.getAttribute('data-weak')); });
      });
      var gw = root.querySelector('#goto-wrong');
      if (gw) gw.addEventListener('click', function () { XDY.go('wrong'); });
      var ga = root.querySelector('#goto-about');
      if (ga) ga.addEventListener('click', function () { XDY.go('about'); });
      var ge = root.querySelector('#goto-exam');
      if (ge) ge.addEventListener('click', function () { XDY.go('exam'); });
      var gp = root.querySelector('#goto-parent');
      if (gp) gp.addEventListener('click', function () {
        XDY.parentGate('进入家长中心需要验证', function () { XDY.go('parent'); });
      });
    }
  };
})();
