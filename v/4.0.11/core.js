/* 小豆芽 V3 · 核心运行时：本地档案、学习状态、题库访问、路由、弹层、埋点 */
(function () {
  'use strict';

  var PREFIX = 'xiaodoya:v3:';
  var XDY = window.XDY = window.XDY || {};
  XDY.VERSION = window.XDY_VERSION || '3.0.1';

  /* ---------- SVG ---------- */
  XDY.svg = {
    sprout: "<svg width='26' height='26' viewBox='0 0 26 26' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M13 23V12' stroke='#000000' stroke-width='2' stroke-linecap='round'/><path d='M13 13C7 13 4 9 5 4C10 4 13 7 13 13Z' fill='#23A094' stroke='#000000' stroke-width='2' stroke-linejoin='round'/><path d='M13 12C19 12 22 8 21 3C16 3 13 6 13 12Z' fill='#FFC900' stroke='#000000' stroke-width='2' stroke-linejoin='round'/></svg>",
    star: "<svg width='34' height='34' viewBox='0 0 28 28' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M14 2.5L17.2 10.2L25.5 10.8L19.2 16L21.3 24L14 19.5L6.7 24L8.8 16L2.5 10.8L10.8 10.2Z' fill='#FFC900' stroke='#000000' stroke-width='2' stroke-linejoin='round'/></svg>",
    starSmall: "<svg width='18' height='18' viewBox='0 0 28 28' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M14 2.5L17.2 10.2L25.5 10.8L19.2 16L21.3 24L14 19.5L6.7 24L8.8 16L2.5 10.8L10.8 10.2Z' fill='#FF90E8' stroke='#000000' stroke-width='2' stroke-linejoin='round'/></svg>",
    flame: "<svg width='22' height='22' viewBox='0 0 22 22' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M11 2C13 6 16 8 16 13A5 5 0 0 1 6 13C6 10 8 8 9 6C9.5 8 11 8.5 11 2Z' fill='#FF4D6D' stroke='#000000' stroke-width='1.8' stroke-linejoin='round'/></svg>",
    pencil: "<svg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M3 17L4.5 12L14 2.5L17.5 6L8 15.5Z' fill='#FF90E8' stroke='#000000' stroke-width='1.8' stroke-linejoin='round'/><path d='M4.5 12L8 15.5' stroke='#000000' stroke-width='1.8'/></svg>",
    back: "<svg width='24' height='24' viewBox='0 0 24 24' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M15 4L7 12L15 20 M8 12H21' stroke='#000000' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/></svg>",
    avatar: "<svg class='avatar' viewBox='0 0 34 34' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><circle cx='17' cy='17' r='15' fill='#FFC900' stroke='#000000' stroke-width='2'/><circle cx='17' cy='13' r='5' fill='#FFFFFF' stroke='#000000' stroke-width='1.8'/><path d='M8 27Q17 20 26 27' stroke='#000000' stroke-width='1.8' stroke-linecap='round'/></svg>",
    check: "<svg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><circle cx='10' cy='10' r='8.2' fill='#23A094' stroke='#000000' stroke-width='1.8'/><path d='M6 10.3L8.8 13.1L14 7.6' stroke='#FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>",
    cross: "<svg width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><circle cx='10' cy='10' r='8.2' fill='#FF4D6D' stroke='#000000' stroke-width='1.8'/><path d='M6.8 6.8L13.2 13.2 M13.2 6.8L6.8 13.2' stroke='#FFFFFF' stroke-width='2' stroke-linecap='round'/></svg>",
    dot: function (st) {
      // st: 'u' 未学 | 'l' 学习中 | 'm' 已掌握
      var fill = st === 'm' ? '#23A094' : st === 'l' ? '#FFC900' : '#FFFFFF';
      var inner = st === 'm'
        ? "<path d='M5.2 10.4L8.4 13.4L14.6 6.8' stroke='#FFFFFF' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/>"
        : st === 'l' ? "<circle cx='10' cy='10' r='3' fill='#000000'/>" : '';
      return "<svg class='status-dot' width='20' height='20' viewBox='0 0 20 20' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><circle cx='10' cy='10' r='8' fill='" + fill + "' stroke='#000000' stroke-width='1.8'/>" + inner + '</svg>';
    },
    underline: function (color) {
      return "<svg class='doodle' width='52' height='14' viewBox='0 0 64 16' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M2 10Q16 4 30 9T56 6' stroke='" + color + "' stroke-width='3' stroke-linecap='round'/><path d='M50 2L57 6L51 12' stroke='" + color + "' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/></svg>";
    },
    checkinDots: function (mask) {
      // mask: 长度 7 的布尔数组（周一 → 周日）
      var out = "<svg width='168' height='24' viewBox='0 0 168 24' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'>";
      for (var i = 0; i < 7; i++) {
        var x = 12 + i * 24;
        var done = !!mask[i];
        out += "<circle cx='" + x + "' cy='12' r='8.5' fill='" + (done ? '#23A094' : '#FFFFFF') + "' stroke='#000000' stroke-width='2'/>";
        if (done) out += "<path d='M" + (x - 4) + " 12L" + (x - 1) + " 15L" + (x + 4) + " 9' stroke='#000000' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/>";
      }
      return out + '</svg>';
    },
    tabs: [
      "<svg width='18' height='18' viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><circle cx='9' cy='9' r='3.6' stroke='currentColor' stroke-width='1.8'/><path d='M9 1.6V3.4M9 14.6V16.4M1.6 9H3.4M14.6 9H16.4M3.8 3.8L5 5M13 13L14.2 14.2M14.2 3.8L13 5M5 13L3.8 14.2' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'/></svg>",
      "<svg width='18' height='18' viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M2 3.5Q5.5 2.5 9 4.5Q12.5 2.5 16 3.5V14.5Q12.5 13.5 9 15.5Q5.5 13.5 2 14.5Z M9 4.5V15.5' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/></svg>",
      "<svg width='18' height='18' viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><rect x='2.5' y='2' width='13' height='14' rx='2' stroke='currentColor' stroke-width='1.8'/><path d='M5.5 6H12.5 M5.5 9H12.5 M5.5 12H9.5' stroke='currentColor' stroke-width='1.8' stroke-linecap='round'/></svg>",
      "<svg width='18' height='18' viewBox='0 0 18 18' fill='none' xmlns='http://www.w3.org/2000/svg' aria-hidden='true'><path d='M2.5 15H15.5 M4.5 15V10.5 M9 15V4.5 M13.5 15V8' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/></svg>"
    ]
  };

  /* ---------- 本地存储 ---------- */
  XDY.store = {
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(PREFIX + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, val) {
      try { localStorage.setItem(PREFIX + key, JSON.stringify(val)); } catch (e) {}
    },
    remove: function (key) {
      try { localStorage.removeItem(PREFIX + key); } catch (e) {}
    },
    clear: function () {
      try {
        var del = [];
        for (var i = 0; i < localStorage.length; i++) {
          var k = localStorage.key(i);
          if (k && k.indexOf(PREFIX) === 0) del.push(k);
        }
        del.forEach(function (k) { localStorage.removeItem(k); });
      } catch (e) {}
    }
  };

  XDY.log = function (event, payload) {
    try {
      var q = XDY.store.get('events', []);
      q.push({ t: new Date().toISOString(), event: event, payload: payload || {} });
      if (q.length > 200) q = q.slice(-200);
      XDY.store.set('events', q);
    } catch (e) {}
  };

  /* ---------- 日期 ---------- */
  function pad(n) { return String(n).padStart(2, '0'); }
  XDY.keyOf = function (d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  };
  XDY.todayKey = function () { return XDY.keyOf(new Date()); };
  XDY.dateLine = function (d) {
    var weeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 · ' + weeks[d.getDay()];
  };
  XDY.greeting = function (d) {
    var h = d.getHours();
    if (h < 6) return '夜深了';
    if (h < 11) return '早上好';
    if (h < 14) return '中午好';
    if (h < 18) return '下午好';
    return '晚上好';
  };
  XDY.semesterNow = function (d) {
    var m = d.getMonth() + 1;
    return (m >= 9 || m === 1) ? '上' : '下';
  };
  XDY.weekRange = function (offset) {
    var now = new Date();
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var dow = (d.getDay() + 6) % 7; // 周一 = 0
    var mon = new Date(d.getTime() + ((offset || 0) * 7 - dow) * 86400000);
    var keys = [], mask = [];
    for (var i = 0; i < 7; i++) keys.push(XDY.keyOf(new Date(mon.getTime() + i * 86400000)));
    return { keys: keys, start: mon, end: new Date(mon.getTime() + 6 * 86400000) };
  };
  XDY.shortDate = function (d) { return (d.getMonth() + 1) + '/' + d.getDate(); };

  /* ---------- 数据访问 ---------- */
  var META = window.XDY_META || { subjects: [], source: {}, stats: {} };
  var TOPICS = window.XDY_TOPICS || {};
  var QUESTIONS = window.XDY_QUESTIONS || {};
  var SYNC_META = window.XDY_SYNC_META || null;
  var volumeIndex = {};
  var topicIndex = {}; // qid -> { q, topicId }
  var packIndex = {}; // 静态拓展题 qid -> { q, topicId }
  META.subjects.forEach(function (s) {
    s.volumes.forEach(function (v) {
      volumeIndex[v.id] = { volume: v, subject: s };
    });
  });
  Object.keys(QUESTIONS).forEach(function (tid) {
    QUESTIONS[tid].forEach(function (q) { topicIndex[q.id] = { q: q, topicId: tid }; });
  });
  (function indexPacks() {
    var packs = window.XDY_EXTRA_PACKS || {};
    Object.keys(packs).forEach(function (sid) {
      (packs[sid] || []).forEach(function (raw) {
        var q = Object.assign({}, raw);
        q.id = raw.id.indexOf('extra:') === 0 ? raw.id : 'extra:' + raw.id;
        q.subject = sid;
        q.pool = 'extra';
        var tid = 'extra:' + sid + ':' + q.skill;
        q.topicId = tid;
        packIndex[q.id] = { q: q, topicId: tid };
      });
    });
  })();
  function indexSync() {
    var lessons = window.XDY_SYNC_LESSONS || {};
    Object.keys(lessons).forEach(function (lid) {
      var lesson = lessons[lid];
      (lesson.questions || []).forEach(function (q) { topicIndex[q.id] = { q: q, topicId: 'sync:' + lid, sync: lid }; });
    });
  }
  indexSync();

  function syncPseudoTopic(lessonId) {
    var l = (window.XDY_SYNC_LESSONS || {})[lessonId];
    if (!l) return null;
    return {
      id: 'sync:' + lessonId, subject: l.subject, name: l.title,
      chapter: '课本同步练 · ' + (l.unitTitle || '') + (l.kind === 'exam' ? '（单元挑战）' : ''),
      pseudo: true, lessonId: lessonId
    };
  }

  var EXAM_SUBJECTS = { chinese: '语文', math: '数学', english: '英语', mixed: '综合' };

  function extraPseudoTopic(id) {
    var rest = id.slice(6);
    var parts = rest.split(':');
    if (parts.length >= 2) {
      return { id: id, subject: parts[0], name: parts.slice(1).join(':') + '（课外）', chapter: '课外拓展', pseudo: true };
    }
    var sk = (XDY.extra && XDY.extra.SKILLS && XDY.extra.SKILLS[parts[0]]) || null;
    return { id: id, subject: sk ? sk.subject : 'math', name: sk ? sk.name : '课外拓展', chapter: '课外拓展 · 口算与计算', pseudo: true };
  }

  function examPseudoTopic(id) {
    return { id: id, subject: 'mixed', name: '考核', chapter: '周考 / 月考', pseudo: true };
  }

  function genQuestion(qid) {
    // gen:<skill>:<seed...>
    var rest = qid.slice(4);
    var i = rest.indexOf(':');
    if (i < 0) return null;
    var skill = rest.slice(0, i), seed = rest.slice(i + 1);
    if (!XDY.extra) return null;
    var q = XDY.extra.generate(skill, seed);
    if (!q) return null;
    return { q: q, topicId: 'extra:' + skill };
  }

  XDY.data = {
    meta: META,
    subjects: META.subjects,
    subject: function (id) {
      for (var i = 0; i < META.subjects.length; i++) if (META.subjects[i].id === id) return META.subjects[i];
      return null;
    },
    volume: function (id) { return volumeIndex[id] ? volumeIndex[id].volume : null; },
    volumeOwner: function (id) { return volumeIndex[id] ? volumeIndex[id].subject : null; },
    volumeOf: function (subjectId, grade, semester) {
      var s = this.subject(subjectId);
      if (!s) return null;
      for (var i = 0; i < s.volumes.length; i++) {
        if (s.volumes[i].grade === grade && s.volumes[i].semester === semester) return s.volumes[i];
      }
      return null;
    },
    topic: function (id) {
      if (typeof id !== 'string') return null;
      if (id.indexOf('sync:') === 0) return syncPseudoTopic(id.slice(5));
      if (id.indexOf('extra:') === 0) return extraPseudoTopic(id);
      if (id.indexOf('exam:') === 0) return examPseudoTopic(id);
      return TOPICS[id] || null;
    },
    questions: function (topicId) {
      if (typeof topicId === 'string' && topicId.indexOf('extra:') === 0) {
        var out = [];
        Object.keys(packIndex).forEach(function (k) { if (packIndex[k].topicId === topicId) out.push(packIndex[k].q); });
        if (out.length) return out;
        var parts = topicId.slice(6).split(':');
        var skill = parts.length >= 2 ? null : parts[0];
        if (skill && XDY.extra && XDY.extra.SKILLS[skill]) {
          for (var i = 0; i < 4; i++) {
            var q = XDY.extra.generate(skill, topicId + ':' + i);
            if (q) out.push(q);
          }
        }
        return out;
      }
      return QUESTIONS[topicId] || [];
    },
    questionById: function (qid) {
      if (topicIndex[qid]) return topicIndex[qid];
      if (packIndex[qid]) return packIndex[qid];
      if (typeof qid === 'string' && qid.indexOf('gen:') === 0) return genQuestion(qid);
      return null;
    },
    // 在已加载数据里查题（含考卷内嵌题）
    findQuestion: function (state, qid) {
      var ref = this.questionById(qid);
      if (ref) return ref;
      if (state && state.exams) {
        var keys = Object.keys(state.exams);
        for (var i = 0; i < keys.length; i++) {
          var ex = state.exams[keys[i]];
          if (!ex || !ex.qs) continue;
          for (var k = 0; k < ex.qs.length; k++) {
            if (ex.qs[k] && ex.qs[k].id === qid) return { q: ex.qs[k], topicId: 'exam:' + keys[i], exam: keys[i] };
          }
        }
      }
      return null;
    },
    volumeTopics: function (vol) {
      var out = [];
      vol.units.forEach(function (u) {
        u.topics.forEach(function (tid) { if (TOPICS[tid]) out.push(TOPICS[tid]); });
      });
      return out;
    },
    reindexSync: function () { indexSync(); }
  };

  XDY.sync = {
    meta: SYNC_META,
    stats: SYNC_META ? SYNC_META.stats : null,
    lesson: function (id) { return (window.XDY_SYNC_LESSONS || {})[id] || null; },
    volume: function (vid) { return SYNC_META && SYNC_META.volumes ? (SYNC_META.volumes[vid] || null) : null; },
    // 按册热加载后由 load.js 调用：合并数据并重建索引
    attach: function (obj) {
      window.XDY_SYNC_LESSONS = window.XDY_SYNC_LESSONS || {};
      Object.keys(obj || {}).forEach(function (k) { window.XDY_SYNC_LESSONS[k] = obj[k]; });
      indexSync();
    },
    loaded: function (vid) {
      if (!SYNC_META || !SYNC_META.volumes || !SYNC_META.volumes[vid]) return true;
      var g = SYNC_META.volumes[vid];
      var lesson = window.XDY_SYNC_LESSONS || {};
      var groups = (g.units || []);
      for (var i = 0; i < groups.length; i++) {
        var ls = groups[i].lessons || [];
        for (var k = 0; k < ls.length; k++) if (!lesson[ls[k].id]) return false;
      }
      return true;
    }
  };

  /* ---------- 档案 ---------- */
  XDY.children = {
    list: function () { return XDY.store.get('children', []); },
    save: function (list) { XDY.store.set('children', list); },
    current: function () {
      var list = this.list();
      if (!list.length) return null;
      var id = XDY.store.get('current', '');
      for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
      return list[0];
    },
    setCurrent: function (id) { XDY.store.set('current', id); },
    volumes: function (child) {
      var out = [];
      ['chinese', 'math', 'english'].forEach(function (sid) {
        var v = XDY.data.volumeOf(sid, child.grade, child.semester);
        if (v) out.push(v);
      });
      return out;
    }
  };

  /* ---------- 学习状态（带版本号与迁移） ---------- */
  var STATE_VERSION = 5;
  var HALF_LIVES = [3, 7, 21, 60];
  var DIFF_W = { basic: 0.8, standard: 1, advanced: 1.2, challenge: 1.5 };
  var MASTERY = { gain: 0.35, lose: 0.45, thresh: 0.8, minN: 4, hintFactor: 0.6 };
  var SRS_INTERVALS = [1, 3, 7, 16, 35, 75];
  XDY.STATE_VERSION = STATE_VERSION;
  XDY.HALF_LIVES = HALF_LIVES;
  XDY.MASTERY = MASTERY;
  XDY.SRS_INTERVALS = SRS_INTERVALS;

  function emptyState() {
    return {
      schemaVersion: STATE_VERSION,
      topics: {}, questions: {}, wrong: {}, days: {}, checkin: { last: '', streak: 0 },
      exams: {}, reports: [], errlog: [], open: [],
      settings: { dailyLimitMin: 20, restEveryMin: 20 }
    };
  }

  function addDays(key, n) {
    var p = String(key).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    d.setDate(d.getDate() + n);
    return XDY.keyOf(d);
  }
  function dateKeyOf(ts) {
    if (!ts) return '';
    return XDY.keyOf(new Date(ts));
  }
  XDY.addDays = addDays;

  // 返回 null=无法识别；{tooNew:true}=来自更高版本；否则返回规范化后的状态
  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var v = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
    if (v > STATE_VERSION) return { tooNew: true, raw: raw, version: v };
    var s = raw;
    var today = XDY.todayKey();
    // ---- v1 → v3：补齐基础字段 ----
    s.topics = s.topics && typeof s.topics === 'object' ? s.topics : {};
    s.wrong = s.wrong && typeof s.wrong === 'object' ? s.wrong : {};
    s.days = s.days && typeof s.days === 'object' ? s.days : {};
    if (!s.checkin || typeof s.checkin !== 'object') s.checkin = { last: '', streak: 0 };
    if (typeof s.checkin.streak !== 'number') s.checkin.streak = 0;
    if (typeof s.checkin.last !== 'string') s.checkin.last = '';
    // ---- v3 → v5：能力模型、SRS、考核、报错、时长 ----
    if (v < 5) {
      s.questions = s.questions && typeof s.questions === 'object' ? s.questions : {};
      s.exams = s.exams && typeof s.exams === 'object' ? s.exams : {};
      s.reports = Array.isArray(s.reports) ? s.reports : [];
      s.errlog = Array.isArray(s.errlog) ? s.errlog : [];
      s.open = Array.isArray(s.open) ? s.open : [];
      if (!s.settings || typeof s.settings !== 'object') s.settings = { dailyLimitMin: 20, restEveryMin: 20 };
      if (typeof s.settings.dailyLimitMin !== 'number') s.settings.dailyLimitMin = 20;
      if (typeof s.settings.restEveryMin !== 'number') s.settings.restEveryMin = 20;
      Object.keys(s.days).forEach(function (k) {
        var d = s.days[k];
        if (!d || typeof d !== 'object') return;
        if (typeof d.ms !== 'number') d.ms = 0;
        if (typeof d.hint !== 'number') d.hint = 0;
      });
      Object.keys(s.topics).forEach(function (tid) {
        var t = s.topics[tid];
        if (!t || typeof t !== 'object') return;
        var ok = Number(t.ok) || 0, bad = Number(t.bad) || 0;
        if (typeof t.p !== 'number') t.p = ok >= 2 ? 0.86 : ok >= 1 ? 0.58 : bad > 0 ? 0.28 : 0.3;
        if (typeof t.n !== 'number') t.n = ok + bad;
        if (typeof t.lv !== 'number') t.lv = ok >= 2 ? 1 : 0;
        if (typeof t.halfLife !== 'number') t.halfLife = HALF_LIVES[Math.min(t.lv, 3)];
        if (typeof t.due !== 'string') t.due = t.lv > 0 ? addDays(dateKeyOf(t.t) || today, t.halfLife) : '';
      });
      Object.keys(s.wrong).forEach(function (qid) {
        var w = s.wrong[qid];
        if (!w || typeof w !== 'object') return;
        if (typeof w.reps !== 'number') w.reps = Number(w.c) || 0;
        if (typeof w.ease !== 'number') w.ease = 2.5;
        if (typeof w.due !== 'string') w.due = today;
        if (typeof w.lapses !== 'number') w.lapses = Number(w.n) || 1;
      });
    }
    s.schemaVersion = STATE_VERSION;
    return s;
  }

  function snapshotSave(childId, s) {
    try {
      var now = Date.now();
      var last = XDY.state._lastSnap && XDY.state._lastSnap[childId];
      if (last && now - last < 60000) return;
      XDY.state._lastSnap = XDY.state._lastSnap || {};
      XDY.state._lastSnap[childId] = now;
      XDY.snapshots.save(childId, s);
    } catch (e) {}
  }

  XDY.state = {
    get: function (childId) {
      var raw = XDY.store.get('state:' + childId, null);
      if (!raw) return emptyState();
      var s = normalizeState(raw);
      if (!s) return emptyState();
      if (s.tooNew) {
        // 来自更高版本 App 的数据：先备份原文，不静默覆盖
        XDY.store.set('statebackup:' + childId, s.raw);
        XDY.log('state_too_new', { childId: childId, version: s.version });
        return emptyState();
      }
      return s;
    },
    save: function (childId, s) {
      if (s && typeof s === 'object') s.schemaVersion = STATE_VERSION;
      XDY.store.set('state:' + childId, s);
      snapshotSave(childId, s);
    }
  };

  /* ---------- 自动快照（防误删/损坏，保留最近 5 份） ---------- */
  XDY.snapshots = {
    save: function (childId, state) {
      try {
        var ts = Date.now();
        var idxKey = 'snaps:' + childId;
        var arr = XDY.store.get(idxKey, []);
        arr = arr.filter(function (x) { return ts - x > 60000; });
        arr.push(ts);
        while (arr.length > 5) {
          var drop = arr.shift();
          XDY.store.remove('snap:' + childId + ':' + drop);
        }
        XDY.store.set('snap:' + childId + ':' + ts, JSON.parse(JSON.stringify(state)));
        XDY.store.set(idxKey, arr);
      } catch (e) {}
    },
    list: function (childId) {
      var arr = XDY.store.get('snaps:' + childId, []);
      return arr.slice().sort(function (a, b) { return b - a; }).map(function (ts) {
        return { ts: ts, at: new Date(ts).toISOString().slice(0, 16).replace('T', ' ') };
      });
    },
    restore: function (childId, ts) {
      var snap = XDY.store.get('snap:' + childId + ':' + ts, null);
      if (!snap) return false;
      XDY.store.set('state:' + childId, snap);
      return true;
    }
  };

  /* ---------- 备份导出 / 导入 ---------- */
  XDY.backup = {
    build: function () {
      var children = XDY.children.list();
      var states = {};
      children.forEach(function (c) { states[c.id] = XDY.state.get(c.id); });
      return {
        kind: 'xiaodoya-backup',
        schemaVersion: STATE_VERSION,
        appVersion: XDY.VERSION,
        exportedAt: new Date().toISOString(),
        children: children,
        current: XDY.store.get('current', ''),
        states: states
      };
    },
    validate: function (obj) {
      if (!obj || typeof obj !== 'object' || obj.kind !== 'xiaodoya-backup') throw new Error('不是小豆芽的备份数据');
      if (!Array.isArray(obj.children) || !obj.children.length) throw new Error('备份里没有孩子档案');
      if ((Number(obj.schemaVersion) || 1) > STATE_VERSION) throw new Error('备份来自更新版本的 App，请先升级');
      var kids = obj.children.filter(function (c) {
        return c && typeof c.id === 'string' && c.id && typeof c.name === 'string' && c.name;
      });
      if (!kids.length) throw new Error('备份里的孩子档案无效');
      return {
        children: kids.map(function (c) { return c.name; }),
        exportedAt: obj.exportedAt || '',
        schemaVersion: Number(obj.schemaVersion) || 1
      };
    },
    apply: function (obj) {
      XDY.backup.validate(obj);
      var kids = obj.children.filter(function (c) {
        return c && typeof c.id === 'string' && c.id && typeof c.name === 'string' && c.name;
      }).map(function (c) {
        return {
          id: String(c.id),
          name: String(c.name).slice(0, 8),
          grade: Math.min(6, Math.max(1, Number(c.grade) || 1)),
          semester: c.semester === '下' ? '下' : '上',
          createdAt: c.createdAt || new Date().toISOString()
        };
      });
      XDY.store.clear();
      XDY.children.save(kids);
      kids.forEach(function (c) {
        var raw = obj.states && obj.states[c.id];
        var n = raw ? normalizeState(JSON.parse(JSON.stringify(raw))) : null;
        XDY.state.save(c.id, n && !n.tooNew ? n : emptyState());
      });
      var cur = obj.current && kids.some(function (c) { return c.id === obj.current; }) ? obj.current : kids[0].id;
      XDY.children.setCurrent(cur);
      XDY.log('backup_import', { children: kids.length });
      return { children: kids.length };
    }
  };

  /* ---------- 学习状态 ---------- */
  function pEff(t, now) {
    var p = typeof t.p === 'number' ? t.p : 0.3;
    if (!t.t) return p;
    var days = Math.max(0, (now - t.t) / 86400000);
    var hl = t.halfLife || HALF_LIVES[Math.min(t.lv || 0, 3)];
    return p * Math.pow(0.5, days / hl);
  }
  XDY.pEff = pEff;

  XDY.topicStatus = function (state, topicId) {
    var t = state.topics[topicId];
    if (!t) return 'u';
    var n = t.n != null ? t.n : ((t.ok || 0) + (t.bad || 0));
    if (!n) return 'u';
    var p = pEff(t, Date.now());
    return (p >= MASTERY.thresh && n >= MASTERY.minN) ? 'm' : 'l';
  };

  XDY.recordAnswer = function (childId, topicId, qid, correct, opts) {
    opts = opts || {};
    var st = XDY.state.get(childId);
    var today = XDY.todayKey();
    var w = DIFF_W[opts.difficulty] || 1;
    var tp = st.topics[topicId] || (st.topics[topicId] = { p: 0.3, n: 0, ok: 0, bad: 0, st: 'u', t: 0, lv: 0, halfLife: HALF_LIVES[0], due: '' });
    if (typeof tp.p !== 'number') tp.p = 0.3;
    if (typeof tp.lv !== 'number') tp.lv = 0;
    tp.n = (tp.n || 0) + 1;
    var day = st.days[today] || (st.days[today] = { q: 0, ok: 0, ms: 0, hint: 0 });
    if (typeof day.ms !== 'number') day.ms = 0;
    if (typeof day.hint !== 'number') day.hint = 0;
    day.q += 1;
    if (opts.ms) day.ms += opts.ms;
    if (opts.hint) day.hint += 1;

    if (correct) {
      day.ok += 1;
      tp.ok = (tp.ok || 0) + 1;
      tp.bad = tp.bad || 0;
      var gain = GAIN_W(opts.hint);
      tp.p = Math.min(0.99, tp.p + (1 - tp.p) * MASTERY.gain * w * gain);
      // 到期复习答对 → 提升复习层级、顺延下次复习
      if (tp.lv > 0 && tp.due && tp.due <= today && tp.reviewedDay !== today) {
        tp.lv = Math.min(tp.lv + 1, 3);
        tp.reviewedDay = today;
        tp.halfLife = HALF_LIVES[tp.lv];
        tp.due = addDays(today, tp.halfLife);
      }
      tp.st = XDY.topicStatus(st, topicId);
      if (tp.st === 'm' && !tp.due) {
        tp.lv = Math.max(tp.lv, 1);
        tp.halfLife = HALF_LIVES[tp.lv];
        tp.due = addDays(today, tp.halfLife);
      }
      var we = st.wrong[qid];
      if (we) {
        we.c = (we.c || 0) + 1;
        we.reps = (we.reps || 0) + 1;
        we.t = Date.now();
        if (we.reps >= 3) {
          delete st.wrong[qid];
          if (st.questions) delete st.questions[qid];
        } else {
          var iv = SRS_INTERVALS[Math.min(we.reps, SRS_INTERVALS.length - 1)];
          we.iv = iv;
          we.ease = Math.min(3, (we.ease || 2.5) + 0.1);
          we.due = addDays(today, iv);
          if (!st.questions) st.questions = {};
          st.questions[qid] = { ease: we.ease, iv: iv, due: we.due, reps: we.reps, lapses: we.lapses || 0, t: Date.now() };
        }
      }
    } else {
      tp.ok = 0;
      tp.bad = (tp.bad || 0) + 1;
      tp.p = Math.max(0.05, tp.p * (1 - MASTERY.lose * w));
      var w2 = st.wrong[qid] || (st.wrong[qid] = { n: 0, c: 0, topicId: topicId, t: 0, lapses: 0 });
      w2.n += 1; w2.c = 0; w2.topicId = topicId; w2.t = Date.now();
      w2.lapses = (w2.lapses || 0) + 1;
      w2.reps = 0; w2.ease = 2.5; w2.iv = 1; w2.due = addDays(today, 1);
      if (opts.tag) w2.tag = opts.tag;
      if (!st.questions) st.questions = {};
      st.questions[qid] = { ease: 2.5, iv: 1, due: w2.due, reps: 0, lapses: w2.lapses, t: Date.now() };
      if (!st.errlog) st.errlog = [];
      st.errlog.push({ qid: qid, picked: opts.picked == null ? '' : String(opts.picked), tag: opts.tag || '', t: Date.now(), topicId: topicId });
      if (st.errlog.length > 500) st.errlog = st.errlog.slice(-500);
    }
    tp.st = XDY.topicStatus(st, topicId);
    tp.t = Date.now();
    XDY.state.save(childId, st);
    return st;
  };

  function GAIN_W(usedHint) { return usedHint ? MASTERY.hintFactor : 1; }

  XDY.wrongList = function (childId) {
    var st = XDY.state.get(childId);
    var out = [];
    Object.keys(st.wrong).forEach(function (qid) {
      var w = st.wrong[qid];
      var ref = XDY.data.findQuestion(st, qid);
      var topic = XDY.data.topic((ref && ref.topicId) || w.topicId);
      if (!ref || !topic) return;
      out.push({
        qid: qid, topicId: topic.id, topic: topic, question: ref.q,
        n: w.n || 1, c: w.c || 0, t: w.t || 0, due: w.due || '', tag: w.tag || '', reps: w.reps || 0
      });
    });
    out.sort(function (a, b) { return (b.n - a.n) || (b.t - a.t); });
    return out;
  };

  XDY.weekStats = function (childId, offset) {
    var st = XDY.state.get(childId);
    var wk = XDY.weekRange(offset);
    var q = 0, ok = 0, ms = 0, hint = 0, mask = [];
    wk.keys.forEach(function (k) {
      var d = st.days[k];
      if (d && d.q > 0) {
        q += d.q; ok += d.ok; ms += d.ms || 0; hint += d.hint || 0; mask.push(true);
      } else mask.push(false);
    });
    return {
      week: wk, questions: q, correct: ok, ms: ms, hint: hint,
      rate: q ? Math.round(ok / q * 100) : 0,
      daysActive: mask.filter(Boolean).length, mask: mask
    };
  };

  XDY.subjectMastery = function (childId) {
    var st = XDY.state.get(childId);
    var child = XDY.children.current();
    var out = [];
    if (!child) return out;
    ['chinese', 'math', 'english'].forEach(function (sid) {
      var vol = XDY.data.volumeOf(sid, child.grade, child.semester);
      var s = XDY.data.subject(sid);
      if (!vol || !s) return;
      var learned = 0, mastered = 0;
      vol.units.forEach(function (u) {
        u.topics.forEach(function (tid) {
          var ts = XDY.topicStatus(st, tid);
          if (ts !== 'u') learned++;
          if (ts === 'm') mastered++;
        });
      });
      out.push({
        id: sid, name: s.name, color: s.color, volume: vol,
        learned: learned, mastered: mastered,
        total: vol.units.reduce(function (n, u) { return n + u.topics.length; }, 0)
      });
    });
    return out;
  };

  XDY.volumeMastery = function (state, vol) {
    var learned = 0, mastered = 0, total = 0;
    vol.units.forEach(function (u) {
      u.topics.forEach(function (tid) {
        total++;
        var ts = XDY.topicStatus(state, tid);
        if (ts !== 'u') learned++;
        if (ts === 'm') mastered++;
      });
    });
    return { learned: learned, mastered: mastered, total: total };
  };

  /* 找下一个要学的知识点：先修（hard）未掌握时先学先修 */
  function nextLearnTopic(child, state) {
    var subs = ['chinese', 'math', 'english'].filter(function (sid) {
      return !!XDY.data.volumeOf(sid, child.grade, child.semester);
    });
    if (!subs.length) return null;
    var now = new Date();
    var dayIdx = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
    var start = dayIdx % subs.length;
    for (var i = 0; i < subs.length; i++) {
      var sid = subs[(start + i) % subs.length];
      var vol = XDY.data.volumeOf(sid, child.grade, child.semester);
      for (var u = 0; u < vol.units.length; u++) {
        var unit = vol.units[u];
        for (var k = 0; k < unit.topics.length; k++) {
          var tid = unit.topics[k];
          if (XDY.topicStatus(state, tid) === 'm' || !TOPICS[tid]) continue;
          var cur = TOPICS[tid], seen = {};
          while (cur) {
            seen[cur.id] = 1;
            var pre = null;
            (cur.prereq || []).forEach(function (p) {
              if (pre || p.s !== 'hard') return;
              if (!TOPICS[p.id] || seen[p.id]) return;
              if (XDY.topicStatus(state, p.id) === 'm' || !XDY.data.questions(p.id).length) return;
              pre = TOPICS[p.id];
            });
            if (!pre) break;
            cur = pre;
          }
          return { topic: cur, unit: unit, volume: vol, subject: sid };
        }
      }
    }
    return null;
  }

  /* 今日学习计划：到期错题 → 到期知识点复习 → 新学 → 拓展 */
  XDY.dailyPlan = function (child, state) {
    var today = XDY.todayKey();
    var wrong = XDY.wrongList(child.id);
    var dueWrong = wrong.filter(function (w) { return !w.due || w.due <= today; });
    var dueTopics = [];
    Object.keys(state.topics).forEach(function (tid) {
      if (tid.indexOf('sync:') === 0 || tid.indexOf('extra:') === 0 || tid.indexOf('exam:') === 0) return;
      var t = state.topics[tid];
      if (!t || !(t.lv > 0) || !t.due || t.due > today) return;
      if (!TOPICS[tid]) return;
      dueTopics.push({ id: tid, topic: TOPICS[tid], due: t.due, lv: t.lv });
    });
    return {
      dueWrong: dueWrong,
      dueTopics: dueTopics,
      nextLearn: nextLearnTopic(child, state),
      today: today
    };
  };

  XDY.todayTask = function (child, state) {
    var plan = XDY.dailyPlan(child, state);
    if (plan.dueWrong.length) return { kind: 'review', count: plan.dueWrong.length, questions: Math.min(5, plan.dueWrong.length) };
    if (plan.nextLearn) {
      var nl = plan.nextLearn;
      return { kind: 'learn', topicId: nl.topic.id, topic: nl.topic, unit: nl.unit, volume: nl.volume, subject: nl.subject };
    }
    return { kind: 'done' };
  };

  XDY.checkin = function (child, state) {
    var today = XDY.todayKey();
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yKey = XDY.keyOf(y);
    var c = state.checkin || (state.checkin = { last: '', streak: 0 });
    if (c.last === today) return { done: true, streak: c.streak };
    var streak = c.last === yKey ? (c.streak || 0) + 1 : 1;
    state.checkin = { last: today, streak: streak };
    XDY.state.save(child.id, state);
    return { done: false, streak: streak };
  };

  /* ---------- 家长设置 ---------- */
  XDY.parent = {
    get: function (childId) {
      var st = XDY.state.get(childId);
      return Object.assign({ dailyLimitMin: 20, restEveryMin: 20 }, st.settings || {});
    },
    set: function (childId, patch) {
      var st = XDY.state.get(childId);
      var s = Object.assign({ dailyLimitMin: 20, restEveryMin: 20 }, st.settings || {}, patch || {});
      s.dailyLimitMin = Math.max(0, Math.min(180, Math.round(Number(s.dailyLimitMin) || 0)));
      s.restEveryMin = Math.max(0, Math.min(120, Math.round(Number(s.restEveryMin) || 0)));
      st.settings = s;
      XDY.state.save(childId, st);
      return s;
    }
  };

  /* ---------- 屏幕时长与休息 ---------- */
  XDY.time = {
    _acc: 0, _last: 0,
    start: function () { this._last = Date.now(); },
    tick: function (visible) {
      var now = Date.now();
      if (this._last && visible !== false) {
        var d = now - this._last;
        if (d > 0 && d < 120000) this._acc += d;
      }
      this._last = now;
      return this._acc;
    },
    liveMs: function (childId) {
      var st = XDY.state.get(childId);
      var d = st.days[XDY.todayKey()];
      return ((d && d.ms) || 0) + this._acc;
    },
    blocked: function (childId) {
      var st = XDY.state.get(childId);
      var lim = (st.settings && st.settings.dailyLimitMin) || 0;
      if (!lim) return false;
      return this.liveMs(childId) >= lim * 60000;
    },
    flush: function (childId) {
      this.tick();
      if (this._acc < 1000) return;
      var st = XDY.state.get(childId);
      var today = XDY.todayKey();
      var d = st.days[today] || (st.days[today] = { q: 0, ok: 0, ms: 0, hint: 0 });
      d.ms = (d.ms || 0) + Math.round(this._acc);
      this._acc = 0;
      XDY.state.save(childId, st);
    }
  };

  /* ---------- 错因标注（粗心 / 不会 / 看错 / 猜的） ---------- */
  XDY.ERR_TAGS = [
    { id: 'careless', name: '粗心' },
    { id: 'unknown', name: '不会' },
    { id: 'misread', name: '看错题' },
    { id: 'guess', name: '猜的' }
  ];
  XDY.answerTag = function (childId, qid, tag) {
    var st = XDY.state.get(childId);
    if (st.wrong[qid]) st.wrong[qid].tag = tag;
    var log = st.errlog || [];
    for (var i = log.length - 1; i >= 0; i--) if (log[i].qid === qid) { log[i].tag = tag; break; }
    XDY.state.save(childId, st);
  };

  /* ---------- 题目报错 ---------- */
  XDY.report = {
    add: function (childId, item) {
      var st = XDY.state.get(childId);
      st.reports = st.reports || [];
      st.reports.push({ qid: item.qid || '', kind: item.kind || 'other', note: String(item.note || '').slice(0, 120), t: Date.now() });
      if (st.reports.length > 200) st.reports = st.reports.slice(-200);
      XDY.state.save(childId, st);
    },
    isFlagged: function (state, qid) {
      var r = (state && state.reports) || [];
      for (var i = 0; i < r.length; i++) if (r[i].qid === qid && r[i].kind === 'error') return true;
      return false;
    },
    list: function (childId) {
      var st = XDY.state.get(childId);
      return (st.reports || []).slice().reverse();
    },
    clear: function (childId) {
      var st = XDY.state.get(childId);
      st.reports = [];
      XDY.state.save(childId, st);
    }
  };

  /* ---------- 开放题（家长批阅队列） ---------- */
  XDY.open = {
    add: function (childId, item) {
      var st = XDY.state.get(childId);
      st.open = st.open || [];
      var it = {
        id: 'o' + Date.now() + Math.floor(Math.random() * 1000),
        qid: item.qid || '', topicId: item.topicId || '', prompt: item.prompt || '',
        text: String(item.text || '').slice(0, 1000), ref: item.ref || '',
        t: Date.now(), status: 'pending', ok: null, comment: ''
      };
      st.open.push(it);
      if (st.open.length > 100) st.open = st.open.slice(-100);
      XDY.state.save(childId, st);
      return it;
    },
    list: function (childId, status) {
      var st = XDY.state.get(childId);
      var arr = (st.open || []).slice().reverse();
      if (status) arr = arr.filter(function (x) { return x.status === status; });
      return arr;
    },
    grade: function (childId, id, ok, comment) {
      var st = XDY.state.get(childId);
      (st.open || []).forEach(function (x) {
        if (x.id === id) { x.status = 'done'; x.ok = !!ok; x.comment = String(comment || '').slice(0, 120); x.gradedAt = Date.now(); }
      });
      XDY.state.save(childId, st);
    },
    pendingCount: function (childId) {
      var st = XDY.state.get(childId);
      return (st.open || []).filter(function (x) { return x.status === 'pending'; }).length;
    }
  };

  /* ---------- 周期（周 / 月） ---------- */
  XDY.period = {
    weekKey: function (d) {
      d = d || new Date();
      var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
      var day = t.getUTCDay() || 7;
      t.setUTCDate(t.getUTCDate() + 4 - day);
      var y = t.getUTCFullYear();
      var yStart = new Date(Date.UTC(y, 0, 1));
      var w = Math.ceil((((t - yStart) / 86400000) + 1) / 7);
      return 'w:' + y + '-W' + pad(w);
    },
    monthKey: function (d) {
      d = d || new Date();
      return 'm:' + d.getFullYear() + '-' + pad(d.getMonth() + 1);
    },
    key: function (type, d) { return type === 'month' ? this.monthKey(d) : this.weekKey(d); },
    range: function (key) {
      if (key.indexOf('m:') === 0) {
        var p = key.slice(2).split('-');
        var y = Number(p[0]), mo = Number(p[1]) - 1;
        return { start: new Date(y, mo, 1), end: new Date(y, mo + 1, 0) };
      }
      var m = key.match(/^w:(\d+)-W(\d+)$/);
      if (!m) return null;
      var yr = Number(m[1]), wk = Number(m[2]);
      var jan4 = new Date(yr, 0, 4);
      var dow = (jan4.getDay() + 6) % 7;
      var mon = new Date(yr, 0, 4 - dow + (wk - 1) * 7);
      return { start: mon, end: new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6) };
    }
  };

  /* ---------- 考核（周考 / 月考） ---------- */
  XDY.exam = {
    DEF: {
      week: { count: 15, label: '周考' },
      month: { count: 30, label: '月考' }
    },
    keyOf: function (type, d) { return XDY.period.key(type, d); },
    buildPaper: function (child, type, key) {
      var def = XDY.exam.DEF[type] || XDY.exam.DEF.week;
      var total = def.count;
      var outCount = Math.round(total / 3);
      var inCount = total - outCount;
      var r = XDY.extra.rng(key + '|' + child.id + '|' + child.grade + child.semester);
      var cstate = XDY.state.get(child.id);
      var pool = [];
      ['chinese', 'math', 'english'].forEach(function (sid) {
        var vol = XDY.data.volumeOf(sid, child.grade, child.semester);
        if (!vol) return;
        vol.units.forEach(function (u) {
          u.topics.forEach(function (tid) {
            var qs = XDY.data.questions(tid);
            if (qs.length) pool.push({ tid: tid, sid: sid, qs: qs });
          });
        });
      });
      for (var i = pool.length - 1; i > 0; i--) {
        var j = Math.floor(r() * (i + 1));
        var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      var inQs = [];
      for (var k = 0; k < pool.length && inQs.length < inCount; k++) {
        var e = pool[k];
        var qi = Math.floor(r() * e.qs.length);
        var q = Object.assign({}, e.qs[qi]);
        if (XDY.report.isFlagged(cstate, q.id)) continue;
        q.pool = 'in';
        q.subject = e.sid;
        q.topicId = e.tid;
        inQs.push(q);
      }
      var outQs = XDY.extra.pickExtra(child, outCount, 'exam|' + key, inQs.map(function (x) { return x.id; }));
      outQs.forEach(function (q) { q.pool = 'out'; });
      var merged = [], a = 0, b = 0;
      while (a < inQs.length || b < outQs.length) {
        for (var t = 0; t < 2 && a < inQs.length; t++) merged.push(inQs[a++]);
        if (b < outQs.length) merged.push(outQs[b++]);
      }
      merged.forEach(function (q, idx) { q.idx = idx; });
      return merged;
    },
    start: function (childId, type) {
      var child = XDY.children.current();
      if (!child || child.id !== childId) child = XDY.children.list().filter(function (c) { return c.id === childId; })[0] || child;
      if (!child) return null;
      var key = XDY.period.key(type);
      var def = this.DEF[type] || this.DEF.week;
      var st = XDY.state.get(childId);
      if (st.exams[key] && st.exams[key].status === 'done') return st.exams[key];
      if (!st.exams[key]) {
        var paper = this.buildPaper(child, type, key);
        st.exams[key] = {
          key: key, type: type, label: def.label, grade: child.grade, semester: child.semester,
          qs: paper, answers: {}, status: 'ongoing', startedAt: Date.now(), finishedAt: 0,
          score: 0, total: paper.length
        };
        XDY.state.save(childId, st);
      }
      return st.exams[key];
    },
    get: function (childId, key) {
      var st = XDY.state.get(childId);
      return (st.exams && st.exams[key]) || null;
    },
    answer: function (childId, key, idx, correct, picked, opts) {
      opts = opts || {};
      var st = XDY.state.get(childId);
      var rec = st.exams && st.exams[key];
      if (!rec || rec.status === 'done') return rec || null;
      if (rec.answers[idx]) return rec;
      var q = rec.qs[idx];
      if (!q) return rec;
      rec.answers[idx] = { ok: !!correct, picked: picked == null ? '' : String(picked), hint: !!opts.hint, t: Date.now() };
      rec.score = Object.keys(rec.answers).filter(function (k) { return rec.answers[k].ok; }).length;
      XDY.state.save(childId, st);
      XDY.recordAnswer(childId, 'exam:' + key, q.id, !!correct, {
        difficulty: q.difficulty, hint: opts.hint ? 1 : 0, ms: opts.ms, picked: picked, tag: 'exam'
      });
      return rec;
    },
    finish: function (childId, key) {
      var st = XDY.state.get(childId);
      var rec = st.exams && st.exams[key];
      if (!rec) return null;
      rec.total = rec.qs.length;
      rec.score = Object.keys(rec.answers).filter(function (k) { return rec.answers[k].ok; }).length;
      rec.rate = rec.total ? Math.round(rec.score / rec.total * 100) : 0;
      rec.status = 'done';
      rec.finishedAt = Date.now();
      XDY.state.save(childId, st);
      return rec;
    },
    breakdown: function (rec) {
      var bySubject = {}, byPool = { in: { n: 0, ok: 0 }, out: { n: 0, ok: 0 } };
      (rec.qs || []).forEach(function (q, idx) {
        var a = (rec.answers || {})[idx];
        var ok = a ? (a.ok ? 1 : 0) : 0;
        var sid = q.subject || 'mixed';
        var s = bySubject[sid] || (bySubject[sid] = { n: 0, ok: 0 });
        s.n++; s.ok += ok;
        var p = q.pool === 'out' ? 'out' : 'in';
        byPool[p].n++; byPool[p].ok += ok;
      });
      return { bySubject: bySubject, byPool: byPool };
    },
    history: function (childId) {
      var st = XDY.state.get(childId);
      var out = [];
      Object.keys(st.exams || {}).forEach(function (k) {
        var e = st.exams[k];
        out.push({
          key: k, type: e.type, label: e.label || (e.type === 'month' ? '月考' : '周考'),
          status: e.status, score: e.score || 0, total: e.total || (e.qs ? e.qs.length : 0),
          rate: e.rate != null ? e.rate : ((e.total || (e.qs ? e.qs.length : 0)) ? Math.round((e.score || 0) / (e.total || e.qs.length) * 100) : 0),
          finishedAt: e.finishedAt || 0, startedAt: e.startedAt || 0
        });
      });
      out.sort(function (a, b) { return (b.finishedAt || b.startedAt) - (a.finishedAt || a.startedAt); });
      return out;
    },
    current: function (childId, type) {
      var key = XDY.period.key(type);
      return this.get(childId, key);
    },
    latestDone: function (childId, type) {
      return this.history(childId).filter(function (e) { return e.type === type && e.status === 'done'; })[0] || null;
    }
  };

  /* ---------- 文案标签 ---------- */
  XDY.labels = {
    type: { conceptual: '概念', procedural: '技能', reasoning: '推理', modeling: '建模', application: '应用' },
    status: { u: '未学', l: '学习中', m: '已掌握' },
    difficulty: { basic: '基础', standard: '标准', advanced: '进阶', challenge: '挑战' },
    typeOf: function (t) { return XDY.labels.type[t] || '知识点'; },
    statusOf: function (s) { return XDY.labels.status[s] || '未学'; },
    difficultyOf: function (d) { return XDY.labels.difficulty[d] || '基础'; }
  };
  XDY.subjectName = function (id) {
    var s = XDY.data.subject(id);
    return s ? s.name : id;
  };
  XDY.subjectColor = function (id) {
    var s = XDY.data.subject(id);
    return s ? s.color : '#FFC900';
  };
  XDY.esc = function (s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };

  /* ---------- 判题 ---------- */
  function toHalfWidth(s) {
    return String(s == null ? '' : s)
      .replace(/[０-９]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); })
      .replace(/．/g, '.').replace(/／/g, '/').replace(/，/g, ',').replace(/。/g, '.')
      .replace(/\s+/g, '').trim();
  }
  XDY.normalizeAnswer = toHalfWidth;

  function parseNum(s) {
    // 返回 {v: number} 或 null；支持整数、小数、分数
    if (/^-?\d+$/.test(s) || /^-?\d+\.\d+$/.test(s)) return { v: parseFloat(s), frac: false };
    var m = s.match(/^(-?\d+)\/(-?\d+)$/);
    if (m && Number(m[2]) !== 0) return { v: Number(m[1]) / Number(m[2]), frac: true, a: Number(m[1]), b: Number(m[2]) };
    return null;
  }

  XDY.numEqual = function (input, answer, accept) {
    var a = toHalfWidth(input), b = toHalfWidth(answer);
    if (!a) return false;
    if (a === b) return true;
    if (Array.isArray(accept)) {
      for (var i = 0; i < accept.length; i++) if (toHalfWidth(accept[i]) === a) return true;
    }
    var pa = parseNum(a), pb = parseNum(b);
    if (!pa || !pb) return false;
    if (pa.frac && pb.frac) return pa.a * pb.b === pb.a * pa.b;
    return Math.abs(pa.v - pb.v) < 1e-9;
  };

  function normText(s) {
    return String(s == null ? '' : s).trim().toLowerCase()
      .replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(/[。.]+$/, '');
  }
  XDY.isCorrect = function (q, input) {
    var t = q.type;
    if (t === 'choice' || t === 'true_false') return String(input) === String(q.answer);
    if (t === 'text') return normText(input) === normText(q.answer);
    if (t === 'matching') {
      var norm = function (x) { return String(x || '').toUpperCase().replace(/\s+/g, '').replace(/，/g, ','); };
      return norm(input) === norm(q.answer);
    }
    if (t === 'word_order') {
      var a = String(input || '').split(',').map(function (x) { return x.trim(); }).join(',');
      var b = String(q.answer || '').split(',').map(function (x) { return x.trim(); }).join(',');
      return a === b;
    }
    return XDY.numEqual(input, q.answer, q.accept || []);
  };

  var DIFF_ORDER = { basic: 0, standard: 1, advanced: 2, challenge: 3 };
  // 取该知识点全部题目（源数据每知识点 4 题）：难度从易到难，同难度内随机，保证挑战题出现
  // opts.state：过滤已被报错标记的题；opts.variants：追加确定性生成变式题（数学）
  XDY.pickQuestions = function (topicId, opts) {
    opts = opts || {};
    var qs = XDY.data.questions(topicId).slice();
    if (opts.state) qs = qs.filter(function (q) { return !XDY.report.isFlagged(opts.state, q.id); });
    var arr = qs.map(function (q, i) {
      return { q: q, i: i, r: DIFF_ORDER[q.difficulty] == null ? 9 : DIFF_ORDER[q.difficulty], k: Math.random() };
    });
    arr.sort(function (a, b) { return (a.r - b.r) || (a.k - b.k); });
    var out = arr.map(function (x) { return x.q; });
    if (opts.variants && XDY.extra) {
      var topic = XDY.data.topic(topicId);
      if (topic && XDY.extra.variantSkill(topic)) {
        for (var v = 0; v < 2; v++) {
          var g = XDY.extra.genVariant(topic, topicId + ':' + Date.now() + ':' + v);
          if (g) { g.variantOf = topicId; g.topicId = 'extra:' + XDY.extra.variantSkill(topic); out.push(g); }
        }
      }
    }
    return out;
  };

  /* ---------- 视图 / 路由 ---------- */
  var TABS = ['today', 'textbook', 'wrong', 'report'];
  XDY.TABS = TABS;
  XDY.view = {
    name: 'today', params: {}, tab: 'today', scroll: {}, weekOffset: 0,
    book: { subject: null, volumeId: null, open: {} },
    childSheetOpen: false
  };

  XDY.toast = function (msg) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(XDY._toastTimer);
    XDY._toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  };

  XDY.sheet = function (opts) {
    var overlay = document.getElementById('overlay');
    var box = document.getElementById('sheet');
    var html = "<div class='row between'><div class='t-display sheet-title'>" + (opts.title || '') + '</div>' +
      (opts.locked ? '' : "<button class='badge' data-close='1' aria-label='关闭'>✕</button>") + '</div>';
    if (opts.body) html += "<div class='t-body'>" + opts.body + '</div>';
    if (opts.html) html += opts.html;
    box.innerHTML = html;
    overlay.classList.add('open');
    box.onclick = function (e) {
      if (!opts.locked) {
        var close = e.target.closest('[data-close]');
        if (close) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); return; }
        if (e.target === overlay) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); return; }
      }
      var act = e.target.closest('[data-act]');
      if (act && opts.onAction) opts.onAction(act.getAttribute('data-act'), act, e);
    };
    overlay.onclick = function (e) {
      if (!opts.locked && e.target === overlay) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); }
    };
    if (opts.onMount) opts.onMount(box);
    XDY._sheetOpen = true;
  };

  XDY.closeSheet = function () {
    var ov = document.getElementById('overlay');
    if (ov) ov.classList.remove('open');
    XDY._sheetOpen = false;
  };

  /* 家长验证：修改档案 / 清除数据 / 恢复备份 / 进入家长中心前的密码门 */
  var PARENT_PASSWORD = '19900701';
  XDY.parentGate = function (reason, onPass) {
    XDY.sheet({
      title: '家长验证',
      body: (reason || '请确认是家长在操作') + '：请输入家长密码。',
      html: "<input class='input' id='gate-pwd' type='password' inputmode='numeric' autocomplete='off' maxlength='16' placeholder='输入家长密码' aria-label='家长密码' />" +
        "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='gate-cancel'>取消</button>" +
        "<button class='badge soon grow' style='min-height:46px' data-act='gate-ok'>确认</button></div>",
      onMount: function (box) {
        var el = box.querySelector('#gate-pwd');
        if (el) el.addEventListener('keydown', function (e) { if (e.key === 'Enter') box.querySelector('[data-act="gate-ok"]').click(); });
      },
      onAction: function (act) {
        if (act === 'gate-cancel') { XDY.closeSheet(); return; }
        if (act !== 'gate-ok') return;
        var el = document.getElementById('gate-pwd');
        var val = String(el ? el.value : '').replace(/\s+/g, '');
        if (val === PARENT_PASSWORD) {
          XDY.closeSheet();
          XDY.log('parent_gate_pass', {});
          onPass();
        } else {
          XDY.toast('密码不对，请重试');
          if (el) { el.value = ''; el.focus(); }
        }
      }
    });
  };

  XDY.go = function (name, param) {
    var hash = '#/' + name + (param ? '/' + param : '');
    if (location.hash === hash) XDY.render();
    else location.hash = hash;
  };

  XDY.tab = function (tab) {
    XDY.log('tab_switch', { to: tab });
    XDY.go(tab);
  };

  XDY.parseHash = function () {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/').filter(function (x) { return x !== ''; });
    var name = parts[0] || 'today';
    var allowed = ['today', 'textbook', 'wrong', 'report', 'about', 'topic', 'practice', 'onboarding', 'lesson', 'exam', 'parent'];
    if (allowed.indexOf(name) < 0) name = 'today';
    // 无档案强制建档
    var kids = XDY.children.list();
    if (!kids.length && name !== 'onboarding') {
      location.replace('#/onboarding');
      name = 'onboarding'; parts = ['onboarding'];
    }
    // 切路由时清掉练习会话（除非仍是同一个 practice 路由）
    if (name !== 'practice') XDY.view.practice = null;
    if (name === 'practice' && XDY.view.practice && XDY.view.practice.key !== location.hash) XDY.view.practice = null;
    if (name !== 'about' && name !== 'onboarding') XDY.view.aboutFrom = null;
    if (name !== 'parent') XDY.view.parentUnlocked = false;
    if (name !== XDY.view.name) XDY.view.prev = XDY.view.name;
    XDY.view.name = name;
    XDY.view.params = { id: parts[1] || null };
    if (TABS.indexOf(name) >= 0) XDY.view.tab = name;
    XDY.render();
  };

  XDY.renderTabs = function () {
    var pill = document.getElementById('tab-pill');
    var wrap = document.getElementById('tab-wrap');
    var show = TABS.indexOf(XDY.view.name) >= 0;
    if (wrap) wrap.style.display = show ? '' : 'none';
    if (!show) return;
    var defs = [
      { id: 'today', label: 'TODAY' },
      { id: 'textbook', label: 'BOOKS' },
      { id: 'wrong', label: 'WRONG' },
      { id: 'report', label: 'REPORT' }
    ];
    pill.innerHTML = defs.map(function (t, i) {
      var active = XDY.view.tab === t.id;
      return "<button class='tab-item" + (active ? ' active' : '') + "' data-tab='" + t.id + "' aria-current='" + (active ? 'page' : 'false') + "'>" +
        XDY.svg.tabs[i] + "<span class='tab-label'>" + t.label + '</span></button>';
    }).join('');
    pill.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { XDY.tab(btn.getAttribute('data-tab')); });
    });
  };

  // 平板横屏宽屏：用于页面级双栏布局（portrait / 手机横屏 / 桌面预览保持单栏）
  var WIDE_MQ = '(orientation: landscape) and (min-width: 900px) and (pointer: coarse)';
  XDY.isWide = function () {
    try { return !!(window.matchMedia && window.matchMedia(WIDE_MQ).matches); } catch (e) { return false; }
  };
  XDY._bindWide = function () {
    if (XDY._wideBound || !window.matchMedia) return;
    XDY._wideBound = true;
    var mq = window.matchMedia(WIDE_MQ);
    var onChange = function () { if (XDY.render) XDY.render(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  };

  XDY.render = function () {
    XDY._bindWide();
    var ctx = XDY.context();
    // 错题本里可能留有未加载册次的同步练题：先补加载对应册次再重绘
    if (ctx.state && XDY.load && XDY.load.missingForState && !XDY.load._busy) {
      var mv = XDY.load.missingForState(ctx.state);
      if (mv.length) {
        XDY.load._busy = true;
        Promise.all(mv.map(function (v) { return XDY.load.volume(v); })).then(function (res) {
          XDY.load._busy = false;
          if (res.some(Boolean)) XDY.render();
        }, function () { XDY.load._busy = false; });
      }
    }
    var page = window.Pages[XDY.view.name] || window.Pages.today;
    var content = document.getElementById('content');
    content.setAttribute('data-page', XDY.view.name);
    content.innerHTML = page.render(ctx);
    page.bind(content, ctx);
    XDY.renderTabs();
    content.scrollTop = ctx.fresh ? 0 : (XDY.view.scroll[XDY.view.name] || 0);
    var titles = { today: '今天', textbook: '教材', wrong: '错题本', report: '报告', about: '关于', topic: '知识点', practice: '练习', onboarding: '建档', lesson: '同步练', exam: '考核', parent: '家长中心' };
    document.title = '小豆芽 · ' + (titles[XDY.view.name] || '');
    XDY.log('page_view', { page: XDY.view.name });
  };

  XDY.context = function () {
    var child = XDY.children.current();
    var state = child ? XDY.state.get(child.id) : null;
    var ctx = {
      child: child, state: state, children: XDY.children.list(),
      meta: META, source: META.source, stats: META.stats, syncMeta: SYNC_META,
      name: XDY.view.name, params: XDY.view.params
    };
    if (child) {
      ctx.volumes = XDY.children.volumes(child);
      ctx.task = XDY.todayTask(child, state);
      ctx.plan = XDY.dailyPlan(child, state);
      ctx.mastery = XDY.subjectMastery(child.id);
      ctx.settings = XDY.parent.get(child.id);
      ctx.checkinDone = state.checkin.last === XDY.todayKey();
      ctx.streak = state.checkin.streak || 0;
      ctx.wrongCount = Object.keys(state.wrong).length;
    }
    return ctx;
  };

  /* ---------- 公共头部 / 孩子切换 ---------- */
  XDY.childChip = function (child) {
    return "<button class='child-chip' data-switch-child='1' aria-label='切换孩子'>" + XDY.svg.avatar +
      "<span class='chip-text'>" + child.name + ' · ' + child.grade + '年级</span></button>';
  };

  XDY.topBar = function (ctx) {
    return "<div class='row between topbar'><span class='row' style='gap:6px'>" + XDY.svg.sprout +
      "<span class='t-display brand-name'>小豆芽</span></span>" + XDY.childChip(ctx.child) + '</div>';
  };

  XDY.subHeader = function (title) {
    return "<div class='row subhead'><button class='icon-btn' data-back='1' aria-label='返回'>" + XDY.svg.back + '</button>' +
      "<span class='t-display t-22'>" + title + '</span></div>';
  };

  /* 课文预习卡（p.handout 来自 scripts/ingest/handouts/<passageId>.json，构建时注入） */
  XDY.handoutCard = function (p) {
    var hd = p && p.handout;
    if (!hd) return '';
    var e = XDY.esc;
    var h = "<section class='card info-card col handout-card'>" +
      "<details class='passage-details' open>" +
      "<summary class='passage-sum'><span class='t-title'>预习卡</span>" +
      "<span class='passage-sum-right'><span class='t-meta'>《" + e(hd.title || p.title) + "》</span>" +
      "<span class='passage-arrow' aria-hidden='true'>▾</span></span></summary>" +
      "<div class='hw-body'>";

    if (hd.preview && hd.preview.length) {
      h += "<div class='hw-sec'><div class='hw-h'>预习任务</div><ol class='hw-tasks'>";
      hd.preview.forEach(function (t) { h += '<li>' + e(t) + '</li>'; });
      h += '</ol></div>';
    }

    function charBlock(list) {
      var s = '';
      (list || []).forEach(function (x) {
        s += "<div class='hw-char'><div class='hw-char-top'><span class='hw-hz'>" + e(x.c) + '</span>' +
          "<span class='hw-py'>" + e(x.py) + "</span><span class='hw-meta'>" + e(x.rad) + '部 · ' + x.st + '画</span></div>' +
          "<div class='hw-words'>" + (x.words || []).map(e).join('、') + '</div></div>';
      });
      return s;
    }
    var wr = hd.write || [], rc = hd.recognize || [];
    if (wr.length || rc.length) {
      h += "<div class='hw-sec'><div class='hw-h'>重点字 <span class='t-meta'>会写 " + wr.length + ' 个 · 会认 ' + rc.length + ' 个</span></div>';
      if (wr.length) h += "<div class='hw-sub'>会写（田字格）</div><div class='hw-grid'>" + charBlock(wr) + '</div>';
      if (rc.length) h += "<div class='hw-sub'>会认</div><div class='hw-grid'>" + charBlock(rc) + '</div>';
      h += '</div>';
    }

    if (hd.polyphones && hd.polyphones.length) {
      h += "<div class='hw-sec'><div class='hw-h'>多音字 <span class='t-meta'>" + hd.polyphones.length + ' 个</span></div><div class="hw-poly-list">';
      hd.polyphones.forEach(function (x) {
        h += "<div class='hw-poly'><span class='hw-hz hw-hz-sm'>" + e(x.c) + "</span><div class='hw-poly-rs'>";
        (x.readings || []).forEach(function (r) {
          h += "<div class='hw-poly-r" + (r.here ? ' here' : '') + "'><span class='hw-py'>" + e(r.py) +
            (r.here ? " <span class='hw-here'>本课</span>" : '') + "</span>" +
            "<span class='hw-words'>" + (r.words || []).map(e).join('、') + '</span></div>';
        });
        h += '</div></div>';
      });
      h += '</div></div>';
    }

    if (hd.words && hd.words.length) {
      h += "<div class='hw-sec'><div class='hw-h'>词语解释 <span class='t-meta'>" + hd.words.length + ' 个</span></div><div class="hw-def-list">';
      hd.words.forEach(function (w) {
        h += "<div class='hw-def'><span class='hw-def-w'>" + e(w.w) + "</span><span class='hw-def-d'>" + e(w.d) + '</span></div>';
      });
      h += '</div></div>';
    }

    if (hd.parts && hd.parts.length) {
      h += "<div class='hw-sec'><div class='hw-h'>段意总结</div><div class='hw-parts'>";
      hd.parts.forEach(function (pt) {
        h += "<div class='hw-part'><div class='hw-part-head'><span class='hw-part-no'>" + e(pt.part) + '</span>' +
          (pt.label ? "<span class='badge hw-part-tag'>" + e(pt.label) + '</span>' : '') + '</div>' +
          "<div class='hw-part-text'>" + e(pt.text) + '</div></div>';
      });
      h += '</div></div>';
    }

    if (hd.theme) {
      h += "<div class='hw-sec'><div class='hw-h'>中心思想</div><div class='hw-theme'>" + e(hd.theme) + '</div></div>';
    }

    if (hd.basis) h += "<div class='t-muted hw-basis'>" + e(hd.basis) + '</div>';

    h += '</div></details></section>';
    return h;
  };

  XDY.openChildSwitch = function () {
    var kids = XDY.children.list();
    var cur = XDY.children.current();
    var html = "<div class='sheet-list'>";
    kids.forEach(function (k) {
      var active = cur && k.id === cur.id;
      html += "<button class='card child-row" + (active ? ' active' : '') + "' data-act='pick:" + k.id + "'>" +
        XDY.svg.avatar + "<span class='col grow' style='text-align:left'><span class='t-body' style='font-weight:700'>" + k.name + '</span>' +
        "<span class='t-meta'>" + k.grade + '年级' + (k.semester === '上' ? '上册' : '下册') + '</span></span>' +
        (active ? "<span class='badge done'>当前</span>" : '') + '</button>';
    });
    html += '</div>';
    html += "<div class='row' style='gap:8px'>";
    if (kids.length < 2) html += "<button class='badge grow' style='min-height:44px' data-act='add'>＋ 添加孩子</button>";
    html += "<button class='badge grow' style='min-height:44px' data-act='manage'>管理档案</button></div>";
    XDY.sheet({
      title: '切换孩子',
      html: html,
      onAction: function (act) {
        if (act === 'add') { XDY.closeSheet(); XDY.go('onboarding'); }
        else if (act === 'manage') { XDY.closeSheet(); XDY.go('about'); }
        else if (act.indexOf('pick:') === 0) {
          var id = act.slice(5);
          XDY.children.setCurrent(id);
          XDY.view.book = { subject: null, volumeId: null, open: {} };
          XDY.view.practice = null;
          XDY.closeSheet();
          XDY.log('child_switch', { childId: id });
          if (TABS.indexOf(XDY.view.name) >= 0) XDY.render();
          else XDY.go('today');
          XDY.toast('已切换到 ' + XDY.children.current().name);
        }
      }
    });
  };

  /* ---------- 返回 ---------- */
  XDY.parentOf = function () {
    var n = XDY.view.name;
    if (n === 'topic') return XDY.view.prev === 'today' ? 'today' : 'textbook';
    if (n === 'practice') {
      var pm = XDY.view.practice && XDY.view.practice.mode;
      if (pm === 'review') return 'wrong';
      if (pm === 'sync' && XDY.view.practice.lessonId) return 'lesson';
      if (pm === 'exam') return 'exam';
      return 'today';
    }
    if (n === 'lesson') return 'textbook';
    if (n === 'exam') return 'report';
    if (n === 'parent') return 'report';
    if (n === 'about') return 'report';
    if (n === 'onboarding') return 'about';
    return null;
  };

  XDY.back = function () {
    if (XDY._sheetOpen) { XDY.closeSheet(); return true; }
    if (XDY.view.name === 'practice') {
      var p = XDY.view.practice;
      if (p && p.state !== 'result') {
        XDY.sheet({
          title: '要退出练习吗？',
          body: '已经答过的题会保留，下次还能接着练。',
          html: "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='stay'>继续练</button>" +
            "<button class='badge grow soon' style='min-height:46px' data-act='exit'>退出练习</button></div>",
          onAction: function (act) {
            if (act === 'stay') { XDY.closeSheet(); return; }
            if (act === 'exit') {
              XDY.closeSheet();
              var p = XDY.view.practice || {};
              var mode = p.mode || 'learn';
              var lessonId = p.lessonId;
              XDY.view.practice = null;
              if (mode === 'review') XDY.go('wrong');
              else if (mode === 'sync' && lessonId) XDY.go('lesson', lessonId);
              else if (mode === 'exam') XDY.go('exam');
              else XDY.go('today');
            }
          }
        });
        return true;
      }
      XDY.view.practice = null;
    }
    if (TABS.indexOf(XDY.view.name) >= 0) {
      if (XDY.view.name !== 'today') { XDY.go('today'); return true; }
    } else {
      var parent = XDY.parentOf();
      if (parent) {
        if (XDY.view.name === 'onboarding' && !XDY.children.list().length) {
          XDY.toast('先给小朋友建一份档案吧');
          return true;
        }
        XDY.go(parent);
        return true;
      }
    }
    var now = Date.now();
    if (XDY._lastBack && now - XDY._lastBack < 2000) {
      if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App) {
        window.Capacitor.Plugins.App.exitApp();
      } else {
        XDY.toast('已回到首页');
      }
      return true;
    }
    XDY._lastBack = now;
    XDY.toast('再按一次返回键退出');
    return false;
  };

  XDY.init = function () {
    function tick() {
      var d = new Date();
      var el = document.getElementById('clock');
      if (el) el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    }
    tick();
    setInterval(tick, 30000);
    XDY.time.start();
    setInterval(function () {
      XDY.time.tick(document.visibilityState !== 'hidden');
    }, 15000);
    try {
      document.addEventListener('visibilitychange', function () {
        if (document.visibilityState === 'hidden') {
          var c = XDY.children.current();
          if (c) XDY.time.flush(c.id);
        }
        XDY.time.tick(document.visibilityState !== 'hidden');
      });
    } catch (e) {}
    window.addEventListener('hashchange', XDY.parseHash);
    document.addEventListener('click', function (e) {
      var sw = e.target.closest('[data-switch-child]');
      if (sw) { XDY.openChildSwitch(); return; }
      var bk = e.target.closest('[data-back]');
      if (bk) { XDY.back(); }
    });
    XDY.parseHash();
  };
})();
