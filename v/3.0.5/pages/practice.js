/* V3 · 练习流（单选 / 数字填空 / 错题复习） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  var KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];

  function answerText(q) {
    if (q.type === 'choice') {
      var hit = null;
      (q.choices || []).forEach(function (c) { if (c.key === q.answer) hit = c; });
      return hit ? q.answer + '. ' + (hit.text || '') : q.answer;
    }
    return q.answer + (String(q.answer).indexOf(',') >= 0 ? '（用逗号隔开）' : '');
  }

  function makeSession(ctx) {
    var hashKey = location.hash;
    var prev = XDY.view.practice;
    if (prev && prev.key === hashKey) return prev;

    var init = XDY.view.practiceInit || {};
    var session;
    if (ctx.params.id === 'review') {
      var list;
      if (init.qids && init.qids.length) {
        list = [];
        init.qids.forEach(function (qid) {
          var ref = XDY.data.questionById(qid);
          if (!ref) return;
          var w = ctx.state.wrong[qid];
          list.push({
            q: ref.q, topicId: (w && w.topicId) || ref.topicId,
            topicName: (XDY.data.topic((w && w.topicId) || ref.topicId) || {}).name || '', review: true
          });
        });
      } else {
        list = XDY.wrongList(ctx.child.id).slice(0, 3).map(function (w) {
          return { q: w.question, topicId: w.topicId, topicName: w.topic.name, review: true };
        });
      }
      session = {
        key: hashKey, mode: 'review', topicId: null, questions: list,
        idx: 0, input: '', state: list.length ? 'answering' : 'empty',
        picked: null, correct: null, answers: []
      };
    } else {
      var topicId = ctx.params.id;
      var t = XDY.data.topic(topicId);
      var qs = XDY.pickQuestions(topicId);
      var arr = qs.map(function (q) {
        return { q: q, topicId: topicId, topicName: t ? t.name : '', review: false };
      });
      session = {
        key: hashKey, mode: 'learn', topicId: topicId, questions: arr,
        idx: 0, input: '', state: arr.length ? 'answering' : 'empty',
        picked: null, correct: null, answers: []
      };
    }
    XDY.view.practice = session;
    return session;
  }

  function frameTitle(session) {
    return session.mode === 'review' ? '错题复习' : '练习';
  }

  function renderDots(session) {
    var out = "<div class='p-dots' aria-hidden='true'>";
    session.questions.forEach(function (item, i) {
      var cls = 'p-dot';
      if (i < session.answers.length) cls += session.answers[i].correct ? ' ok' : ' bad';
      else if (i === session.idx) cls += ' active';
      out += "<span class='" + cls + "'></span>";
    });
    return out + '</div>';
  }

  function renderProgress(session) {
    var item = session.questions[session.idx];
    return "<div class='row between' style='min-height:32px'>" +
      "<span class='t-body' style='font-weight:700'>" + XDY.esc(item.topicName || '') + '</span>' +
      "<span class='t-num t-meta' style='font-size:14px'>第 " + (session.idx + 1) + ' / ' + session.questions.length + ' 题</span></div>' +
      renderDots(session);
  }

  function renderChoices(session, q) {
    var checked = session.state === 'checked';
    var h = "<div class='choices' role='group'>";
    (q.choices || []).forEach(function (c) {
      var cls = 'choice';
      if (checked) {
        if (c.key === q.answer) cls += ' correct';
        else if (c.key === session.picked) cls += ' wrong';
      } else if (c.key === session.picked) cls += ' picked';
      var inner = "<span class='choice-key'>" + c.key + '</span>';
      if (c.figure) inner += "<span class='choice-figure'>" + c.figure + '</span>';
      if (!q.hideChoiceText && c.text) inner += "<span class='choice-text'>" + XDY.esc(c.text) + '</span>';
      h += "<button class='" + cls + "' data-choice='" + c.key + "'" + (checked ? ' disabled' : '') + '>' + inner + '</button>';
    });
    return h + '</div>';
  }

  function renderNumeric(session, q) {
    var checked = session.state === 'checked';
    var h = "<div class='answer-box" + (checked ? (session.correct ? ' ok' : ' bad') : '') + "'>" +
      (session.input ? XDY.esc(session.input) : "<span class='answer-ph'>在这里输入答案</span>") + '</div>';
    if (!checked) {
      h += "<div class='keypad' role='group' aria-label='数字键盘'>";
      KEYS.forEach(function (k) {
        if (k === '⌫') h += "<button class='key key-util' data-bksp='1' aria-label='删除'>⌫</button>";
        else h += "<button class='key' data-key='" + k + "'>" + k + '</button>';
      });
      h += '</div>';
      h += "<div class='row' style='gap:8px'>" +
        "<button class='key key-util grow' data-key='/'>/</button>" +
        "<button class='key key-util grow' data-key=','>,</button>" +
        "<button class='key key-util grow' data-key='-'>-</button></div>";
      h += "<button class='cta' id='confirm-num' style='margin-top:10px'><span class='t-display'>确认答案</span></button>";
    }
    return h;
  }

  function renderFeedback(session, q) {
    if (session.state !== 'checked') return '';
    var ok = session.correct;
    var h = "<section class='feedback " + (ok ? 'ok' : 'bad') + " col' aria-live='polite'>" +
      "<div class='row' style='gap:8px'>" + (ok ? XDY.svg.check : XDY.svg.cross) +
      "<span class='fb-title'>" + (ok ? '答对了！' : '再想想～正确答案是 ' + XDY.esc(answerText(q))) + '</span></div>';
    if (q.explanation) h += "<div class='t-body fb-explain'>" + XDY.esc(q.explanation) + '</div>';
    if (!ok && session.mode === 'learn') h += "<div class='t-muted'>这道题已收进错题本，之后要重做哦。</div>";
    if (!ok && session.mode === 'review') h += "<div class='t-muted'>别着急，这道题还会留在错题本里。</div>";
    h += '</section>';
    return h;
  }

  function renderQuestion(session) {
    var item = session.questions[session.idx];
    var q = item.q;
    var checked = session.state === 'checked';
    var isLast = session.idx === session.questions.length - 1;

    var h = XDY.subHeader(frameTitle(session));
    h += "<div class='q-head'>" + renderProgress(session) + '</div>';
    h += "<section class='card q-card col'>" +
      "<div class='row' style='gap:6px'><span class='badge'>" + XDY.labels.difficultyOf(q.difficulty) + '</span>' +
      "<span class='badge'>" + (q.type === 'choice' ? '选择题' : '填空题') + '</span></div>' +
      "<div class='q-prompt'>" + XDY.esc(q.prompt) + '</div>' +
      (q.figure ? "<div class='q-figure'>" + q.figure + '</div>' : '') +
      (q.type === 'choice' ? renderChoices(session, q) : renderNumeric(session, q)) +
      '</section>';
    h += renderFeedback(session, q);
    if (checked) {
      h += "<div class='bottom-cta'><button class='cta' id='next-q'><span class='t-display'>" + (isLast ? '看结果' : '下一题') + '</span></button></div>';
    }
    return h;
  }

  function renderResult(session, ctx) {
    var total = session.questions.length;
    var right = session.answers.filter(function (a) { return a.correct; }).length;
    var h = XDY.subHeader(frameTitle(session));

    h += "<section class='card result-hero col'>" +
      "<div class='t-meta'>" + (session.mode === 'review' ? '错题复习完成' : '练习完成') + '</div>' +
      "<div class='t-num result-score'>" + right + ' / ' + total + '</div>' +
      "<div class='t-display t-24'>" + (right === total ? '太棒了，全对！' : right === 0 ? '没关系，再试一次' : '完成啦，继续加油') + '</div>';
    if (session.mode === 'learn' && session.topicId) {
      var st = XDY.state.get(ctx.child.id);
      var ts = XDY.topicStatus(st, session.topicId);
      h += "<div class='row center'><span class='badge " + (ts === 'm' ? 'done' : 'soon') + "'>这个知识点：" + XDY.labels.statusOf(ts) + '</span></div>';
    }
    h += '</section>';

    h += "<section class='card info-card col'><div class='t-title'>答题回顾</div>";
    session.answers.forEach(function (a, i) {
      h += "<div class='result-item'>" + (a.correct ? XDY.svg.check : XDY.svg.cross) +
        "<span class='t-body'>第 " + (i + 1) + ' 题 ' + (a.correct ? '答对' : '答错') + '</span></div>';
    });
    h += '</section>';

    h += "<div class='bottom-cta row' style='gap:10px'>" +
      "<button class='badge grow' id='again-btn' style='min-height:52px;justify-content:center'>再练一次</button>" +
      "<button class='cta grow' id='finish-btn' style='width:auto'><span class='t-display'>" + (session.mode === 'review' ? '回错题本' : '回今天') + '</span></button></div>';
    return h;
  }

  function renderEmpty(session) {
    return XDY.subHeader(frameTitle(session)) +
      "<div class='card empty-state col'><div class='t-display t-26'>这里暂时没有题目</div>" +
      "<div class='t-meta'>回教材目录挑一个知识点来练吧。</div></div>";
  }

  window.Pages.practice = {
    render: function (ctx) {
      var session = makeSession(ctx);
      if (session.state === 'result') return renderResult(session, ctx);
      if (session.state === 'empty') return renderEmpty(session);
      return renderQuestion(session);
    },

    bind: function (root, ctx) {
      var session = makeSession(ctx);
      var childId = ctx.child.id;

      function submit(raw) {
        if (session.state !== 'answering') return;
        var item = session.questions[session.idx];
        var q = item.q;
        var ok = XDY.isCorrect(q, raw);
        session.picked = q.type === 'choice' ? raw : null;
        session.input = q.type === 'numeric' ? String(raw) : '';
        session.correct = ok;
        session.state = 'checked';
        session.answers.push({ qid: q.id, correct: ok, prompt: q.prompt });
        XDY.recordAnswer(childId, item.topicId, q.id, ok);
        XDY.log('answer', { topicId: item.topicId, qid: q.id, ok: ok, mode: session.mode });
        XDY.render();
      }

      root.querySelectorAll('[data-choice]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          submit(btn.getAttribute('data-choice'));
        });
      });

      root.querySelectorAll('[data-key]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.state !== 'answering') return;
          var k = btn.getAttribute('data-key');
          if (session.input.length >= 12) return;
          var last = session.input.slice(-1);
          if ((k === '.' || k === '/' || k === ',') && (session.input === '' || '.,/-'.indexOf(last) >= 0)) return;
          if (k === '-' && session.input !== '') return;
          session.input += k;
          XDY.render();
        });
      });

      root.querySelectorAll('[data-bksp]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.state !== 'answering') return;
          session.input = session.input.slice(0, -1);
          XDY.render();
        });
      });

      var confirm = root.querySelector('#confirm-num');
      if (confirm) confirm.addEventListener('click', function () {
        if (!session.input) { XDY.toast('先输入答案哦'); return; }
        submit(session.input);
      });

      var next = root.querySelector('#next-q');
      if (next) next.addEventListener('click', function () {
        if (session.idx + 1 < session.questions.length) {
          session.idx += 1;
          session.state = 'answering';
          session.picked = null;
          session.correct = null;
          session.input = '';
        } else {
          session.state = 'result';
        }
        XDY.render();
      });

      var again = root.querySelector('#again-btn');
      if (again) again.addEventListener('click', function () {
        XDY.view.practice = null;
        XDY.render();
      });

      var finish = root.querySelector('#finish-btn');
      if (finish) finish.addEventListener('click', function () {
        var mode = session.mode;
        XDY.view.practice = null;
        XDY.go(mode === 'review' ? 'wrong' : 'today');
      });
    }
  };
})();
