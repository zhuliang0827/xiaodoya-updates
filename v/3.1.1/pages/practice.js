/* V3.1 · 练习流：选择 / 判断 / 数字 / 文字填空 / 连线 / 排序（含知识点练习、错题复习、课本同步练） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  var KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];
  var TYPE_LABEL = { choice: '选择题', true_false: '判断题', numeric: '填空题', text: '填空题', matching: '连线题', word_order: '排序题' };

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function answerText(q) {
    if (q.type === 'choice') {
      var hit = null;
      (q.choices || []).forEach(function (c) { if (c.key === q.answer) hit = c; });
      return hit ? q.answer + '. ' + (hit.text || '') : q.answer;
    }
    if (q.type === 'matching' || q.type === 'word_order') {
      return String(q.answer || '').replace(/,/g, ' ');
    }
    return String(q.answer == null ? '' : q.answer);
  }

  function makeSession(ctx) {
    var hashKey = location.hash;
    var prev = XDY.view.practice;
    if (prev && prev.key === hashKey) return prev;

    var init = XDY.view.practiceInit || {};
    var base = { key: hashKey, idx: 0, input: '', picked: null, correct: null, answers: [], match: {}, order: [] };
    var pid = ctx.params.id;
    var session;

    if (pid === 'review') {
      var list;
      if (init.qids && init.qids.length) {
        list = [];
        init.qids.forEach(function (qid) {
          var ref = XDY.data.questionById(qid);
          if (!ref) return;
          var w = ctx.state.wrong[qid];
          var tid = (w && w.topicId) || ref.topicId;
          list.push({ q: ref.q, topicId: tid, topicName: (XDY.data.topic(tid) || {}).name || '', review: true });
        });
      } else {
        list = XDY.wrongList(ctx.child.id).slice(0, 3).map(function (w) {
          return { q: w.question, topicId: w.topicId, topicName: w.topic.name, review: true };
        });
      }
      session = Object.assign(base, { mode: 'review', topicId: null, questions: list, state: list.length ? 'answering' : 'empty' });
    } else if (pid && pid.indexOf('lesson:') === 0) {
      var lid = pid.slice(7);
      var lesson = XDY.sync ? XDY.sync.lesson(lid) : null;
      var sq = lesson ? shuffle(lesson.questions || []).map(function (q) {
        return { q: q, topicId: 'sync:' + lid, topicName: lesson.title, review: false, sync: true };
      }) : [];
      session = Object.assign(base, { mode: 'sync', lessonId: lid, subject: lesson ? lesson.subject : 'chinese', volumeId: lesson ? lesson.volumeId : null, topicId: 'sync:' + lid, questions: sq, state: sq.length ? 'answering' : 'empty' });
    } else {
      var topicId = pid;
      var t = XDY.data.topic(topicId);
      var arr = XDY.pickQuestions(topicId).map(function (q) {
        return { q: q, topicId: topicId, topicName: t ? t.name : '', review: false };
      });
      session = Object.assign(base, { mode: 'learn', topicId: topicId, questions: arr, state: arr.length ? 'answering' : 'empty' });
    }
    XDY.view.practice = session;
    return session;
  }

  function frameTitle(session) {
    if (session.mode === 'review') return '错题复习';
    if (session.mode === 'sync') return '课本同步练';
    return '练习';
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

  function renderText(session, q) {
    var checked = session.state === 'checked';
    var h = "<input class='input' id='text-ans' type='text' autocomplete='off' autocapitalize='off' spellcheck='false' placeholder='在这里写下答案' value='" + XDY.esc(session.input) + "'" + (checked ? ' disabled' : '') + ' style="font-size:16px;text-align:center' + (checked ? (session.correct ? ';background:#D9F3EE' : ';background:#FFE1E7') : '') + '" />';
    if (!checked) h += "<button class='cta' id='confirm-text' style='margin-top:4px'><span class='t-display'>确认答案</span></button>";
    return h;
  }

  function renderMatching(session, q) {
    var checked = session.state === 'checked';
    var keys = 'ABCDEFGH';
    var left = q.left || [], right = q.right || [];
    var h = "<div class='col' style='gap:8px'>";
    left.forEach(function (txt, i) {
      var key = keys.charAt(i);
      var sel = session.match[key] || '';
      h += "<div class='row' style='gap:8px;align-items:center'>" +
        "<span class='t-body' style='flex:0 0 46%;font-weight:600;line-height:1.3'>" + key + '. ' + XDY.esc(txt) + '</span>' +
        "<select class='input' data-match='" + key + "' style='flex:1 1 auto;min-width:0;min-height:44px;padding:6px 8px;font-size:13px'" + (checked ? ' disabled' : '') + '>' +
        "<option value=''>选配对…</option>";
      right.forEach(function (rt, j) {
        var num = String(j + 1);
        h += "<option value='" + num + "'" + (sel === num ? ' selected' : '') + '>' + num + '. ' + XDY.esc(rt) + '</option>';
      });
      h += '</select></div>';
    });
    h += '</div>';
    if (!checked) h += "<button class='cta' id='confirm-match' style='margin-top:6px'><span class='t-display'>确认配对</span></button>";
    return h;
  }

  function renderWordOrder(session, q) {
    var checked = session.state === 'checked';
    var used = {};
    session.order.forEach(function (i) { used[i] = true; });
    var h = "<div class='answer-box" + (checked ? (session.correct ? ' ok' : ' bad') : '') + "' style='min-height:56px;flex-wrap:wrap;gap:6px;justify-content:flex-start;padding:8px 10px;font-size:16px'>";
    if (session.order.length) {
      session.order.forEach(function (ci, pos) {
        h += "<button class='badge' style='background:#FFFFFF'" + (checked ? ' disabled' : '') + " data-unuse='" + pos + "'>" + XDY.esc(q.chunks[ci]) + '</button>';
      });
    } else {
      h += "<span class='answer-ph'>按顺序点下面的词块</span>";
    }
    h += '</div>';
    h += "<div class='chips-row' style='gap:8px'>";
    q.chunks.forEach(function (c, i) {
      h += "<button class='pick-chip" + (used[i] ? ' active' : '') + "' data-chunk='" + i + "'" + (checked || used[i] ? ' disabled' : '') + '>' + XDY.esc(c) + '</button>';
    });
    h += '</div>';
    if (!checked) h += "<button class='cta' id='confirm-order' style='margin-top:6px'><span class='t-display'>确认答案</span></button>";
    return h;
  }

  function renderFeedback(session, q) {
    if (session.state !== 'checked') return '';
    var ok = session.correct;
    var h = "<section class='feedback " + (ok ? 'ok' : 'bad') + " col' aria-live='polite'>" +
      "<div class='row' style='gap:8px'>" + (ok ? XDY.svg.check : XDY.svg.cross) +
      "<span class='fb-title'>" + (ok ? '答对了！' : '再想想～正确答案是 ' + XDY.esc(answerText(q))) + '</span></div>';
    if (q.explain || q.explanation) h += "<div class='t-body fb-explain'>" + XDY.esc(q.explain || q.explanation) + '</div>';
    if (!ok && (session.mode === 'learn' || session.mode === 'sync')) h += "<div class='t-muted'>这道题已收进错题本，之后要重做哦。</div>";
    if (!ok && session.mode === 'review') h += "<div class='t-muted'>别着急，这道题还会留在错题本里。</div>";
    h += '</section>';
    return h;
  }

  function renderQuestion(session) {
    var item = session.questions[session.idx];
    var q = item.q;
    var checked = session.state === 'checked';
    var isLast = session.idx === session.questions.length - 1;
    var body;
    if (q.type === 'choice') body = renderChoices(session, q);
    else if (q.type === 'true_false') body = renderChoices(session, { choices: [{ key: '对', text: '对（说法正确）' }, { key: '错', text: '错（说法不对）' }], answer: q.answer });
    else if (q.type === 'numeric') body = renderNumeric(session, q);
    else if (q.type === 'text') body = renderText(session, q);
    else if (q.type === 'matching') body = renderMatching(session, q);
    else if (q.type === 'word_order') body = renderWordOrder(session, q);
    else body = renderText(session, q);

    var h = XDY.subHeader(frameTitle(session));
    h += "<div class='q-head'>" + renderProgress(session) + '</div>';
    h += "<section class='card q-card col'>" +
      "<div class='row' style='gap:6px'><span class='badge'>" + XDY.labels.difficultyOf(q.difficulty) + '</span>' +
      "<span class='badge'>" + (TYPE_LABEL[q.type] || '题目') + '</span></div>' +
      "<div class='q-prompt'>" + XDY.esc(q.prompt) + '</div>' +
      (q.figure ? "<div class='q-figure'>" + q.figure + '</div>' : '') +
      (session.state === 'answering' && q.hint ? "<div class='t-muted'>提示：" + XDY.esc(q.hint) + '</div>' : '') +
      body +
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
    var metaText = session.mode === 'review' ? '错题复习完成' : (session.mode === 'sync' ? '课本同步练完成' : '练习完成');

    h += "<section class='card result-hero col'>" +
      "<div class='t-meta'>" + metaText + '</div>' +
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

    var finishLabel = session.mode === 'review' ? '回错题本' : (session.mode === 'sync' ? '回教材' : '回今天');
    h += "<div class='bottom-cta row' style='gap:10px'>" +
      "<button class='badge grow' id='again-btn' style='min-height:52px;justify-content:center'>再练一次</button>" +
      "<button class='cta grow' id='finish-btn' style='width:auto'><span class='t-display'>" + finishLabel + '</span></button></div>';
    return h;
  }

  function renderEmpty(session) {
    return XDY.subHeader(frameTitle(session)) +
      "<div class='card empty-state col'><div class='t-display t-26'>这里暂时没有题目</div>" +
      "<div class='t-meta'>回教材目录挑一个知识点或同步练来练吧。</div></div>";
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
        session.picked = (q.type === 'choice' || q.type === 'true_false') ? String(raw) : null;
        if (q.type === 'numeric' || q.type === 'text') session.input = String(raw);
        session.correct = ok;
        session.state = 'checked';
        session.answers.push({ qid: q.id, correct: ok, prompt: q.prompt });
        XDY.recordAnswer(childId, item.topicId, q.id, ok);
        XDY.log('answer', { topicId: item.topicId, qid: q.id, ok: ok, mode: session.mode });
        XDY.render();
      }

      root.querySelectorAll('[data-choice]').forEach(function (btn) {
        btn.addEventListener('click', function () { submit(btn.getAttribute('data-choice')); });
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

      var textInput = root.querySelector('#text-ans');
      if (textInput) {
        textInput.addEventListener('input', function () { session.input = textInput.value; });
        textInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var b = root.querySelector('#confirm-text'); if (b) b.click(); } });
      }
      var confirmText = root.querySelector('#confirm-text');
      if (confirmText) confirmText.addEventListener('click', function () {
        var v = (session.input || '').trim();
        if (!v) { XDY.toast('先写下答案哦'); return; }
        submit(v);
      });

      root.querySelectorAll('[data-match]').forEach(function (sel) {
        sel.addEventListener('change', function () { session.match[sel.getAttribute('data-match')] = sel.value; });
      });
      var confirmMatch = root.querySelector('#confirm-match');
      if (confirmMatch) confirmMatch.addEventListener('click', function () {
        var keys = 'ABCDEFGH'.slice(0, (session.questions[session.idx].q.left || []).length).split('');
        var pairs = [];
        for (var i = 0; i < keys.length; i++) {
          var v = session.match[keys[i]];
          if (!v) { XDY.toast('每一行都选一个配对再确认'); return; }
          pairs.push(keys[i] + '-' + v);
        }
        submit(pairs.join(','));
      });

      root.querySelectorAll('[data-chunk]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.state !== 'answering') return;
          var q = session.questions[session.idx].q;
          var i = Number(btn.getAttribute('data-chunk'));
          if (session.order.indexOf(i) >= 0 || session.order.length >= q.chunks.length) return;
          session.order.push(i);
          XDY.render();
        });
      });
      root.querySelectorAll('[data-unuse]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (session.state !== 'answering') return;
          session.order.splice(Number(btn.getAttribute('data-unuse')), 1);
          XDY.render();
        });
      });
      var confirmOrder = root.querySelector('#confirm-order');
      if (confirmOrder) confirmOrder.addEventListener('click', function () {
        var q = session.questions[session.idx].q;
        if (session.order.length < q.chunks.length) { XDY.toast('把下面的词块都用上哦'); return; }
        submit(session.order.map(function (i) { return q.chunks[i]; }).join(','));
      });

      var next = root.querySelector('#next-q');
      if (next) next.addEventListener('click', function () {
        if (session.idx + 1 < session.questions.length) {
          session.idx += 1;
          session.state = 'answering';
          session.picked = null;
          session.correct = null;
          session.input = '';
          session.match = {};
          session.order = [];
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
        var lessonId = session.lessonId;
        var subject = session.subject, volumeId = session.volumeId;
        XDY.view.practice = null;
        if (mode === 'review') XDY.go('wrong');
        else if (mode === 'sync') {
          if (subject) {
            XDY.view.book = { subject: subject, volumeId: volumeId, open: {}, openInit: null };
            XDY.go('textbook', subject);
          } else XDY.go('textbook');
        } else XDY.go('today');
      });
    }
  };
})();
