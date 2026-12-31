/* 小豆芽 · 启动入口 */
(function () {
  'use strict';

  var isNative = !!(window.Capacitor && window.Capacitor.isNativePlatform &&
    window.Capacitor.isNativePlatform());
  document.body.classList.add(isNative ? 'native' : 'preview');

  // 热更新样式：热更包里带 styles/tokens.css 时注入 <style> 并停用 index.html 的 <link>，
  // 热更 CSS 完整替代 APK 内置样式（可增、改、删规则）。旧壳 4.0.0 也能用（boot 不校验 CSS，由这里读取 hotFiles）。
  (function applyHotCss() {
    var boot = window.XDY_BOOT;
    if (!boot || boot.source !== 'hot' || !boot.hotFiles) return;
    var css = boot.hotFiles['styles/tokens.css'];
    if (typeof css !== 'string' || !css) return; // 旧热更包无 CSS：继续用 APK 内置样式
    var link = document.querySelector('link[rel="stylesheet"][href$="styles/tokens.css"]');
    if (link) link.disabled = true;
    var st = document.createElement('style');
    st.id = 'xdy-hot-css';
    st.setAttribute('data-src', 'styles/tokens.css');
    st.textContent = css;
    document.head.appendChild(st);
  })();

  XDY.init();

  var focus = new URLSearchParams(location.search).get('focus');
  if (focus) {
    setTimeout(function () {
      var el = document.getElementById(focus);
      if (el) el.scrollIntoView({ block: 'center' });
    }, 50);
  }

  // Capacitor Android 物理返回键（统一走 App 插件事件，避免与 document backbutton 重复触发）
  function bindCapacitorBack() {
    var cap = window.Capacitor;
    if (!cap || !cap.Plugins || !cap.Plugins.App) return;
    cap.Plugins.App.addListener('backButton', function () {
      XDY.back();
    });
  }
  if (window.Capacitor) bindCapacitorBack();
  else window.addEventListener('capacitorready', bindCapacitorBack);

  // Capacitor 状态栏：纸色底 + 深色图标；Android 15+ edge-to-edge 时读原生高度补顶部安全区
  function bindStatusBar() {
    var plugins = window.Capacitor && window.Capacitor.Plugins;
    var sb = plugins && plugins.StatusBar;
    if (!sb) return;
    function safe(fn) {
      try {
        var p = fn();
        if (p && typeof p.catch === 'function') p.catch(function () {});
      } catch (e) {}
    }
    safe(function () { return sb.setStyle({ style: 'LIGHT' }); });
    safe(function () { return sb.setBackgroundColor({ color: '#FCFAF2' }); });
    safe(function () { return sb.setOverlaysWebView({ overlay: false }); });
    safe(function () {
      return sb.getInfo().then(function (info) {
        if (info && info.overlays && info.height > 0) {
          document.documentElement.style.setProperty('--status-top', info.height + 'px');
        }
      });
    });
  }
  if (window.Capacitor) bindStatusBar();
  else window.addEventListener('capacitorready', bindStatusBar);

  var needPages = ['onboarding', 'today', 'textbook', 'topic', 'practice', 'wrong', 'report', 'exam', 'parent', 'about', 'lesson'];
  var pagesOk = !!(window.Pages && needPages.every(function (n) { return typeof window.Pages[n] === 'object'; }));
  window.__XDY_READY = pagesOk;

  // 热更新静默检查：真机或本机带 ?upd= 测试时启用
  var isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  if (XDY.updater && (!isLocal || window.XDY_UPDATE_LOCAL_OVERRIDE)) XDY.updater.autoCheck();

  // PWA 预览用 Service Worker（Capacitor 内不注册）
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  }
})();
