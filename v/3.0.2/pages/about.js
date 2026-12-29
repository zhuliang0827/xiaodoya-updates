/* V3 · 关于与数据来源 */
(function () {
  'use strict';
  window.Pages = window.Pages || {};

  window.Pages.about = {
    render: function (ctx) {
      var src = ctx.source || {};
      var stats = ctx.stats || {};
      var h = XDY.subHeader('关于与数据来源');

      h += "<section class='card info-card col'>" +
        "<div class='row between'><span class='t-title'>学习数据来源</span><span class='badge'>CC BY-NC 4.0</span></div>" +
        "<div class='about-name t-display t-22'>" + XDY.esc(src.name || 'cn-math-taxonomy') + '</div>' +
        "<div class='t-meta'>作者：" + XDY.esc(src.author || '') + '</div>' +
        "<div class='t-meta about-url'>" + XDY.esc(src.repo || '') + '</div>' +
        "<div class='t-meta'>版本：" + XDY.esc(src.commitShort || '') + '（' + XDY.esc(src.commit || '') + '）</div>' +
        "<div class='t-meta about-url'>许可：" + XDY.esc(src.license || 'CC BY-NC 4.0') + ' · ' + XDY.esc(src.licenseUrl || '') + '</div>' +
        "<div class='t-muted'>修改说明：" + XDY.esc(src.modifications || '') + '</div>' +
        '</section>';

      h += "<section class='card info-card col'>" +
        "<div class='t-title'>本机内容规模</div>" +
        "<div class='stat-grid'>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.topics || 0) + "</div><div class='t-muted'>知识点</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.questions || 0) + "</div><div class='t-muted'>练习题</div></div>" +
        "<div class='stat'><div class='t-num stat-num'>" + (stats.volumes || 0) + "</div><div class='t-muted'>册次</div></div>" +
        '</div>' +
        "<div class='t-muted'>覆盖小学 1–6 年级语文（统编版）、数学（人教版）、英语（人教 PEP，三年级起点）。</div>" +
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
        "<div class='t-muted'>清除后，两个孩子的档案、学习进度、错题本、打卡都会从这台平板上删除，无法恢复。</div>" +
        "<button class='badge error' id='clear-data' style='min-height:46px;justify-content:center'>清除本机全部数据</button></section>";

      h += "<div class='t-muted' style='text-align:center;padding:4px 0 8px'>小豆芽 V" + XDY.esc(XDY.VERSION) + ' · 本地离线版</div>';
      return h;
    },

    bind: function (root, ctx) {
      root.querySelectorAll('[data-edit]').forEach(function (btn) {
        btn.addEventListener('click', function () { XDY.go('onboarding', btn.getAttribute('data-edit')); });
      });
      var upd = root.querySelector('#check-update');
      if (upd) upd.addEventListener('click', function () {
        if (!XDY.updater) { XDY.toast('当前版本不支持在线更新'); return; }
        XDY.toast('正在检查更新…');
        XDY.updater.check({ manual: true });
      });

      var add = root.querySelector('#add-child');
      if (add) add.addEventListener('click', function () { XDY.go('onboarding'); });

      var clear = root.querySelector('#clear-data');
      if (clear) clear.addEventListener('click', function () {
        XDY.sheet({
          title: '确定清除全部数据吗？',
          body: '两个孩子的档案、进度、错题本和打卡都会从这台平板上删除，删除后无法恢复。',
          html: "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='cancel'>我再想想</button>" +
            "<button class='badge error grow' style='min-height:46px' data-act='clear'>确定清除</button></div>",
          onAction: function (act) {
            if (act === 'cancel') { XDY.closeSheet(); return; }
            if (act === 'clear') {
              XDY.closeSheet();
              XDY.store.clear();
              XDY.view.practice = null;
              XDY.view.weekOffset = 0;
              XDY.view.book = { subject: null, volumeId: null, open: {} };
              XDY.toast('已清除本机数据');
              XDY.go('onboarding');
            }
          }
        });
      });
    }
  };
})();
