/* V4.0 · 练习流：选择 / 判断 / 数字 / 文字 / 连线 / 排序 / 分步计算 / 开放题
 * 模式：知识点练习 learn、错题复习 review、同步练 sync、课外拓展 extra、考核 exam
 * 能力：提示阶梯、草稿纸、错因标注、题目报错、计时、每日时长限制与休息提醒
 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  var KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'];
  var TYPE_LABEL = {
    choice: '选择题', true_false: '判断题', numeric: '填空题', text: '填空题',
    matching: '连线题', word_order: '排序题', steps: '分步计算', open: '开放题'
  };
  var REPORT_KINDS = [
    { id: 'error', name: '答案或解析有误' },
    { id: 'unclear', name: '题目看不懂' },
    { id: 'image', name: '图片或符号缺失' },
    { id: 'other', name: '其他问题' }
  ];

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
    if (q.type === 'steps' && q.steps && q.steps.length) {
      return q.steps.map(function (s) { return s.answer; }).join(' → ');
    }
    if (q.type === 'open') return q.ref || '';
    if (q.type === 'matching' || q.type === 'word_order') {
      return String(q.answer || '').replace(/,/g, ' ');
    }
    return String(q.answer == null ? '' : q.answer);
  }

  function freshSession() {
    return {
      key: location.hash, idx: 0, input: '', picked: null, correct: null, answers: [],
      match: {}, order: [], hint: 0, stepDone: [], openText: '', scratch: false,
      scratchImg: null, qStart: Date.now(), pendingTag: null
    };
  }

  function makeSession(ctx) {
    var hashKey = location.hash;
    var prev = XDY.view.practice;
    if (prev && prev.key === hashKey) return prev;

    var init = XDY.view.practiceInit || {};
    var base = freshSession();
    var pid = ctx.params.id;
    var session;

    if (pid === 'review') {
      var list;
      if (init.qids && init.qids.length) {
        list = [];
        init.qids.forEach(function (qid) {
          var ref = XDY.data.findQuestion(ctx.state, qid);
          if (!ref) return;
          var w = ctx.state.wrong[qid];
          var tid = (XDY.data.questionById(qid) && ref.topicId) || (w && w.topicId) || ref.topicId;
          list.push({ q: ref.q, topicId: tid, topicName: (XDY.data.topic(tid) || {}).name || '错题', review: true });
        });
      } else {
        var today = XDY.todayKey();
        var all = XDY.wrongList(ctx.child.id);
        var due = all.filter(function (w) { return !w.due || w.due <= today; });
        list = (due.length ? due : all).slice(0, 5).map(function (w) {
          return { q: w.question, topicId: w.topicId, topicName: w.topic.name, review: true };
        });
      }
      session = Object.assign(base, { mode: 'review', topicId: null, questions: list, state: list.length ? 'answering' : 'empty' });
    } else if (pid && pid.indexOf('exam:') === 0) {
      var key = pid.slice(5);
      var type = key.indexOf('m:') === 0 ? 'month' : 'week';
      var rec = XDY.exam.get(ctx.child.id, key);
      if (!rec) {
        rec = XDY.exam.start(ctx.child.id, type);
        key = rec.key;
        hashKey = location.hash;
      }
      var qs = rec.qs.map(function (q) {
        return {
          q: q, topicId: 'exam:' + key,
          topicName: q.pool === 'out' ? '课外挑战' : XDY.subjectName(q.subject || 'mixed'),
          review: false, exam: true
        };
      });
      var answered = [];
      var firstOpen = qs.length;
      qs.forEach(function (it, i) {
        var a = rec.answers && rec.answers[i];
        if (a) answered[i] = { qid: it.q.id, correct: !!a.ok, picked: a.picked };
        else if (firstOpen === qs.length) firstOpen = i;
      });
      var st = qs.length ? (firstOpen >= qs.length ? 'result' : 'answering') : 'empty';
      session = Object.assign(base, {
        key: location.hash, mode: 'exam', examKey: key, examType: type,
        topicId: 'exam:' + key, questions: qs, answers: answered, idx: Math.min(firstOpen, Math.max(0, qs.length - 1)),
        state: st, examResult: st === 'result' ? XDY.exam.get(ctx.child.id, key) : null
      });
    } else if (pid && pid.indexOf('lesson:') === 0) {
      var lid = pid.slice(7);
      var lesson = XDY.sync ? XDY.sync.lesson(lid) : null;
      var sq = lesson ? shuffle(lesson.questions || []).map(function (q) {
        return { q: q, topicId: 'sync:' + lid, topicName: lesson.title, review: false, sync: true };
      }) : [];
      session = Object.assign(base, { mode: 'sync', lessonId: lid, subject: lesson ? lesson.subject : 'chinese', volumeId: lesson ? lesson.volumeId : null, topicId: 'sync:' + lid, questions: sq, state: sq.length ? 'answering' : 'empty' });
    } else if (pid === 'extra') {
      var seed = init.seed || (String(Date.now()) + ':' + ctx.child.id);
      var ex = XDY.extra ? XDY.extra.pickExtra(ctx.child, 10, seed, []) : [];
      var eq = ex.map(function (q) {
        var tid = q.topicId || 'extra:challenge';
        return {
          q: q, topicId: tid,
          topicName: q.skillName || (q.pool === 'challenge' ? '课外挑战' : '课外拓展'),
          review: false, extra: true
        };
      });
      session = Object.assign(base, { mode: 'extra', seed: seed, topicId: null, questions: eq, state: eq.length ? 'answering' : 'empty' });
    } else {
      var topicId = pid;
      var t = XDY.data.topic(topicId);
      var arr = XDY.pickQuestions(topicId, { state: ctx.state, variants: true }).map(function (q) {
        return { q: q, topicId: q.topicId || topicId, topicName: q.variantOf ? (t ? t.name : '') + ' · 变式' : (t ? t.name : ''), review: false };
      });
      session = Object.assign(base, { mode: 'learn', topicId: topicId, questions: arr, state: arr.length ? 'answering' : 'empty' });
    }
    XDY.view.practice = session;
    return session;
  }

  function frameTitle(session) {
    if (session.mode === 'review') return '错题复习';
    if (session.mode === 'sync') return '课本同步练';
    if (session.mode === 'extra') return '课外拓展';
    if (session.mode === 'exam') return (session.examType === 'month' ? '月考' : '周考') + '进行中';
    return '练习';
  }

  function renderDots(session) {
    var out = "<div class='p-dots' aria-hidden='true'>";
    session.questions.forEach(function (item, i) {
      var cls = 'p-dot';
      var a = session.answers[i];
      if (a) cls += a.correct === null ? ' pend' : (a.correct ? ' ok' : ' bad');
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

  function renderKeypad() {
    var h = "<div class='keypad' role='group' aria-label='数字键盘'>";
    KEYS.forEach(function (k) {
      if (k === '⌫') h += "<button class='key key-util' data-bksp='1' aria-label='删除'>⌫</button>";
      else h += "<button class='key' data-key='" + k + "'>" + k + '</button>';
    });
    h += '</div>';
    h += "<div class='row' style='gap:8px'>" +
      "<button class='key key-util grow' data-key='/'>/</button>" +
      "<button class='key key-util grow' data-key=','>,</button>" +
      "<button class='key key-util grow' data-key='-'>-</button></div>";
    return h;
  }

  function renderNumeric(session, q) {
    var checked = session.state === 'checked';
    var h = "<div class='answer-box" + (checked ? (session.correct ? ' ok' : ' bad') : '') + "'>" +
      (session.input ? XDY.esc(session.input) : "<span class='answer-ph'>在这里输入答案</span>") + '</div>';
    if (!checked) {
      h += renderKeypad();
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

  /* 分步计算：逐步校验，最后一步完成即判定整题 */
  function renderSteps(session, q) {
    var checked = session.state === 'checked';
    var steps = q.steps || [];
    var cur = session.stepDone.length;
    var h = "<div class='col' style='gap:8px'>";
    steps.forEach(function (st, i) {
      if (i < cur) {
        var d = session.stepDone[i];
        h += "<div class='step-row " + (d.ok ? 'ok' : 'bad') + "'>" +
          "<span class='t-body' style='font-weight:600'>第 " + (i + 1) + ' 步：' + XDY.esc(st.prompt) + '</span>' +
          "<span class='t-num'>" + XDY.esc(d.val) + (d.ok ? ' ✓' : ' ✗ 应为 ' + XDY.esc(String(st.answer))) + '</span></div>';
      }
    });
    if (!checked && cur < steps.length) {
      h += "<div class='step-row active'><span class='t-body' style='font-weight:600'>第 " + (cur + 1) + ' 步：' + XDY.esc(steps[cur].prompt) + '</span></div>';
      h += "<div class='answer-box'>" + (session.input ? XDY.esc(session.input) : "<span class='answer-ph'>输入这一步的结果</span>") + '</div>';
      h += renderKeypad();
      h += "<button class='cta' id='confirm-step' style='margin-top:8px'><span class='t-display'>" + (cur === steps.length - 1 ? '完成' : '下一步') + '</span></button>';
    }
    return h + '</div>';
  }

  /* 开放题：提交给家长批阅，不计分不入错题本 */
  function renderOpen(session, q) {
    var checked = session.state === 'checked';
    var writing = q.kind === 'writing';
    var h = "<textarea class='input open-ans' id='open-ans' rows='" + (writing ? '10' : '4') + "' placeholder='" + (writing ? '写下你的作文，提交后家长会批阅' : '写下你的思路或答案，提交后家长会批阅') + "' " + (checked ? 'disabled' : '') + '>' + XDY.esc(session.openText || '') + '</textarea>';
    if (!checked) h += "<button class='cta' id='confirm-open' style='margin-top:4px'><span class='t-display'>提交给家长</span></button>";
    return h;
  }

  function renderScratch(session) {
    var h = "<div class='row between' style='margin-top:4px'>" +
      "<button class='badge' data-scratch='1'>" + (session.scratch ? '收起草稿纸' : '草稿纸') + '</button></div>';
    if (session.scratch) {
      h += "<canvas id='scratch' class='scratch' width='640' height='420' aria-label='草稿纸'></canvas>" +
        "<button class='badge' data-scratch-clear='1' style='align-self:flex-end'>清空草稿</button>";
    }
    return h;
  }

  function renderHint(session, q) {
    if (session.state !== 'answering') return '';
    var h = '';
    if (session.hint >= 1) h += "<div class='hint-box'>提示：" + XDY.esc(q.hint) + '</div>';
    if (session.hint >= 2) {
      var think = q.explain || q.explanation || '';
      if (think) h += "<div class='hint-box'>思路：" + XDY.esc(think) + '</div>';
    }
    if (session.mode === 'exam') return h;
    var canMore = (session.hint === 0 && q.hint) || (session.hint < 2 && (q.explain || q.explanation));
    if (canMore) {
      h += "<button class='hint-btn' data-hint='1'>" + (session.hint === 0 ? '给点提示' : '再看思路') + '</button>';
    }
    return h;
  }

  function renderFeedback(session, q) {
    if (session.state !== 'checked') return '';
    if (session.correct === null) {
      var oh = "<section class='feedback pend col' aria-live='polite'><div class='row' style='gap:8px'><span class='fb-title'>已提交给家长批阅</span></div>" +
        "<div class='t-muted'>家长在「家长中心」里可以查看并批阅。</div>";
      if (q.refReveal && q.ref) {
        oh += "<div class='fb-ref'><div class='fb-ref-title'>" + (q.kind === 'writing' ? '范文参考' : '参考答案') + '</div>' + XDY.esc(q.ref) + '</div>';
      }
      if (q.explain || q.explanation) oh += "<div class='t-body fb-explain'>" + XDY.esc(q.explain || q.explanation) + '</div>';
      return oh + '</section>';
    }
    var ok = session.correct;
    var h = "<section class='feedback " + (ok ? 'ok' : 'bad') + " col' aria-live='polite'>" +
      "<div class='row' style='gap:8px'>" + (ok ? XDY.svg.check : XDY.svg.cross) +
      "<span class='fb-title'>" + (ok ? '答对了！' : '再想想～正确答案是 ' + XDY.esc(answerText(q))) + '</span></div>';
    if (q.explain || q.explanation) h += "<div class='t-body fb-explain'>" + XDY.esc(q.explain || q.explanation) + '</div>';
    if (session.mode === 'exam') h += "<div class='t-muted'>" + (ok ? '' : '这道题会收进错题本，考后记得复习。') + '</div>';
    if (!ok && (session.mode === 'learn' || session.mode === 'sync' || session.mode === 'extra')) h += "<div class='t-muted'>这道题已收进错题本，之后要重做哦。</div>";
    if (!ok && session.mode === 'review') h += "<div class='t-muted'>别着急，这道题还会留在错题本里。</div>";
    if (!ok && session.mode !== 'exam') {
      var curTag = session.lastTag || '';
      h += "<div class='err-tags'><span class='t-meta'>错在哪：</span>";
      XDY.ERR_TAGS.forEach(function (t) {
        h += "<button class='tag-chip" + (curTag === t.id ? ' active' : '') + "' data-tag='" + t.id + "'>" + t.name + '</button>';
      });
      h += '</div>';
    }
    h += '</section>';
    return h;
  }

  function qidKey(q) { return q.id; }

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
    else if (q.type === 'steps') body = renderSteps(session, q);
    else if (q.type === 'open') body = renderOpen(session, q);
    else body = renderText(session, q);

    var needScratch = (q.type === 'numeric' || q.type === 'steps') && !checked;
    var h = XDY.subHeader(frameTitle(session));
    h += "<div class='q-head'>" + renderProgress(session) + '</div>';
    h += "<section class='card q-card col'>" +
      "<div class='row between' style='gap:6px'><span class='row' style='gap:6px'>" +
      "<span class='badge'>" + XDY.labels.difficultyOf(q.difficulty) + '</span>' +
      "<span class='badge'>" + (q.kind === 'writing' ? '习作' : (TYPE_LABEL[q.type] || '题目')) + '</span>' +
      (q.pool === 'out' ? "<span class='badge soon'>课外</span>" : '') +
      '</span>' +
      "<button class='badge' data-report='1'>报错</button></div>" +
      (q.passage ? "<div class='q-passage-wrap'>" + (q.passageTitle ? "<div class='q-passage-title'>" + XDY.esc(q.passageTitle) + '</div>' : '') + "<div class='q-passage'>" + XDY.esc(q.passage) + '</div></div>' : '') +
      "<div class='q-prompt'>" + XDY.esc(q.prompt) + '</div>' +
      (q.requirements ? "<div class='q-req-box'><div class='q-req-title'>习作要求</div>" + XDY.esc(q.requirements) + '</div>' : '') +
      (q.rubric ? "<div class='q-rubric'>" + XDY.esc(q.rubric) + '</div>' : '') +
      (q.figure ? "<div class='q-figure'>" + q.figure + '</div>' : '') +
      renderHint(session, q) +
      body +
      (needScratch ? renderScratch(session) : '') +
      '</section>';
    h += renderFeedback(session, q);
    if (checked) {
      h += "<div class='bottom-cta'><button class='cta' id='next-q'><span class='t-display'>" + (isLast ? (session.mode === 'exam' ? '交卷看结果' : '看结果') : '下一题') + '</span></button></div>';
    }
    return h;
  }

  function renderExamResult(session, ctx) {
    var rec = session.examResult || XDY.exam.get(ctx.child.id, session.examKey) || {};
    var total = (rec.qs || []).length;
    var right = rec.score || 0;
    var rate = total ? Math.round(right / total * 100) : 0;
    var bd = XDY.exam.breakdown(rec);
    var subs = ['chinese', 'math', 'english', 'mixed'];
    var h = XDY.subHeader((rec.type === 'month' ? '月考' : '周考') + '结果');
    h += "<section class='card result-hero col'>" +
      "<div class='t-meta'>" + (rec.type === 'month' ? '月考' : '周考') + ' · ' + XDY.esc(rec.key || '') + '</div>' +
      "<div class='t-num result-score'>" + right + ' / ' + total + '</div>' +
      "<div class='t-display t-24'>得分率 " + rate + '%</div>' +
      "<div class='t-meta'>" + (rate >= 90 ? '优秀，继续保持！' : rate >= 75 ? '良好，再巩固一下错题' : rate >= 60 ? '及格，错题要逐个过关' : '还需要多练练，别灰心') + '</div>' +
      '</section>';

    h += "<section class='card info-card col'><div class='t-title'>分科表现</div>";
    subs.forEach(function (sid) {
      var s = bd.bySubject[sid];
      if (!s || !s.n) return;
      var nm = sid === 'mixed' ? '综合' : XDY.subjectName(sid);
      h += "<div class='row between'><span class='t-body'>" + nm + '</span>' +
        "<span class='t-num'>" + s.ok + ' / ' + s.n + '</span></div>';
    });
    h += "<div class='divider'></div>";
    h += "<div class='row between'><span class='t-body'>课内基础</span><span class='t-num'>" + bd.byPool.in.ok + ' / ' + bd.byPool.in.n + '</span></div>';
    h += "<div class='row between'><span class='t-body'>课外拓展</span><span class='t-num'>" + bd.byPool.out.ok + ' / ' + bd.byPool.out.n + '</span></div>';
    h += '</section>';

    var wrongItems = [];
    (rec.qs || []).forEach(function (q, i) {
      var a = (rec.answers || {})[i];
      if (!a || !a.ok) wrongItems.push({ q: q, i: i, a: a });
    });
    if (wrongItems.length) {
      h += "<section class='card info-card col'><div class='t-title'>错题（已收进错题本）</div>";
      wrongItems.forEach(function (w) {
        h += "<div class='result-item col' style='align-items:flex-start;gap:2px'>" + XDY.svg.cross +
          "<span class='t-body'>第 " + (w.i + 1) + ' 题：' + XDY.esc(w.q.prompt) + '</span>' +
          "<span class='t-meta'>正确答案：" + XDY.esc(answerText(w.q)) + '</span></div>';
      });
      h += '</section>';
    }

    h += "<div class='bottom-cta row' style='gap:10px'>" +
      "<button class='badge grow' id='finish-btn' style='min-height:52px;justify-content:center'>回考核页</button>" +
      "<button class='cta grow' id='wrong-btn'><span class='t-display'>去错题本</span></button></div>";
    return h;
  }

  function renderResult(session, ctx) {
    if (session.mode === 'exam') return renderExamResult(session, ctx);
    var total = session.questions.length;
    var right = session.answers.filter(function (a) { return a && a.correct; }).length;
    var h = XDY.subHeader(frameTitle(session));
    var metaText = session.mode === 'review' ? '错题复习完成' : (session.mode === 'sync' ? '课本同步练完成' : (session.mode === 'extra' ? '课外拓展完成' : '练习完成'));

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
      if (!a) return;
      h += "<div class='result-item'>" + (a.correct === null ? "<span class='badge'>待批阅</span>" : (a.correct ? XDY.svg.check : XDY.svg.cross)) +
        "<span class='t-body'>第 " + (i + 1) + ' 题 ' + (a.correct === null ? '已提交' : (a.correct ? '答对' : '答错')) + '</span></div>';
    });
    h += '</section>';

    var finishLabel = session.mode === 'review' ? '回错题本' : (session.mode === 'sync' ? '回教材' : (session.mode === 'extra' ? '回今天' : '回今天'));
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

  function renderBlocked() {
    return XDY.subHeader('今天到此为止') +
      "<div class='card empty-state col'><div class='t-display t-26'>今天的学习时间到啦</div>" +
      "<div class='t-meta'>家长设置了每日时长上限。休息一下，明天再来吧！</div>" +
      "<button class='cta' data-goto='today' style='margin-top:8px'><span class='t-display'>回今天</span></button></div>";
  }

  /* 草稿纸：画布绑定 + 还原 */
  function bindScratch(root, session) {
    var cv = root.querySelector('#scratch');
    if (!cv) return;
    var ctx2 = cv.getContext('2d');
    if (!ctx2) return;
    ctx2.lineWidth = 3;
    ctx2.lineCap = 'round';
    ctx2.strokeStyle = '#1A1A1A';
    if (session.scratchImg) {
      var img = new Image();
      img.onload = function () { try { ctx2.drawImage(img, 0, 0, cv.width, cv.height); } catch (e) {} };
      img.src = session.scratchImg;
    }
    var drawing = false, last = null;
    function pos(e) {
      var r = cv.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * cv.width / r.width,
        y: (e.clientY - r.top) * cv.height / r.height
      };
    }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      drawing = true; last = pos(e);
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var p = pos(e);
      ctx2.beginPath(); ctx2.moveTo(last.x, last.y); ctx2.lineTo(p.x, p.y); ctx2.stroke();
      last = p;
    });
    function end() {
      if (!drawing) return;
      drawing = false;
      try { session.scratchImg = cv.toDataURL('image/png'); } catch (e) {}
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('pointerleave', end);
  }

  window.Pages.practice = {
    render: function (ctx) {
      var session = makeSession(ctx);
      if (session.state === 'result') return renderResult(session, ctx);
      if (session.state === 'empty') return renderEmpty(session);
      if (session.mode !== 'exam' && session.mode !== 'sync' && XDY.time.blocked(ctx.child.id)) return renderBlocked();
      return renderQuestion(session);
    },

    bind: function (root, ctx) {
      var session = makeSession(ctx);
      var childId = ctx.child.id;

      if (session.mode !== 'exam') {
        var restMin = (ctx.settings && ctx.settings.restEveryMin) || 0;
        if (restMin && !session.restShown && XDY.time._acc >= restMin * 60000) {
          session.restShown = true;
          XDY.time._acc = 0;
          XDY.toast('已经学了 ' + restMin + ' 分钟啦，起来活动一下眼睛吧～');
        }
      }

      var gotoBtn = root.querySelector('[data-goto]');
      if (gotoBtn) gotoBtn.addEventListener('click', function () { XDY.go(gotoBtn.getAttribute('data-goto')); });
      if (session.state === 'result' || session.state === 'empty') {
        var wb = root.querySelector('#wrong-btn');
        if (wb) wb.addEventListener('click', function () { XDY.view.practice = null; XDY.go('wrong'); });
      }

      function submit(raw, pickedRaw, forceOk) {
        if (session.state !== 'answering') return;
        var item = session.questions[session.idx];
        var q = item.q;
        var ok = forceOk == null ? XDY.isCorrect(q, raw) : !!forceOk;
        var ms = Date.now() - (session.qStart || Date.now());
        var usedHint = session.hint > 0 ? 1 : 0;
        if (q.type === 'choice' || q.type === 'true_false') session.picked = String(raw);
        if (q.type === 'numeric' || q.type === 'text') session.input = String(raw);
        session.correct = ok;
        session.state = 'checked';
        session.answers[session.idx] = { qid: q.id, correct: ok, prompt: q.prompt };
        var picked = pickedRaw != null ? pickedRaw : String(raw == null ? '' : raw).slice(0, 80);
        if (session.mode === 'exam') {
          XDY.exam.answer(childId, session.examKey, session.idx, ok, picked, { hint: usedHint, ms: ms });
        } else {
          XDY.recordAnswer(childId, item.topicId, q.id, ok, {
            difficulty: q.difficulty, hint: usedHint, ms: ms, picked: picked, tag: ok ? '' : ''
          });
        }
        if (!ok) session.lastTag = '';
        XDY.log('answer', { topicId: item.topicId, qid: q.id, ok: ok, mode: session.mode, hint: usedHint, ms: ms });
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

      var confirmStep = root.querySelector('#confirm-step');
      if (confirmStep) confirmStep.addEventListener('click', function () {
        var q = session.questions[session.idx].q;
        var cur = session.stepDone.length;
        var st = (q.steps || [])[cur];
        if (!st) return;
        if (!session.input) { XDY.toast('先输入这一步的结果哦'); return; }
        var okStep = XDY.numEqual(session.input, st.answer, st.accept || []);
        session.stepDone.push({ ok: okStep, val: session.input });
        session.input = '';
        if (session.stepDone.length >= q.steps.length) {
          var allOk = session.stepDone.every(function (x) { return x.ok; });
          var lastVal = session.stepDone[session.stepDone.length - 1].val;
          submit(lastVal, lastVal, allOk);
        } else {
          XDY.render();
        }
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

      var openInput = root.querySelector('#open-ans');
      if (openInput) {
        openInput.addEventListener('input', function () { session.openText = openInput.value; });
      }
      var confirmOpen = root.querySelector('#confirm-open');
      if (confirmOpen) confirmOpen.addEventListener('click', function () {
        var v = (session.openText || '').trim();
        if (!v) { XDY.toast('先写下你的想法哦'); return; }
        var item = session.questions[session.idx];
        var q = item.q;
        XDY.open.add(childId, { qid: q.id, topicId: item.topicId, prompt: q.prompt, text: v, ref: q.ref || answerText(q) });
        session.answers[session.idx] = { qid: q.id, correct: null, prompt: q.prompt };
        session.correct = null;
        session.state = 'checked';
        XDY.log('open_submit', { qid: q.id, mode: session.mode });
        XDY.render();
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

      /* 提示阶梯 */
      var hintBtn = root.querySelector('[data-hint]');
      if (hintBtn) hintBtn.addEventListener('click', function () {
        if (session.state !== 'answering') return;
        session.hint = Math.min(2, session.hint + 1);
        XDY.render();
      });

      /* 草稿纸 */
      var scBtn = root.querySelector('[data-scratch]');
      if (scBtn) scBtn.addEventListener('click', function () {
        session.scratch = !session.scratch;
        XDY.render();
      });
      var scClr = root.querySelector('[data-scratch-clear]');
      if (scClr) scClr.addEventListener('click', function () {
        session.scratchImg = null;
        XDY.render();
      });
      bindScratch(root, session);

      /* 错因标注 */
      root.querySelectorAll('[data-tag]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var tag = btn.getAttribute('data-tag');
          var q = session.questions[session.idx].q;
          session.lastTag = tag;
          XDY.answerTag(childId, q.id, tag);
          XDY.render();
        });
      });

      /* 报错 */
      var repBtn = root.querySelector('[data-report]');
      if (repBtn) repBtn.addEventListener('click', function () {
        var q = session.questions[session.idx].q;
        var html = "<div class='col' style='gap:8px'>";
        REPORT_KINDS.forEach(function (k) {
          html += "<button class='badge' style='min-height:44px;justify-content:flex-start' data-act='rk:" + k.id + "'>" + k.name + '</button>';
        });
        html += "<input class='input' id='rep-note' placeholder='补充说明（可不填）' autocomplete='off' />";
        html += "<button class='badge soon' style='min-height:44px' data-act='rsub'>提交反馈</button></div>";
        XDY.sheet({
          title: '这道题有问题？',
          body: '反馈会记录在家长中心，方便统一检查。',
          html: html,
          onAction: function (act) {
            if (act.indexOf('rk:') === 0) {
              var kind = act.slice(3);
              var noteEl = document.getElementById('rep-note');
              XDY.report.add(childId, { qid: q.id, kind: kind, note: noteEl ? noteEl.value : '' });
              XDY.closeSheet();
              XDY.toast('已反馈，谢谢指出问题！');
              XDY.log('report', { qid: q.id, kind: kind });
            } else if (act === 'rsub') {
              var noteEl2 = document.getElementById('rep-note');
              XDY.report.add(childId, { qid: q.id, kind: 'other', note: noteEl2 ? noteEl2.value : '' });
              XDY.closeSheet();
              XDY.toast('已反馈，谢谢指出问题！');
            }
          }
        });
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
          session.hint = 0;
          session.stepDone = [];
          session.openText = '';
          session.scratchImg = null;
          session.lastTag = '';
          session.qStart = Date.now();
        } else if (session.mode === 'exam') {
          session.examResult = XDY.exam.finish(childId, session.examKey);
          session.state = 'result';
          XDY.log('exam_finish', { key: session.examKey, score: session.examResult.score });
        } else {
          session.state = 'result';
        }
        XDY.render();
      });

      var again = root.querySelector('#again-btn');
      if (again) again.addEventListener('click', function () {
        var mode = session.mode;
        XDY.view.practice = null;
        if (mode === 'extra') XDY.view.practiceInit = { seed: String(Date.now()) + ':' + childId };
        XDY.render();
      });

      var finish = root.querySelector('#finish-btn');
      if (finish) finish.addEventListener('click', function () {
        var mode = session.mode;
        var subject = session.subject, volumeId = session.volumeId;
        XDY.view.practice = null;
        if (mode === 'review') XDY.go('wrong');
        else if (mode === 'sync') {
          if (subject) {
            XDY.view.book = { subject: subject, volumeId: volumeId, open: {}, openInit: null };
            XDY.go('textbook', subject);
          } else XDY.go('textbook');
        } else if (mode === 'exam') XDY.go('exam');
        else XDY.go('today');
      });
    }
  };
})();
