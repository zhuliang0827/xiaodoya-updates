/* V3 · 关于与数据来源（含备份/恢复、更新、家长验证） */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  function copyText(text) {
    function legacy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', 'readonly');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, text.length);
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return !!ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(legacy);
    }
    return Promise.resolve(legacy());
  }

  function openExport() {
    var data = XDY.backup.build();
    var text = JSON.stringify(data);
    XDY.closeSheet();
    XDY.sheet({
      title: '导出备份',
      body: '把下面的文字复制下来，存到微信收藏、备忘录或发给自己；换平板或清数据后，可用「导入备份」恢复。',
      html: "<textarea class='input' id='backup-text' readonly style='min-height:140px;font-size:11px;line-height:1.4'>" + XDY.esc(text) + '</textarea>' +
        "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-close='1'>关闭</button>" +
        "<button class='badge soon grow' style='min-height:46px' data-act='copy'>复制备份</button></div>",
      onAction: function (act) {
        if (act !== 'copy') return;
        copyText(text).then(function (ok) {
          XDY.toast(ok ? '已复制备份，去粘贴保存吧' : '自动复制失败，请长按文字手动复制');
        });
      }
    });
  }

  function confirmImport(obj, info) {
    XDY.sheet({
      title: '确认恢复备份？',
      body: '备份里有 ' + info.children.length + ' 个孩子：' + info.children.join('、') +
        (info.exportedAt ? '（备份日期 ' + String(info.exportedAt).slice(0, 10) + '）' : '') +
        '。恢复后会覆盖本机现有的档案、学习进度和错题本。',
      html: "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='no'>先不恢复</button>" +
        "<button class='badge error grow' style='min-height:46px' data-act='yes'>下一步</button></div>",
      onAction: function (act) {
        if (act !== 'yes') { XDY.closeSheet(); return; }
        XDY.closeSheet();
        XDY.parentGate('恢复备份会覆盖本机数据', function () {
          try {
            var res = XDY.backup.apply(obj);
            XDY.view.practice = null;
            XDY.view.weekOffset = 0;
            XDY.view.book = { subject: null, volumeId: null, open: {} };
            XDY.toast('已恢复 ' + res.children + ' 个孩子的数据');
            XDY.go('today');
          } catch (e) {
            XDY.toast('恢复失败：' + (e.message || '数据异常'));
          }
        });
      }
    });
  }

  function openImport() {
    XDY.closeSheet();
    XDY.sheet({
      title: '导入备份',
      body: '把之前导出的备份文字粘贴到下面，或选择备份文件。导入会覆盖本机现有数据。',
      html: "<textarea class='input' id='import-text' placeholder='在这里粘贴备份文字' style='min-height:110px;font-size:11px;line-height:1.4'></textarea>" +
        "<div class='t-muted'>或者选择备份文件（.json / .txt）</div>" +
        "<input class='input' id='import-file' type='file' accept='.json,.txt,application/json,text/plain' style='min-height:42px;padding:8px;font-size:12px' />" +
        "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-close='1'>取消</button>" +
        "<button class='badge soon grow' style='min-height:46px' data-act='import'>下一步</button></div>",
      onMount: function (box) {
        var f = box.querySelector('#import-file');
        if (!f) return;
        f.addEventListener('change', function () {
          var file = f.files && f.files[0];
          if (!file) return;
          var fr = new FileReader();
          fr.onload = function () {
            var ta = box.querySelector('#import-text');
            if (ta) ta.value = String(fr.result || '');
            XDY.toast('已读取文件，点「下一步」继续');
          };
          fr.onerror = function () { XDY.toast('读取文件失败'); };
          fr.readAsText(file);
        });
      },
      onAction: function (act) {
        if (act !== 'import') return;
        var ta = document.getElementById('import-text');
        var raw = ta ? String(ta.value || '').trim() : '';
        if (!raw) { XDY.toast('先粘贴备份文字或选择备份文件'); return; }
        var obj, info;
        try {
          obj = JSON.parse(raw);
          info = XDY.backup.validate(obj);
        } catch (e) {
          XDY.toast('备份内容不对：' + (e.message || '无法解析'));
          return;
        }
        XDY.closeSheet();
        confirmImport(obj, info);
      }
    });
  }

  window.Pages.about = {
    render: function (ctx) {
      var src = ctx.source || {};
      var stats = ctx.stats || {};
      var h = XDY.subHeader('关于与数据来源');

      h += "<button class='card pressable entry-card row between' id='goto-parent' style='width:100%;text-align:left;margin-bottom:8px'>" +
        "<span class='row' style='gap:8px'><span class='badge soon'>家长</span>" +
        "<span class='t-body' style='font-weight:700'>家长中心</span></span>" +
        "<span class='t-body' style='font-weight:600'>进入 →</span></button>";

      h += "<section class='card info-card col'>" +
        "<div class='row between'><span class='t-title'>学习数据来源</span><span class='badge'>CC BY-NC 4.0</span></div>" +
        "<div class='about-name t-display t-22'>" + XDY.esc(src.name || 'cn-math-taxonomy') + '</div>' +
        "<div class='t-meta'>作者：" + XDY.esc(src.author || '') + '</div>' +
        "<div class='t-meta about-url'>" + XDY.esc(src.repo || '') + '</div>' +
        "<div class='t-meta'>版本：" + XDY.esc(src.commitShort || '') + '（' + XDY.esc(src.commit || '') + '）</div>' +
        "<div class='t-meta about-url'>许可：" + XDY.esc(src.license || 'CC BY-NC 4.0') + ' · ' + XDY.esc(src.licenseUrl || '') + '</div>' +
        "<div class='t-muted'>修改说明：" + XDY.esc(src.modifications || '') + '</div>' +
        '</section>';

      /* 同步练来源（聪聪学堂） */
      if (ctx.syncMeta && ctx.syncMeta.source) {
        var ss = ctx.syncMeta.source, sstat = ctx.syncMeta.stats || {};
        h += "<section class='card info-card col'>" +
          "<div class='row between'><span class='t-title'>课本同步练来源</span><span class='badge'>非商业使用</span></div>" +
          "<div class='about-name t-display t-22'>" + XDY.esc(ss.name || '聪聪学堂') + '</div>' +
          "<div class='t-meta about-url'>" + XDY.esc(ss.repo || '') + '</div>' +
          "<div class='t-meta'>版本：" + XDY.esc(ss.release || '') + '</div>' +
          "<div class='t-muted'>许可：" + XDY.esc(ss.license || '') + '</div>' +
          "<div class='t-meta about-url'>" + XDY.esc(ss.licenseUrl || '') + '</div>' +
          "<div class='t-muted'>修改说明：" + XDY.esc(ss.modifications || '') + '</div>' +
          "<div class='t-muted'>同步练：" + (sstat.lessons || 0) + ' 课 · ' + (sstat.questions || 0) + ' 题</div>' +
          '</section>';
      }

      h += "<section class='card info-card col'>" +
        "<div class='t-title'>本机内容规模</div>" +
        "<div class='stat-grid'>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.topics || 0) + "</div><div class='t-muted'>知识点</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.questions || 0) + "</div><div class='t-muted'>练习题</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.volumes || 0) + "</div><div class='t-muted'>册次</div></div>" +
        '</div>' +
        "<div class='t-muted'>覆盖小学 1–6 年级语文（统编版）、数学（人教版）、英语（人教 PEP，三年级起点）。</div>" +
        (ctx.syncMeta && ctx.syncMeta.stats ? "<div class='t-muted'>另有课本同步练 " + ctx.syncMeta.stats.lessons + ' 课 · ' + ctx.syncMeta.stats.questions + ' 题（聪聪学堂）</div>' : '') +
        "<div class='t-muted'>生成日期：" + XDY.esc(ctx.meta.generatedAt || '') + '</div>' +
        '</section>';

      h += "<section class='card info-card col'><div class='t-title'>使用与隐私</div>" +
        "<div class='t-body'>非商业 · 家庭自用。全部内容与学习记录只存在这台平板上：不联网、不上传、不采集个人信息。</div>" +
        "<div class='t-body'>题目与先修关系由数据项目 AI 辅助生成，个别答案可能有误；遇到可疑题目请告诉家长，不要硬背。</div>" +
        '</section>';

      /* 版本与更新 */
      var info = XDY.updater ? XDY.updater.info() : { version: XDY.VERSION, source: 'apk' };
      h += "<section class='card info-card col'><div class='row between'><span class='t-title'>App 更新</span>" +
        "<span class='badge'>" + (info.source === 'hot' ? '在线热更新' : '随安装包') + '</span></div>' +
        "<div class='t-body'>当前版本 <span class='t-num'>v" + XDY.esc(info.version) + '</span></div>' +
        "<div class='t-muted'>热更新只更新页面逻辑与题库/知识点数据，不用重新安装；原生壳或样式改动仍需更新 APK。</div>" +
        "<button class='badge' id='check-update' style='min-height:44px;justify-content:center'>检查更新</button></section>";

      /* 备份与恢复 */
      h += "<section class='card info-card col'><div class='t-title'>数据备份</div>" +
        "<div class='t-muted'>学习记录只存在这台平板上。清数据或换平板前，先导出备份（一段文字），之后随时可以导入恢复。</div>" +
        "<div class='row' style='gap:8px'>" +
        "<button class='badge grow' id='export-backup' style='min-height:46px;justify-content:center'>导出备份</button>" +
        "<button class='badge grow' id='import-backup' style='min-height:46px;justify-content:center'>导入备份</button>" +
        '</div></section>';

      /* 孩子档案 */
      h += "<section class='card info-card col'><div class='row between'><span class='t-title'>孩子档案</span>" +
        "<span class='t-muted'>" + ctx.children.length + ' / 2</span></div>';
      ctx.children.forEach(function (c) {
        h += "<div class='child-manage-row'><span class='col grow' style='gap:2px'><span class='t-body' style='font-weight:700'>" + XDY.esc(c.name) + '</span>' +
          "<span class='t-muted'>" + c.grade + '年级 · ' + (c.semester === '上' ? '上册' : '下册') + '</span></span>' +
          "<button class='badge' data-edit='" + c.id + "' style='min-height:40px'>修改</button></div>";
      });
      if (ctx.children.length < 2) {
        h += "<button class='badge' id='add-child' style='min-height:44px'>＋ 添加第二个孩子</button>";
      }
      h += '</section>';

      /* 清除数据 */
      h += "<section class='card info-card col'><div class='t-title'>数据管理</div>" +
        "<div class='t-muted'>清除后，两个孩子的档案、学习进度、错题本、打卡都会从这台平板上删除，无法恢复（建议先导出备份）。</div>" +
        "<button class='badge error' id='clear-data' style='min-height:46px;justify-content:center'>清除本机全部数据</button></section>";

      h += "<div class='t-muted' style='text-align:center;padding:4px 0 8px'>小豆芽 V" + XDY.esc(XDY.VERSION) + ' · 本地离线版</div>';
      return h;
    },

    bind: function (root, ctx) {
      var gp = root.querySelector('#goto-parent');
      if (gp) gp.addEventListener('click', function () {
        XDY.parentGate('进入家长中心需要验证', function () { XDY.go('parent'); });
      });
      root.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-edit');
          XDY.parentGate('修改孩子档案需要家长确认', function () { XDY.go('onboarding', id); });
        });
      });

      var upd = root.querySelector('#check-update');
      if (upd) upd.addEventListener('click', function () {
        if (!XDY.updater) { XDY.toast('当前版本不支持在线更新'); return; }
        XDY.toast('正在检查更新…');
        XDY.updater.check({ manual: true });
      });

      var add = root.querySelector('#add-child');
      if (add) add.addEventListener('click', function () {
        XDY.parentGate('添加孩子需要家长确认', function () { XDY.go('onboarding'); });
      });

      var ex = root.querySelector('#export-backup');
      if (ex) ex.addEventListener('click', openExport);
      var im = root.querySelector('#import-backup');
      if (im) im.addEventListener('click', openImport);

      var clear = root.querySelector('#clear-data');
      if (clear) clear.addEventListener('click', function () {
        XDY.sheet({
          title: '确定清除全部数据吗？',
          body: '两个孩子的档案、进度、错题本和打卡都会从这台平板上删除，删除后无法恢复。建议先导出备份。',
          html: "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='cancel'>我再想想</button>" +
            "<button class='badge error grow' style='min-height:46px' data-act='clear'>确定清除</button></div>",
          onAction: function (act) {
            if (act === 'cancel') { XDY.closeSheet(); return; }
            if (act !== 'clear') return;
            XDY.closeSheet();
            XDY.parentGate('清除本机数据需要家长确认', function () {
              XDY.store.clear();
              XDY.view.practice = null;
              XDY.view.weekOffset = 0;
              XDY.view.book = { subject: null, volumeId: null, open: {} };
              XDY.toast('已清除本机数据');
              XDY.go('onboarding');
            });
          }
        });
      });
    }
  };
})();
