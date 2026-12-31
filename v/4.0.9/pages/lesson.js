/* V3.1 · 课本同步练（聪聪学堂）课次页 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  window.Pages.lesson = {
    render: function (ctx) {
      var lid = ctx.params.id;
      var l = lid ? XDY.sync.lesson(lid) : null;
      if (!l && lid && XDY.load && XDY.load.volumeOfLesson) {
        var needVol = XDY.load.volumeOfLesson(lid);
        if (needVol && !XDY.sync.loaded(needVol)) {
          return XDY.subHeader('课本同步练') +
            "<div class='card empty-state col lesson-loading'><div class='t-display t-26'>正在加载这一课…</div>" +
            "<div class='t-meta'>题目较多，稍等片刻。</div></div>";
        }
      }
      if (!l) {
        return XDY.subHeader('课本同步练') +
          "<div class='card empty-state col'><div class='t-display t-26'>找不到这一课</div>" +
          "<div class='t-meta'>返回教材目录重新选择吧。</div></div>";
      }
      var vol = XDY.data.volume(l.volumeId);
      var subj = XDY.data.subject(l.subject);
      var kn = l.knowledge;

      var h = XDY.subHeader('课本同步练');
      h += "<div class='t-muted crumb'>" + (subj ? subj.name : '') + ' · ' + (vol ? vol.title : '') + (l.unitTitle ? ' · ' + XDY.esc(l.unitTitle) : '') + '</div>';
      h += "<div class='row' style='gap:8px;align-items:flex-start'><span class='t-display t-24' style='flex:1 1 auto'>" + XDY.esc(l.title) + '</span>' +
        "<span class='badge" + (l.kind === 'exam' ? ' soon' : '') + "'>" + (l.kind === 'exam' ? '单元挑战' : '同步练') + '</span></div>';
      h += "<div class='chips-row'><span class='badge'>" + l.questions.length + ' 道题</span>' +
        (kn && kn.core ? "<span class='badge done'>有讲解</span>" : '') + '</div>';

      /* 课文原文（聪聪学堂 passages，构建时按课文标题挂到课次） */
      var psg = l.passages || [];
      if (psg.length) {
        var psgNames = psg.map(function (p) { return '《' + p.title + '》'; }).join(' ');
        h += "<section class='card info-card col passage-card'>" +
          "<details class='passage-details' open>" +
          "<summary class='passage-sum'><span class='t-title'>课文原文</span>" +
          "<span class='passage-sum-right'><span class='t-meta'>" + XDY.esc(psgNames) + "</span>" +
          "<span class='passage-arrow' aria-hidden='true'>▾</span></span></summary>" +
          "<div class='passage-list'>";
        psg.forEach(function (p) {
          h += "<div class='passage-item'>" +
            "<div class='passage-head'><span class='passage-name'>" + XDY.esc(p.title) + '</span>' +
            (p.author ? "<span class='t-meta'>" + XDY.esc(p.author) + '</span>' : '') + '</div>';
          if (p.kind === 'poem' || p.kind === 'ancient_poem') {
            (p.sentences || []).forEach(function (s) { h += "<div class='passage-line'>" + XDY.esc(s) + '</div>'; });
          } else {
            h += "<p class='passage-text'>" + XDY.esc((p.sentences || []).join('')) + '</p>';
          }
          h += '</div>';
        });
        h += '</div></details></section>';
      }

      /* 预习卡（有 handout 的课文） */
      psg.forEach(function (p) { h += XDY.handoutCard(p); });

      if (kn && (kn.core || kn.formula || kn.tips || (kn.mistakes && kn.mistakes.length))) {
        h += "<section class='card info-card col'>" +
          "<div class='row between'><span class='t-title'>先看讲解</span><span class='badge'>聪聪学堂</span></div>";
        if (kn.core) h += "<div class='t-body'>" + XDY.esc(kn.core) + '</div>';
        if (kn.formula) h += "<div class='diag-box'><div class='t-muted'>口诀 / 公式</div><div class='t-body' style='font-weight:600'>" + XDY.esc(kn.formula) + '</div></div>';
        if (kn.tips) h += "<div class='t-meta'>小提示：" + XDY.esc(kn.tips) + '</div>';
        if (kn.mistakes && kn.mistakes.length) {
          h += "<div class='t-title' style='margin-top:4px'>容易出错的地方</div>";
          kn.mistakes.forEach(function (m) {
            h += "<div class='check-item'><span class='check-ico' style='flex:0 0 20px'>" + XDY.svg.cross + '</span><span class="t-body">' + XDY.esc(m) + '</span></div>';
          });
        }
        h += '</section>';
      } else {
        h += "<div class='card empty-state col' style='padding:16px'><div class='t-meta'>这一课是练习检验，没有单独的讲解，直接开始吧。</div></div>";
      }

      h += "<div class='bottom-cta'>" +
        "<button class='cta' id='start-sync'><span class='t-display'>开始练习 · " + l.questions.length + ' 题</span></button>' +
        "<div class='t-muted' style='text-align:center;margin-top:8px'>题目与讲解来自「聪聪学堂」，仅限非商业使用</div></div>";
      return h;
    },

    bind: function (root, ctx) {
      var lid = ctx.params.id;
      if (lid && !XDY.sync.lesson(lid) && XDY.load && XDY.load.volumeOfLesson) {
        var needVol = XDY.load.volumeOfLesson(lid);
        if (needVol && !XDY.sync.loaded(needVol)) {
          XDY.load.volume(needVol).then(function (ok) {
            if (ok) XDY.render();
            else XDY.toast('这一课的题目加载失败，检查网络后重试');
          });
          return;
        }
      }
      var start = root.querySelector('#start-sync');
      if (start) start.addEventListener('click', function () {
        XDY.view.practiceInit = { mode: 'sync', lessonId: lid };
        XDY.log('practice_start', { lessonId: lid, mode: 'sync' });
        XDY.go('practice', 'lesson:' + lid);
      });
    }
  };
})();
