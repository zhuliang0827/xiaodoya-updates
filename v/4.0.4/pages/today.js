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
      var wide = XDY.isWide();

      /* 问候：只保留称呼与日期 */
      var greetingHtml = "<div class='col greeting'><div class='t-display t-26'>" + XDY.greeting(now) + '，' + XDY.esc(c.name) + '</div>' +
        "<div class='t-meta'>" + XDY.dateLine(now) + '</div></div>';

      /* 今日任务：一句话说清要做什么，配一个主操作 */
      var taskHtml = '';
      if (task.kind === 'learn') {
        var t = task.topic;
        taskHtml = "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge soon'>今天学这个</span><span class='t-muted'>约 " + Math.round(XDY.data.questions(t.id).length * 1.5) + ' 分钟 · ' + XDY.data.questions(t.id).length + ' 道题</span></div>' +
          "<div class='row' style='gap:10px;align-items:flex-start'>" +
          "<span class='subject-box " + t.subject + "'>" + SUB_SHORT[t.subject] + '</span>' +
          "<div class='col grow' style='gap:3px'><div class='task-title'>" + XDY.esc(t.name) + '</div>' +
          "<div class='t-meta'>" + XDY.esc(t.chapter) + '</div></div></div>' +
          "<button class='cta' id='start-topic' data-topic='" + t.id + "'><span class='t-display'>开始学习</span></button>" +
          "</section>";
      } else if (task.kind === 'review') {
        taskHtml = "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge error'>先复习</span><span class='t-muted'>" + task.count + ' 道到期</span></div>' +
          "<div class='task-title'>复习 " + task.count + ' 道错题</div>' +
          "<button class='cta' id='start-review'><span class='t-display'>去复习 " + task.questions + ' 题</span></button>' +
          "</section>";
      } else {
        taskHtml = "<section class='card task-card col' aria-label='今日任务'>" +
          "<div class='row between'><span class='badge done'>已通关</span>" + XDY.svg.star + '</div>' +
          "<div class='task-title'>本册已通关</div>" +
          "<button class='cta' id='goto-book'><span class='t-display'>去教材看看</span></button>" +
          "</section>";
      }

      /* 今日计划：到期错题 → 到期知识点 → 新学 → 课外拓展 → 考核 */
      var plan = ctx.plan || { dueWrong: [], dueTopics: [], nextLearn: null };
      var xw = XDY.exam.current(c.id, 'week');
      var xm = XDY.exam.current(c.id, 'month');
      function examShort(label, rec) {
        if (!rec) return label + ' 未开始';
        if (rec.status === 'done') {
          var total = (rec.qs || []).length || rec.total || 1;
          return label + ' ' + Math.round((rec.score || 0) / total * 100) + '%';
        }
        return label + ' ' + Object.keys(rec.answers || {}).length + '/' + (rec.qs || []).length;
      }
      var planTitleHtml = "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>今日计划</span>" + XDY.svg.underline('#23A094') + '</div></div>';
      var planHtml = "<section class='card plan-card col' aria-label='今日计划'>" +
        "<button class='plan-row' data-plan='review'>" +
        "<span class='plan-dot " + (plan.dueWrong.length ? 'todo' : 'done') + "'></span>" +
        "<span class='plan-name'>错题复习</span>" +
        "<span class='plan-meta'>" + (plan.dueWrong.length ? plan.dueWrong.length + ' 道到期' : '无到期') + '</span>' +
        "<span class='plan-arrow'>›</span></button>" +
        "<button class='plan-row' data-plan='due'>" +
        "<span class='plan-dot " + (plan.dueTopics.length ? 'todo' : 'done') + "'></span>" +
        "<span class='plan-name'>知识点复习</span>" +
        "<span class='plan-meta'>" + (plan.dueTopics.length ? plan.dueTopics.length + ' 个到期' : '无到期') + '</span>' +
        "<span class='plan-arrow'>›</span></button>" +
        "<button class='plan-row' data-plan='learn'>" +
        "<span class='plan-dot " + (plan.nextLearn ? 'todo' : 'done') + "'></span>" +
        "<span class='plan-name'>新学</span>" +
        "<span class='plan-meta'>" + (plan.nextLearn ? XDY.esc(plan.nextLearn.topic.name) : '已学完') + '</span>' +
        "<span class='plan-arrow'>›</span></button>" +
        "<button class='plan-row' data-plan='extra'>" +
        "<span class='plan-dot todo'></span>" +
        "<span class='plan-name'>课外拓展</span>" +
        "<span class='plan-meta'>10 题</span>" +
        "<span class='plan-arrow'>›</span></button>" +
        "<button class='plan-row' data-plan='exam'>" +
        "<span class='plan-dot " + (xw && xw.status === 'done' ? 'done' : 'todo') + "'></span>" +
        "<span class='plan-name'>考核</span>" +
        "<span class='plan-meta'>" + examShort('周考', xw) + ' · ' + examShort('月考', xm) + '</span>' +
        "<span class='plan-arrow'>›</span></button>" +
        '</section>';

      /* 本学期掌握情况 */
      var masteryTitleHtml = "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>掌握情况</span>" + XDY.svg.underline('#FF90E8') + '</div>' +
        "<span class='t-muted'>" + c.grade + '年级' + (c.semester === '上' ? '上册' : '下册') + '</span></div>';
      var masteryHtml = "<section class='card progress-card col' aria-label='本学期掌握情况'>";
      ctx.mastery.forEach(function (m) {
        var pct = m.total ? Math.round(m.mastered / m.total * 100) : 0;
        masteryHtml += "<button class='subject-progress' data-goto-book='" + m.id + "'>" +
          "<div class='row between' style='gap:8px'><span class='row' style='gap:6px'>" +
          "<span class='dot-color' style='background:" + m.color + "'></span>" +
          "<span class='t-body' style='font-weight:700'>" + m.name + '</span></span>' +
          "<span class='t-meta'><span class='t-num'>" + m.mastered + '</span> / ' + m.total + '</span></div>' +
          "<div class='track' style='height:14px'><div class='track-fill' style='--target:" + pct + "%;background:" + m.color + "'></div></div>" +
          '</button>';
      });
      masteryHtml += '</section>';

      /* 打卡 */
      var checkinHtml = "<button class='sticky pressable row between' id='checkin-btn' style='width:100%;min-height:48px;text-align:left'>" +
        "<span class='row' style='gap:8px'>" + XDY.svg.flame +
        "<span class='sticky-text'>连续打卡 " + ctx.streak + ' 天</span></span>' +
        "<span class='t-body' style='font-weight:600'>" + (ctx.checkinDone ? '今日已打卡 ✓' : '去打卡 →') + '</span></button>';

      var h = XDY.topBar(ctx);
      if (wide) {
        h += "<div class='cols2 today-grid'>" +
          "<div class='col2'>" + greetingHtml + taskHtml + masteryTitleHtml + masteryHtml + '</div>' +
          "<div class='col2'>" + planTitleHtml + planHtml + checkinHtml + '</div>' +
          '</div>';
      } else {
        h += greetingHtml + taskHtml + planTitleHtml + planHtml + masteryTitleHtml + masteryHtml + checkinHtml;
      }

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
      root.querySelectorAll('[data-plan]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var kind = btn.getAttribute('data-plan');
          var plan = ctx.plan || { dueWrong: [], dueTopics: [], nextLearn: null };
          if (kind === 'review') {
            if (!plan.dueWrong.length) { XDY.toast('今天没有到期错题'); return; }
            XDY.view.practiceInit = { mode: 'review', qids: plan.dueWrong.slice(0, 5).map(function (w) { return w.qid; }) };
            XDY.go('practice', 'review');
          } else if (kind === 'due') {
            if (!plan.dueTopics.length) { XDY.toast('今天没有到期的知识点'); return; }
            XDY.go('practice', plan.dueTopics[0].id);
          } else if (kind === 'learn') {
            if (!plan.nextLearn) { XDY.toast('这一册的知识点都学完啦'); return; }
            XDY.go('topic', plan.nextLearn.topic.id);
          } else if (kind === 'extra') {
            XDY.view.practiceInit = { seed: String(Date.now()) + ':' + ctx.child.id };
            XDY.go('practice', 'extra');
          } else if (kind === 'exam') {
            XDY.go('exam');
          }
        });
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
