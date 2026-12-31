/* V3 · 错题本 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function short(s, n) {
    s = String(s || '');
    return s.length > n ? s.slice(0, n) + '…' : s;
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

  window.Pages.wrong = {
    render: function (ctx) {
      var list = XDY.wrongList(ctx.child.id);
      var wide = XDY.isWide();
      var h = XDY.topBar(ctx);

      var titleHtml = "<div class='row between' style='min-height:44px'>" +
        "<div class='row' style='gap:8px'><span class='t-display t-22'>错题本</span>" + XDY.svg.underline('#FF4D6D') + '</div>' +
        "<span class='badge " + (list.length ? 'error' : 'done') + "'>" + list.length + ' 道</span></div>';

      if (!list.length) {
        return h + titleHtml +
          "<div class='card empty-state col'><div class='t-display t-26'>错题本是空的</div>" +
          "<div class='t-meta'>做错的题会收进来，做对 2 次移出。</div></div>";
      }

      var n = Math.min(3, list.length);
      var reviewBtn = "<button class='cta' id='review-all'><span class='t-display'>全部重做 · " + n + ' 题</span></button>';

      var cards = '';
      list.forEach(function (w) {
        var color = XDY.subjectColor(w.topic.subject);
        cards += "<button class='card pressable wrong-card col' data-wrong='" + w.qid + "'>" +
          "<div class='row between'><span class='badge' style='background:" + color + "'>" + XDY.subjectName(w.topic.subject) + '</span>' +
          "<span class='badge error'>错 " + w.n + ' 次</span></div>' +
          "<div class='wrong-prompt'>" + XDY.esc(short(w.question.prompt, 62)) + '</div>' +
          "<div class='t-muted'>" + XDY.esc(w.topic.name) + '</div></button>';
      });

      if (wide) {
        h += "<div class='cols2 wrong-grid'>" +
          "<div class='col2'>" + titleHtml + reviewBtn + '</div>' +
          "<div class='col2'>" + cards + '</div>' +
          '</div>';
      } else {
        h += titleHtml + cards + "<div class='bottom-cta'>" + reviewBtn + '</div>';
      }
      return h;
    },

    bind: function (root, ctx) {
      var list = XDY.wrongList(ctx.child.id);

      root.querySelectorAll('[data-wrong]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var qid = btn.getAttribute('data-wrong');
          var item = null;
          list.forEach(function (w) { if (w.qid === qid) item = w; });
          if (!item) return;
          var q = item.question;
          var html = "<div class='t-muted'>" + XDY.subjectName(item.topic.subject) + ' · ' + XDY.esc(item.topic.name) + '</div>' +
            "<div class='sheet-q card' style='box-shadow:none;padding:12px'>" +
            "<div class='q-prompt' style='font-size:15px'>" + XDY.esc(q.prompt) + '</div>' +
            (q.figure ? "<div class='q-figure'>" + q.figure + '</div>' : '') +
            "<div class='t-meta' style='margin-top:8px'>正确答案</div>" +
            "<div class='t-body' style='font-weight:700'>" + XDY.esc(answerText(q)) + '</div>' +
            (q.explanation ? "<div class='t-meta' style='margin-top:6px'>" + XDY.esc(q.explanation) + '</div>' : '') +
            '</div>' +
            "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-close='1'>先不做</button>" +
            "<button class='badge grow soon' style='min-height:46px' data-act='redo'>重做这题</button></div>";
          XDY.sheet({
            title: '错题详情',
            html: html,
            onAction: function (act) {
              if (act !== 'redo') return;
              XDY.closeSheet();
              XDY.view.practiceInit = { mode: 'review', qids: [qid] };
              XDY.log('wrong_redo', { qid: qid });
              XDY.go('practice', 'review');
            }
          });
        });
      });

      var all = root.querySelector('#review-all');
      if (all) all.addEventListener('click', function () {
        var qids = list.slice(0, 3).map(function (w) { return w.qid; });
        XDY.view.practiceInit = { mode: 'review', qids: qids };
        XDY.log('wrong_review_all', { count: qids.length });
        XDY.go('practice', 'review');
      });
    }
  };
})();
