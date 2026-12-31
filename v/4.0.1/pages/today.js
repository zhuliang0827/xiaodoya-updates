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

      /* 今日计划：到期错题 → 到期知识点 → 新学 → 课外拓展 → 考核 */
      var plan = ctx.plan || { dueWrong: [], dueTopics: [], nextLearn: null };
      var limit = (ctx.settings || XDY.parent.get(c.id)).dailyLimitMin;
      var xw = XDY.exam.current(c.id, 'week');
      var xm = XDY.exam.current(c.id, 'month');
      function examLine(label, rec) {
        if (!rec) return label + ' · 未开始';
        if (rec.status === 'done') {
          var total = (rec.qs || []).length || rec.total || 1;
          return label + ' · 已完成 ' + Math.round((rec.score || 0) / total * 100) + '%';
        }
        return label + ' · 进行中 ' + Object.keys(rec.answers || {}).length + '/' + (rec.qs || []).length;
      }
      h += "<div class='row between section-title'><div class='row' style='gap:8px'>" +
        "<span class='t-display t-22'>今日计划</span>" + XDY.svg.underline('#23A094') + '</div>' +
        "<span class='t-muted'>" + (limit ? '每日上限 ' + limit + ' 分钟' : '不限时长') + '</span></div>';
      h += "<section class='card plan-card col' aria-label='今日计划'>" +
        "<button class='plan-row' data-plan='review'>" +
        "<span class='plan-dot " + (plan.dueWrong.length ? 'todo' : 'done') + "'></span>" +
        "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>错题复习</span>" +
        "<span class='t-muted'>" + (plan.dueWrong.length ? plan.dueWrong.length + ' 道到期，先做错题' : '今天没有到期错题') + '</span></span>' +
        "<span class='t-meta'>" + (plan.dueWrong.length ? '去复习 →' : '') + '</span></button>' +
        "<button class='plan-row' data-plan='due'>" +
        "<span class='plan-dot " + (plan.dueTopics.length ? 'todo' : 'done') + "'></span>" +
        "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>知识点复习</span>" +
        "<span class='t-muted'>" + (plan.dueTopics.length ? plan.dueTopics.length + ' 个到期：' + XDY.esc(plan.dueTopics.slice(0, 2).map(function (x) { return x.topic.name; }).join('、')) : '今天没有到期知识点') + '</span></span>' +
        "<span class='t-meta'>" + (plan.dueTopics.length ? '去复习 →' : '') + '</span></button>' +
        "<button class='plan-row' data-plan='learn'>" +
        "<span class='plan-dot " + (plan.nextLearn ? 'todo' : 'done') + "'></span>" +
        "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>新学知识点</span>" +
        "<span class='t-muted'>" + (plan.nextLearn ? XDY.esc(plan.nextLearn.topic.name) : '这一册都学完啦') + '</span></span>' +
        "<span class='t-meta'>" + (plan.nextLearn ? '去学习 →' : '') + '</span></button>' +
        "<button class='plan-row' data-plan='extra'>" +
        "<span class='plan-dot todo'></span>" +
        "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>课外拓展</span>" +
        "<span class='t-muted'>10 题：口算 + 语文英语 + 跨册挑战</span></span>" +
        "<span class='t-meta'>去练习 →</span></button>" +
        "<button class='plan-row' data-plan='exam'>" +
        "<span class='plan-dot " + (xw && xw.status === 'done' ? 'done' : 'todo') + "'></span>" +
        "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>考核</span>" +
        "<span class='t-muted'>" + examLine('周考', xw) + '；' + examLine('月考', xm) + '</span></span>' +
        "<span class='t-meta'>去考核 →</span></button>" +
        '</section>';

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
