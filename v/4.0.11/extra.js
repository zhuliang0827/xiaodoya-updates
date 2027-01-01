/* 小豆芽 V4 · 课外拓展：数学生成题、跨册挑战题、静态拓展题包、确定性随机 */
(function () {
  'use strict';
  var XDY = window.XDY = window.XDY || {};

  /* ---------- 确定性随机 ---------- */
  function hashStr(s) {
    var h = 2166136261;
    s = String(s);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    var a = (typeof seed === 'number' ? seed : hashStr(seed)) >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ri(r, min, max) { return min + Math.floor(r() * (max - min + 1)); }
  function pick(r, arr) { return arr[Math.floor(r() * arr.length)]; }

  /* ---------- 数学口算/计算生成器 ---------- */
  var SKILLS = {
    math_g1_add20: {
      name: '20 以内加减法', subject: 'math', gradeMin: 1, gradeMax: 2, difficulty: 'basic',
      gen: function (r) {
        if (r() < 0.5) {
          var a = ri(r, 2, 16), b = ri(r, 1, Math.min(18, 20 - a));
          return { prompt: a + ' + ' + b + ' = ?', answer: String(a + b), explain: a + ' + ' + b + ' = ' + (a + b) };
        }
        var x = ri(r, 5, 20), y = ri(r, 1, x);
        return { prompt: x + ' − ' + y + ' = ?', answer: String(x - y), explain: x + ' − ' + y + ' = ' + (x - y) };
      }
    },
    math_g2_add100: {
      name: '100 以内加减法', subject: 'math', gradeMin: 2, gradeMax: 3, difficulty: 'standard',
      gen: function (r) {
        if (r() < 0.5) {
          var a = ri(r, 12, 79), b = ri(r, 8, 100 - a);
          return { prompt: a + ' + ' + b + ' = ?', answer: String(a + b), explain: a + ' + ' + b + ' = ' + (a + b) };
        }
        var x = ri(r, 20, 100), y = ri(r, 5, x);
        return { prompt: x + ' − ' + y + ' = ?', answer: String(x - y), explain: x + ' − ' + y + ' = ' + (x - y) };
      }
    },
    math_g2_mul: {
      name: '表内乘法', subject: 'math', gradeMin: 2, gradeMax: 3, difficulty: 'standard',
      gen: function (r) {
        var a = ri(r, 2, 9), b = ri(r, 2, 9);
        if (r() < 0.5) return { prompt: a + ' × ' + b + ' = ?', answer: String(a * b), explain: '乘法口诀：' + a + ' × ' + b + ' = ' + (a * b) };
        var p = a * b;
        return { prompt: p + ' ÷ ' + a + ' = ?', answer: String(b), explain: '因为 ' + a + ' × ' + b + ' = ' + p + '，所以 ' + p + ' ÷ ' + a + ' = ' + b };
      }
    },
    math_g3_mul1: {
      name: '两三位数乘一位数', subject: 'math', gradeMin: 3, gradeMax: 4, difficulty: 'standard',
      gen: function (r) {
        var a = ri(r, 12, 399), b = ri(r, 2, 9);
        return { prompt: a + ' × ' + b + ' = ?', answer: String(a * b), explain: a + ' × ' + b + ' = ' + (a * b) };
      }
    },
    math_g3_div1: {
      name: '两三位数除以一位数', subject: 'math', gradeMin: 3, gradeMax: 4, difficulty: 'standard',
      gen: function (r) {
        var b = ri(r, 2, 9), q = ri(r, 11, 99), a = b * q;
        return { prompt: a + ' ÷ ' + b + ' = ?', answer: String(q), explain: '因为 ' + b + ' × ' + q + ' = ' + a + '，所以 ' + a + ' ÷ ' + b + ' = ' + q };
      }
    },
    math_g4_mul2: {
      name: '两位数乘两位数', subject: 'math', gradeMin: 4, gradeMax: 5, difficulty: 'advanced',
      gen: function (r) {
        var a = ri(r, 11, 99), b = ri(r, 11, 99);
        return { prompt: a + ' × ' + b + ' = ?', answer: String(a * b), explain: a + ' × ' + b + ' = ' + (a * b) };
      }
    },
    math_g4_bigadd: {
      name: '多位数加减法', subject: 'math', gradeMin: 4, gradeMax: 5, difficulty: 'standard',
      gen: function (r) {
        if (r() < 0.5) {
          var a = ri(r, 1000, 8999), b = ri(r, 100, 1000);
          return { prompt: a + ' + ' + b + ' = ?', answer: String(a + b), explain: a + ' + ' + b + ' = ' + (a + b) };
        }
        var x = ri(r, 2000, 9999), y = ri(r, 100, x);
        return { prompt: x + ' − ' + y + ' = ?', answer: String(x - y), explain: x + ' − ' + y + ' = ' + (x - y) };
      }
    },
    math_g5_decimal: {
      name: '小数加减法', subject: 'math', gradeMin: 4, gradeMax: 6, difficulty: 'standard',
      gen: function (r) {
        var a = ri(r, 10, 490) / 10, b = ri(r, 10, 490) / 10;
        function fmt(n) { return String(Math.round(n * 10) / 10); }
        if (r() < 0.5) return { prompt: fmt(a) + ' + ' + fmt(b) + ' = ?', answer: fmt(a + b), explain: '小数点对齐再相加：' + fmt(a + b) };
        var x = Math.max(a, b), y = Math.min(a, b);
        return { prompt: fmt(x) + ' − ' + fmt(y) + ' = ?', answer: fmt(x - y), explain: '小数点对齐再相减：' + fmt(x - y) };
      }
    },
    math_g5_fraction: {
      name: '同分母分数加减', subject: 'math', gradeMin: 5, gradeMax: 6, difficulty: 'standard',
      gen: function (r) {
        var d = pick(r, [4, 5, 6, 8, 9, 10, 12]);
        var a = ri(r, 1, d - 1), b = ri(r, 1, d - 1);
        function reduce(n, den) { return n === 0 ? '0' : (n % den === 0 ? String(n / den) : n + '/' + den); }
        if (r() < 0.5) {
          var s = a + b;
          return { prompt: a + '/' + d + ' + ' + b + '/' + d + ' = ?（写成最简分数）', answer: reduce(s, d), explain: '分母不变，分子相加：' + s + '/' + d + ' = ' + reduce(s, d) };
        }
        var x = Math.max(a, b), y = Math.min(a, b);
        return { prompt: x + '/' + d + ' − ' + y + '/' + d + ' = ?（写成最简分数）', answer: reduce(x - y, d), explain: '分母不变，分子相减：' + (x - y) + '/' + d + ' = ' + reduce(x - y, d) };
      }
    },
    math_g6_percent: {
      name: '百分数计算', subject: 'math', gradeMin: 6, gradeMax: 6, difficulty: 'advanced',
      gen: function (r) {
        var p = pick(r, [10, 20, 25, 30, 40, 50, 60, 75]);
        var n = pick(r, [20, 40, 60, 80, 100, 120, 200]);
        var ans = n * p / 100;
        return { prompt: n + ' 的 ' + p + '% 是多少？', answer: String(ans), explain: n + ' × ' + p + '% = ' + n + ' × ' + (p / 100) + ' = ' + ans };
      }
    }
  };
  var SKILL_IDS = Object.keys(SKILLS);

  function skillsForGrade(grade) {
    return SKILL_IDS.filter(function (id) {
      var s = SKILLS[id];
      return grade >= s.gradeMin && grade <= s.gradeMax;
    });
  }

  function generate(skillId, seed) {
    var s = SKILLS[skillId];
    if (!s) return null;
    var r = rng(String(skillId) + ':' + seed);
    var g = s.gen(r);
    return {
      id: 'gen:' + skillId + ':' + seed,
      type: 'numeric',
      difficulty: s.difficulty,
      subject: s.subject,
      pool: 'extra',
      skill: skillId,
      skillName: s.name,
      prompt: g.prompt,
      answer: g.answer,
      explain: g.explain,
      keepOrder: true
    };
  }

  /* 知识点 → 生成技能（按名称关键词做启发式映射，找不到返回 null） */
  var KEYWORD_SKILLS = [
    { re: /分数/, skill: 'math_g5_fraction' },
    { re: /百分/, skill: 'math_g6_percent' },
    { re: /小数/, skill: 'math_g5_decimal' },
    { re: /乘/, skill: 'math_g2_mul' },
    { re: /除/, skill: 'math_g2_mul' }
  ];
  function variantSkill(topic) {
    if (!topic || topic.subject !== 'math') return null;
    var grades = skillsForGrade(topic.grade || 1);
    if (/乘法口诀|表内/.test(topic.name || '')) return grades.indexOf('math_g2_mul') >= 0 ? 'math_g2_mul' : null;
    for (var i = 0; i < KEYWORD_SKILLS.length; i++) {
      if (KEYWORD_SKILLS[i].re.test(topic.name || '') && grades.indexOf(KEYWORD_SKILLS[i].skill) >= 0) return KEYWORD_SKILLS[i].skill;
    }
    if (/加减|加|减/.test(topic.name || '')) {
      if (grades.indexOf('math_g1_add20') >= 0) return 'math_g1_add20';
      if (grades.indexOf('math_g2_add100') >= 0) return 'math_g2_add100';
      if (grades.indexOf('math_g4_bigadd') >= 0) return 'math_g4_bigadd';
    }
    return null;
  }

  function genVariant(topic, seed) {
    var sk = variantSkill(topic);
    if (!sk) return null;
    var q = generate(sk, seed);
    if (q) { q.topicId = 'extra:' + sk; q.variantOf = topic.id; }
    return q;
  }

  /* ---------- 静态拓展题包（语文 / 英语 / 数学应用题 / 英语阅读理解 / 语文阅读理解 / 语文习作） ---------- */
  var PACK_SUBJECT = { english_reading: 'english', chinese_reading: 'chinese', chinese_writing: 'chinese' };
  var PACK_IDS = ['chinese', 'english', 'math', 'english_reading', 'chinese_reading', 'chinese_writing'];
  function packQuestions(subject) {
    var packs = window.XDY_EXTRA_PACKS || {};
    var list = packs[subject] || [];
    var subj = PACK_SUBJECT[subject] || subject;
    return list.map(function (q) {
      var out = Object.assign({}, q);
      out.id = q.id.indexOf('extra:') === 0 ? q.id : 'extra:' + q.id;
      out.subject = subj;
      out.pool = 'extra';
      out.topicId = 'extra:' + subject + ':' + q.skill;
      return out;
    });
  }

  /* ---------- 跨册挑战题 ---------- */
  function crossVolumeQuestions(child, count, seedStr, exclude) {
    var ex = {};
    (exclude || []).forEach(function (id) { ex[id] = 1; });
    var r = rng('cross:' + seedStr);
    var pool = [];
    ['chinese', 'math', 'english'].forEach(function (sid) {
      var subj = XDY.data.subject(sid);
      if (!subj) return;
      var later = subj.volumes.filter(function (v) {
        if (v.grade > child.grade) return true;
        if (v.grade === child.grade && child.semester === '上' && v.semester === '下') return true;
        return false;
      });
      if (!later.length) later = subj.volumes.slice(); // 已到最高册：从本科全部册里挑
      later.forEach(function (v) {
        XDY.data.volumeTopics(v).forEach(function (t) {
          XDY.data.questions(t.id).forEach(function (q) {
            if (!ex[q.id] && !(q.choice === undefined && !q.answer)) pool.push({ q: q, topic: t });
          });
        });
      });
    });
    // 洗牌取前 count 个，尽量分散到不同学科/知识点
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    var out = [], usedTopic = {};
    for (var k = 0; k < pool.length && out.length < count; k++) {
      if (usedTopic[pool[k].topic.id]) continue;
      usedTopic[pool[k].topic.id] = 1;
      var q = Object.assign({}, pool[k].q);
      q.pool = 'challenge';
      q.originTopicId = pool[k].topic.id;
      out.push(q);
    }
    // 不够则放宽
    for (var m = 0; m < pool.length && out.length < count; m++) {
      var q2 = Object.assign({}, pool[m].q);
      if (ex[q2.id]) continue;
      q2.pool = 'challenge';
      q2.originTopicId = pool[m].topic.id;
      ex[q2.id] = 1;
      out.push(q2);
    }
    return out;
  }

  /* ---------- 组一套课外练习 ---------- */
  function pickExtra(child, count, seedStr, exclude) {
    var ex = {};
    (exclude || []).forEach(function (id) { ex[id] = 1; });
    var r = rng('extra:' + seedStr);
    var out = [];
    var skills = skillsForGrade(child.grade);
    if (!skills.length) skills = skillsForGrade(Math.min(3, child.grade));
    // 数学生成题：约一半
    var genCount = Math.min(Math.ceil(count / 2), count);
    var tries = 0;
    while (out.length < genCount && skills.length && tries < count * 6) {
      tries++;
      var sk = pick(r, skills);
      var q = generate(sk, seedStr + ':' + out.length + ':' + tries);
      if (ex[q.id]) continue;
      ex[q.id] = 1;
      q.topicId = 'extra:' + sk;
      out.push(q);
    }
    // 静态拓展题（语文/英语/数学应用题/英语阅读理解/语文阅读理解/语文习作）
    var packs = [];
    PACK_IDS.forEach(function (sid) {
      if ((sid === 'english' || sid === 'english_reading') && child.grade < 3) return;
      packQuestions(sid).forEach(function (q) {
        if (ex[q.id]) return;
        if (q.grade && q.grade > child.grade) return; // 只出到当前年级及以下
        packs.push(q);
      });
    });
    for (var i = packs.length - 1; i > 0; i--) {
      var j = Math.floor(r() * (i + 1));
      var t = packs[i]; packs[i] = packs[j]; packs[j] = t;
    }
    var packTarget = out.length + Math.ceil((count - out.length) / 2);
    for (var p = 0; p < packs.length && out.length < packTarget; p++) {
      ex[packs[p].id] = 1;
      out.push(packs[p]);
    }
    // 剩下的用跨册挑战题补齐
    var remain = crossVolumeQuestions(child, count - out.length, seedStr, Object.keys(ex));
    remain.forEach(function (q) { ex[q.id] = 1; out.push(q); });
    return out.slice(0, count);
  }

  XDY.extra = {
    hashStr: hashStr,
    rng: rng,
    SKILLS: SKILLS,
    skillIds: SKILL_IDS,
    skillsForGrade: skillsForGrade,
    generate: generate,
    variantSkill: variantSkill,
    genVariant: genVariant,
    packQuestions: packQuestions,
    crossVolumeQuestions: crossVolumeQuestions,
    pickExtra: pickExtra
  };
})();
