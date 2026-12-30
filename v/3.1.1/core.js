/* 小豆芽 V3 · 核心运行时：本地档案、学习状态、题库访问、路由、弹层、埋点 */
(function () {
  'use strict';

  var PREFIX = 'xiaodoya:v3:';
  var XDY = window.XDY = {};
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
  var SYNC_LESSONS = window.XDY_SYNC_LESSONS || {};
  var volumeIndex = {};
  var topicIndex = {}; // qid -> { q, topicId }
  META.subjects.forEach(function (s) {
    s.volumes.forEach(function (v) {
      volumeIndex[v.id] = { volume: v, subject: s };
    });
  });
  Object.keys(QUESTIONS).forEach(function (tid) {
    QUESTIONS[tid].forEach(function (q) { topicIndex[q.id] = { q: q, topicId: tid }; });
  });
  Object.keys(SYNC_LESSONS).forEach(function (lid) {
    var lesson = SYNC_LESSONS[lid];
    (lesson.questions || []).forEach(function (q) { topicIndex[q.id] = { q: q, topicId: 'sync:' + lid, sync: lid }; });
  });

  function syncPseudoTopic(lessonId) {
    var l = SYNC_LESSONS[lessonId];
    if (!l) return null;
    return {
      id: 'sync:' + lessonId, subject: l.subject, name: l.title,
      chapter: '课本同步练 · ' + (l.unitTitle || '') + (l.kind === 'exam' ? '（单元挑战）' : ''),
      pseudo: true, lessonId: lessonId
    };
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
      if (typeof id === 'string' && id.indexOf('sync:') === 0) return syncPseudoTopic(id.slice(5));
      return TOPICS[id] || null;
    },
    questions: function (topicId) { return QUESTIONS[topicId] || []; },
    questionById: function (qid) { return topicIndex[qid] || null; },
    volumeTopics: function (vol) {
      var out = [];
      vol.units.forEach(function (u) {
        u.topics.forEach(function (tid) { if (TOPICS[tid]) out.push(TOPICS[tid]); });
      });
      return out;
    }
  };

  XDY.sync = {
    meta: SYNC_META,
    stats: SYNC_META ? SYNC_META.stats : null,
    lesson: function (id) { return SYNC_LESSONS[id] || null; },
    volume: function (vid) { return SYNC_META && SYNC_META.volumes ? (SYNC_META.volumes[vid] || null) : null; }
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
  var STATE_VERSION = 3;
  var EMPTY_STATE = { schemaVersion: STATE_VERSION, topics: {}, wrong: {}, days: {}, checkin: { last: '', streak: 0 } };
  XDY.STATE_VERSION = STATE_VERSION;

  function emptyState() { return JSON.parse(JSON.stringify(EMPTY_STATE)); }

  // 返回 null=无法识别；{tooNew:true}=来自更高版本；否则返回规范化后的状态
  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var v = typeof raw.schemaVersion === 'number' ? raw.schemaVersion : 1;
    if (v > STATE_VERSION) return { tooNew: true, raw: raw, version: v };
    // v1 → v3：字段名未变，只补齐缺失字段；后续版本升级在此按 v 逐级迁移
    var s = raw;
    s.topics = s.topics && typeof s.topics === 'object' ? s.topics : {};
    s.wrong = s.wrong && typeof s.wrong === 'object' ? s.wrong : {};
    s.days = s.days && typeof s.days === 'object' ? s.days : {};
    if (!s.checkin || typeof s.checkin !== 'object') s.checkin = { last: '', streak: 0 };
    if (typeof s.checkin.streak !== 'number') s.checkin.streak = 0;
    if (typeof s.checkin.last !== 'string') s.checkin.last = '';
    s.schemaVersion = STATE_VERSION;
    return s;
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
  XDY.topicStatus = function (state, topicId) {
    var t = state.topics[topicId];
    if (!t) return 'u';
    return t.ok >= 2 ? 'm' : 'l';
  };

  XDY.recordAnswer = function (childId, topicId, qid, correct) {
    var st = XDY.state.get(childId);
    var tp = st.topics[topicId] || (st.topics[topicId] = { ok: 0, bad: 0, st: 'l', t: 0 });
    var dayKey = XDY.todayKey();
    var day = st.days[dayKey] || (st.days[dayKey] = { q: 0, ok: 0 });
    day.q += 1;
    if (correct) {
      day.ok += 1;
      tp.ok += 1; tp.bad = tp.bad; tp.st = tp.ok >= 2 ? 'm' : 'l'; tp.t = Date.now();
      var w = st.wrong[qid];
      if (w) {
        w.c = (w.c || 0) + 1;
        if (w.c >= 2) delete st.wrong[qid];
      }
    } else {
      tp.ok = 0; tp.bad += 1; tp.st = 'l'; tp.t = Date.now();
      var w2 = st.wrong[qid] || (st.wrong[qid] = { n: 0, c: 0, topicId: topicId, t: 0 });
      w2.n += 1; w2.c = 0; w2.t = Date.now();
    }
    XDY.state.save(childId, st);
    return st;
  };

  XDY.wrongList = function (childId) {
    var st = XDY.state.get(childId);
    var out = [];
    Object.keys(st.wrong).forEach(function (qid) {
      var w = st.wrong[qid];
      var ref = XDY.data.questionById(qid);
      var topic = XDY.data.topic(w.topicId || (ref && ref.topicId));
      if (!ref || !topic) return;
      out.push({ qid: qid, topicId: topic.id, topic: topic, question: ref.q, n: w.n || 1, c: w.c || 0, t: w.t || 0 });
    });
    out.sort(function (a, b) { return (b.n - a.n) || (b.t - a.t); });
    return out;
  };

  XDY.weekStats = function (childId, offset) {
    var st = XDY.state.get(childId);
    var wk = XDY.weekRange(offset);
    var q = 0, ok = 0, mask = [];
    wk.keys.forEach(function (k) {
      var d = st.days[k];
      if (d && d.q > 0) { q += d.q; ok += d.ok; mask.push(true); }
      else mask.push(false);
    });
    return {
      week: wk, questions: q, correct: ok,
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

  XDY.todayTask = function (child, state) {
    // 1) 有待复习错题 → 先复习
    var wrong = XDY.wrongList(child.id);
    if (wrong.length) {
      return { kind: 'review', count: wrong.length, questions: Math.min(3, wrong.length) };
    }
    // 2) 依次取当天轮转科目的第一个未掌握知识点
    var subs = ['chinese', 'math', 'english'].filter(function (sid) {
      return !!XDY.data.volumeOf(sid, child.grade, child.semester);
    });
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
          if (XDY.topicStatus(state, tid) !== 'm' && XDY.data.topic(tid)) {
            return { kind: 'learn', topicId: tid, topic: XDY.data.topic(tid), unit: unit, volume: vol, subject: sid };
          }
        }
      }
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
  XDY.pickQuestions = function (topicId) {
    var qs = XDY.data.questions(topicId).slice();
    var arr = qs.map(function (q, i) {
      return { q: q, i: i, r: DIFF_ORDER[q.difficulty] == null ? 9 : DIFF_ORDER[q.difficulty], k: Math.random() };
    });
    arr.sort(function (a, b) { return (a.r - b.r) || (a.k - b.k); });
    return arr.map(function (x) { return x.q; });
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
      "<button class='badge' data-close='1' aria-label='关闭'>✕</button></div>";
    if (opts.body) html += "<div class='t-body'>" + opts.body + '</div>';
    if (opts.html) html += opts.html;
    box.innerHTML = html;
    overlay.classList.add('open');
    box.onclick = function (e) {
      var close = e.target.closest('[data-close]');
      if (close) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); return; }
      if (e.target === overlay) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); return; }
      var act = e.target.closest('[data-act]');
      if (act && opts.onAction) opts.onAction(act.getAttribute('data-act'), act, e);
    };
    overlay.onclick = function (e) {
      if (e.target === overlay) { XDY.closeSheet(); if (opts.onClose) opts.onClose(); }
    };
    if (opts.onMount) opts.onMount(box);
    XDY._sheetOpen = true;
  };

  XDY.closeSheet = function () {
    var ov = document.getElementById('overlay');
    if (ov) ov.classList.remove('open');
    XDY._sheetOpen = false;
  };

  /* 家长验证：修改档案 / 清除数据 / 恢复备份前的简单算术门 */
  XDY.parentGate = function (reason, onPass) {
    var a = 12 + Math.floor(Math.random() * 18);
    var b = 3 + Math.floor(Math.random() * 7);
    var c = 1 + Math.floor(Math.random() * 9);
    var ans = a * b - c;
    XDY.sheet({
      title: '家长验证',
      body: (reason || '请确认是家长在操作') + '：算一下下面这道题。',
      html: "<div style='font-family:var(--font-num);font-size:28px;font-weight:700;text-align:center;padding:6px 0' aria-label='验证题'>" +
        a + ' × ' + b + ' − ' + c + ' = ?</div>' +
        "<input class='input' id='gate-ans' inputmode='numeric' autocomplete='off' placeholder='输入答案' />" +
        "<div class='row' style='gap:8px'><button class='badge grow' style='min-height:46px' data-act='gate-cancel'>取消</button>" +
        "<button class='badge soon grow' style='min-height:46px' data-act='gate-ok'>确认</button></div>",
      onMount: function (box) {
        var el = box.querySelector('#gate-ans');
        if (el) el.addEventListener('keydown', function (e) { if (e.key === 'Enter') box.querySelector('[data-act="gate-ok"]').click(); });
      },
      onAction: function (act) {
        if (act === 'gate-cancel') { XDY.closeSheet(); return; }
        if (act !== 'gate-ok') return;
        var el = document.getElementById('gate-ans');
        var val = String(el ? el.value : '').replace(/\s+/g, '');
        if (val === String(ans)) {
          XDY.closeSheet();
          XDY.log('parent_gate_pass', {});
          onPass();
        } else {
          XDY.toast('答案不对，再算一次');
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
    var allowed = ['today', 'textbook', 'wrong', 'report', 'about', 'topic', 'practice', 'onboarding', 'lesson'];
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

  XDY.render = function () {
    var ctx = XDY.context();
    var page = window.Pages[XDY.view.name] || window.Pages.today;
    var content = document.getElementById('content');
    content.innerHTML = page.render(ctx);
    page.bind(content, ctx);
    XDY.renderTabs();
    content.scrollTop = ctx.fresh ? 0 : (XDY.view.scroll[XDY.view.name] || 0);
    var titles = { today: '今天', textbook: '教材', wrong: '错题本', report: '报告', about: '关于', topic: '知识点', practice: '练习', onboarding: '建档' };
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
      ctx.mastery = XDY.subjectMastery(child.id);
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
      return 'today';
    }
    if (n === 'lesson') return 'textbook';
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
