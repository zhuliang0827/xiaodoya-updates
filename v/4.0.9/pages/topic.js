/* V3 · 知识点学习页 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  window.Pages.topic = {
    render: function (ctx) {
      var id = ctx.params.id;
      var t = id ? XDY.data.topic(id) : null;
      if (!t) {
        return XDY.subHeader('知识点') +
          "<div class='card empty-state col'><div class='t-display t-26'>找不到这个知识点</div>" +
          "<div class='t-meta'>可能是数据版本不一致，返回教材目录重新选一个吧。</div></div>";
      }
      var subj = XDY.data.subject(t.subject);
      var vol = XDY.data.volume(t.volumeId);
      var unit = null;
      if (vol) vol.units.forEach(function (u) { if (u.id === t.unitId) unit = u; });
      var st = XDY.topicStatus(ctx.state, id);
      var qs = XDY.data.questions(id);

      var h = XDY.subHeader((subj ? subj.name : '') + ' · 知识点');
      h += "<div class='t-muted crumb'>" + (vol ? vol.title : '') + (unit ? ' · ' + XDY.esc(unit.title) : '') + '</div>';
      h += "<div class='t-display t-26'>" + XDY.esc(t.name) + '</div>';
      h += "<div class='chips-row'>" +
        "<span class='badge'>" + XDY.labels.typeOf(t.type) + '</span>' +
        (t.domain ? "<span class='badge'>" + XDY.esc(t.domain) + '</span>' : '') +
        "<span class='badge " + (st === 'm' ? 'done' : st === 'l' ? 'soon' : '') + "'>" + XDY.labels.statusOf(st) + '</span>' +
        '</div>';

      /* 课文原文（来自聪聪学堂 passages，仅语文知识点） */
      var tmeta = window.XDY_SYNC_META || {};
      var psg = (tmeta.topicPassages && tmeta.topicPassages[id]) || [];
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

      /* 掌握标准 */
      h += "<section class='card info-card col'>" +
        "<div class='row' style='gap:6px'><span class='t-title'>学会这个，我能……</span></div>";
      (t.mastery || []).forEach(function (m) {
        h += "<div class='check-item'><span class='check-ico'>" + XDY.svg.check + '</span><span class="t-body">' + XDY.esc(m) + '</span></div>';
      });
      if (!t.mastery || !t.mastery.length) h += "<div class='t-meta'>这个知识点没有列出掌握标准。</div>";
      h += '</section>';

      /* 讲解 */
      h += "<section class='card info-card col'>" +
        "<div class='t-title'>一句话讲解</div>" +
        "<div class='t-body'>" + XDY.esc(t.description || '暂无讲解。') + '</div>' +
        (t.diagnostic && t.diagnostic.q ? "<div class='diag-box'><div class='t-muted'>先想一想</div><div class='t-body' style='font-weight:600'>" + XDY.esc(t.diagnostic.q) + '</div>' +
          (t.diagnostic.a ? "<details class='diag-ans'><summary class='t-meta'>看解析</summary><div class='t-body'>" + XDY.esc(t.diagnostic.a) + '</div></details>' : '') +
          '</div>' : '') +
        '</section>';

      /* 先修 */
      if (t.prereq && t.prereq.length) {
        var shown = 0;
        var rows = '';
        t.prereq.forEach(function (p) {
          if (shown >= 3) return;
          var pt = XDY.data.topic(p.id);
          if (!pt) return;
          shown++;
          rows += "<button class='prereq-row' data-prereq='" + pt.id + "'>" +
            "<span class='col grow' style='text-align:left;gap:2px'><span class='t-body' style='font-weight:700'>" + XDY.esc(pt.name) + '</span>' +
            "<span class='t-muted'>" + XDY.esc(pt.chapter) + '</span></span>' +
            "<span class='t-meta'>" + (p.s === 'hard' ? '先修' : '相关') + ' →</span></button>';
        });
        if (rows) h += "<section class='card info-card col'><div class='t-title'>先修与相关</div>" + rows + '</section>';
      }

      /* CTA */
      h += "<div class='bottom-cta'>";
      if (qs.length) {
        h += "<button class='cta' id='start-practice'><span class='t-display'>" + (st === 'm' ? '再练一次' : '开始练习') + ' · ' + qs.length + ' 题</span></button>';
      } else {
        h += "<div class='card empty-state' style='padding:16px'><div class='t-meta'>暂无题目</div></div>";
      }
      h += '</div>';

      return h;
    },

    bind: function (root, ctx) {
      var id = ctx.params.id;
      var start = root.querySelector('#start-practice');
      if (start) start.addEventListener('click', function () {
        XDY.view.practiceInit = { mode: 'learn', topicId: id };
        XDY.log('practice_start', { topicId: id, mode: 'learn' });
        XDY.go('practice', id);
      });
      root.querySelectorAll('[data-prereq]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          XDY.go('topic', btn.getAttribute('data-prereq'));
        });
      });
    }
  };
})();
