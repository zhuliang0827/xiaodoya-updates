/* V3 · 今天（首页） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  var SUB_SHORT = { chinese: '语', math: '数', english: '英' };

  window.Pages.today = {
    render: function (ctx) {
      var c = ctx.child;
      var task = ctx.task;
      var now = new Date();

      var h = XDY.topBar(ctx);

      h += "<div class='col greeting'><div class='t-display t-26'>" + XDY.greeting(now) + '，' + XDY.esc(c.name) + '</div>' +
        "<div class='t-meta'>" + XDY.dateLine(now) + ' · 今天也要加油鸭</div></div>';

      /* 今日任务 */
      if (task.kind === 'learn') {
        var t = task.topic;
        h += "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge soon'>今天学这个</span><span class='t-muted'>约 " + Math.round(XDY.data.questions(t.id).length * 1.5) + ' 分钟 · ' + XDY.data.questions(t.id).length + ' 道题</span></div>' +
          "<div class='row' style='gap:10px;align-items:flex-start'>" +
          "<span class='subject-box " + t.subject + "'>" + SUB_SHORT[t.subject] + '</span>' +
          "<div class='col grow' style='gap:3px'><div class='task-title'>" + XDY.esc(t.name) + '</div>' +
          "<div class='t-meta'>" + XDY.esc(t.chapter) + '</div></div></div>' +
          "<button class='cta' id='start-topic' data-topic='" + t.id + "'><span class='t-display'>开始学习</span></button>" +
          "</section>";
      } else if (task.kind === 'review') {
        h += "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge error'>先复习</span><span class='t-muted'>" + task.count + ' 道待巩固</span></div>' +
          "<div class='task-title'>先把错题做对，再学新知识</div>" +
          "<div class='t-meta'>错题做对 2 次就会从错题本里毕业。</div>" +
          "<button class='cta' id='start-review'><span class='t-display'>去复习 " + task.questions + ' 题</span></button>' +
          "</section>";
      } else {
        h += "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge done'>已通关</span>" + XDY.svg.star + '</div>' +
          "<div class='task-title'>这一册的知识点都掌握啦</div>" +
          "<div class='t-meta'>去教材里挑一个知识点再练练，或者换成下一册。</div>" +
          "<button class='cta' id='goto-book'><span class='t-display'>去教材看看</span></button>" +
          "</section>";
      }

      /* 本学期掌握情况 */
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>本学期掌握情况</span>" + XDY.svg.underline('#FF90E8') + '</div>' +
        "<span class='t-muted'>" + c.grade + '年级' + (c.semester === '上' ? '上册' : '下册') + '</span></div>';

      h += "<section class='card progress-card col' aria-label='本学期掌握情况'>";
      ctx.mastery.forEach(function (m) {
        var pct = m.total ? Math.round(m.mastered / m.total * 100) : 0;
        h += "<button class='subject-progress' data-goto-book='" + m.id + "'>" +
          "<div class='row between' style='gap:8px'><span class='row' style='gap:6px'>" +
          "<span class='dot-color' style='background:" + m.color + "'></span>" +
          "<span class='t-body' style='font-weight:700'>" + m.name + '</span></span>' +
          "<span class='t-meta'><span class='t-num'>" + m.mastered + '</span> / ' + m.total + ' 已掌握</span></div>' +
          "<div class='track' style='height:14px'><div class='track-fill' style='--target:" + pct + "%;background:" + m.color + "'></div></div>" +
          '</button>';
      });
      h += '</section>';

      /* 打卡 */
      h += "<button class='sticky pressable row between' id='checkin-btn' style='width:100%;min-height:48px;text-align:left'>" +
        "<span class='row' style='gap:8px'>" + XDY.svg.flame +
        "<span class='sticky-text'>连续打卡 " + ctx.streak + ' 天</span></span>' +
        "<span class='t-body' style='font-weight:600'>" + (ctx.checkinDone ? '今日已打卡 ✓' : '去打卡 →') + '</span></button>';

      return h;
    },

    bind: function (root, ctx) {
      var start = root.querySelector('#start-topic');
      if (start) start.addEventListener('click', function () {
        XDY.log('topic_open', { topicId: start.getAttribute('data-topic'), from: 'today' });
        XDY.go('topic', start.getAttribute('data-topic'));
      });
      var review = root.querySelector('#start-review');
      if (review) review.addEventListener('click', function () {
        XDY.view.practiceInit = { mode: 'review', qids: null };
        XDY.go('practice', 'review');
      });
      var book = root.querySelector('#goto-book');
      if (book) book.addEventListener('click', function () { XDY.go('textbook'); });
      root.querySelectorAll('[data-goto-book]').forEach(function (btn) {
        btn.addEventListener('click', function () { XDY.go('textbook', btn.getAttribute('data-goto-book')); });
      });

      var checkin = root.querySelector('#checkin-btn');
      if (checkin) checkin.addEventListener('click', function () {
        if (XDY.state.get(ctx.child.id).checkin.last === XDY.todayKey()) {
          XDY.toast('今天已经打过卡啦 ✓');
          return;
        }
        var res = XDY.checkin(ctx.child, ctx.state);
        XDY.log('checkin_tap', { streak: res.streak });
        XDY.render();
        XDY.toast('打卡成功！连续打卡 ' + res.streak + ' 天 ✦');
      });
    }
  };
})();
