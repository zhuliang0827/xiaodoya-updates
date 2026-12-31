/* V3 · 建档页（首启 / 修改档案） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function semLabel(s) { return s === '上' ? '上学期' : '下学期'; }

  window.Pages.onboarding = {
    render: function (ctx) {
      var editing = null;
      if (ctx.params.id) {
        ctx.children.forEach(function (c) { if (c.id === ctx.params.id) editing = c; });
      }
      var name = editing ? editing.name : '';
      var grade = editing ? editing.grade : 1;
      var sem = editing ? editing.semester : XDY.semesterNow(new Date());

      var h = "<div class='row between topbar'><span class='row' style='gap:6px'>" + XDY.svg.sprout +
        "<span class='t-display brand-name'>小豆芽</span></span>" +
        (editing ? "<button class='badge' data-back='1' style='min-height:40px'>返回</button>" : '') + '</div>';

      h += "<div class='col onboard-intro'><div class='t-display t-30'>" + (editing ? '修改档案' : '你好，小朋友') + '</div>' +
        "<div class='t-meta onboard-lead'>" + (editing ? '改年级或册次不会清掉已学记录。' : '先选一下年级，语文、数学、英语的教材目录就按这个来。') + '</div></div>';

      h += "<form class='card onboard-card col' id='onboard-form' novalidate>";
      h += "<label class='t-title' for='child-name'>昵称</label>" +
        "<input class='input' id='child-name' name='name' type='text' maxlength='8' autocomplete='off' placeholder='例如：朵朵' value='" + XDY.esc(name) + "' />";
      h += "<div class='t-title' style='margin-top:4px'>现在读几年级？</div><div class='chip-row' id='grade-row'>";
      for (var g = 1; g <= 6; g++) {
        h += "<button type='button' class='pick-chip" + (g === grade ? ' active' : '') + "' data-grade='" + g + "'>" + g + '年级</button>';
      }
      h += '</div>';
      h += "<div class='t-title' style='margin-top:4px'>现在读哪一学期？</div><div class='chip-row' id='sem-row'>";
      ['上', '下'].forEach(function (s) {
        h += "<button type='button' class='pick-chip" + (s === sem ? ' active' : '') + "' data-sem='" + s + "'>" + semLabel(s) + '</button>';
      });
      h += '</div>';
      h += "<div class='t-meta' id='onboard-hint'>英语从三年级开始，一、二年级先学语文和数学。</div>";
      h += "<button type='submit' class='cta' style='margin-top:6px'><span class='t-display'>" + (editing ? '保存档案' : '开始学习') + '</span></button>';
      h += '</form>';
      h += "<div class='t-muted' style='text-align:center'>数据只存在这台平板上，不上传、不用登录</div>";
      return h;
    },

    bind: function (root, ctx) {
      var editing = null;
      if (ctx.params.id) ctx.children.forEach(function (c) { if (c.id === ctx.params.id) editing = c; });
      var grade = editing ? editing.grade : 1;
      var sem = editing ? editing.semester : XDY.semesterNow(new Date());
      var hint = root.querySelector('#onboard-hint');

      function updateHint() {
        if (grade < 3) hint.textContent = '英语从三年级开始，一、二年级先学语文和数学。';
        else hint.textContent = '会同时显示语文、数学、英语三科。';
      }
      updateHint();

      root.querySelectorAll('[data-grade]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          grade = Number(btn.getAttribute('data-grade'));
          root.querySelectorAll('[data-grade]').forEach(function (b) { b.classList.toggle('active', b === btn); });
          updateHint();
        });
      });
      root.querySelectorAll('[data-sem]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          sem = btn.getAttribute('data-sem');
          root.querySelectorAll('[data-sem]').forEach(function (b) { b.classList.toggle('active', b === btn); });
        });
      });

      var form = root.querySelector('#onboard-form');
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameEl = root.querySelector('#child-name');
        var nm = (nameEl.value || '').trim();
        if (!nm) { XDY.toast('先给小朋友起个昵称吧'); nameEl.focus(); return; }
        var list = XDY.children.list();
        if (editing) {
          list = list.map(function (c) {
            return c.id === editing.id ? Object.assign({}, c, { name: nm, grade: grade, semester: sem }) : c;
          });
          XDY.children.save(list);
          XDY.children.setCurrent(editing.id);
          XDY.toast('档案已保存');
          XDY.log('child_edit', { childId: editing.id, grade: grade, semester: sem });
          XDY.go('about');
        } else {
          if (list.length >= 2) { XDY.toast('最多先建两个档案哦'); XDY.go('today'); return; }
          var child = {
            id: 'c_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
            name: nm, grade: grade, semester: sem, createdAt: new Date().toISOString()
          };
          list.push(child);
          XDY.children.save(list);
          XDY.children.setCurrent(child.id);
          XDY.log('child_create', { grade: grade, semester: sem });
          XDY.toast('欢迎，' + nm + '！');
          XDY.go('today');
        }
      });
    }
  };
})();
