/* AI API 비용 계산기 — 계산 로직
   단가 출처(2026-12-17 확인, USD / 1M tokens, Standard 단가)
   · OpenAI   https://developers.openai.com/api/docs/pricing
   · Anthropic https://platform.claude.com/docs/en/about-claude/pricing
   · Google   https://ai.google.dev/gemini-api/docs/pricing
   값을 고칠 때는 각사 공식 문서를 다시 확인하고 이 파일만 수정하면 두 언어 페이지에 함께 반영됩니다. */

(function () {
  'use strict';

  var LANG = (document.documentElement.lang || 'ko').slice(0, 2);
  var I18N = window.AI_COST_I18N || {};

  function T(key, fallback) {
    return (I18N[key] !== undefined ? I18N[key] : fallback);
  }

  /* ── 단가표 ─────────────────────────────────────────
     input / output / cached: 1M 토큰당 달러(Standard)
     longMul: 입력이 272K 토큰을 넘는 요청에 적용되는 배수(OpenAI Long rates)
     tierAt / tier: 일정 토큰을 넘는 프롬프트에 적용되는 별도 단가(Claude Haiku 5.5) */
  var MODELS = {
    'gpt-6.3-astra': { vendor: 'OpenAI', name: 'GPT-6.3 Astra', input: 8.00, output: 40.00, cached: 0.40, longMul: 2 },
    'gpt-6.2-sol': { vendor: 'OpenAI', name: 'GPT-6.2 Sol', input: 2.00, output: 10.00, cached: 0.10, longMul: 2 },
    'gpt-6.1-terra': { vendor: 'OpenAI', name: 'GPT-6.1 Terra', input: 1.00, output: 5.00, cached: 0.05, longMul: 2 },
    'gpt-6-luna': { vendor: 'OpenAI', name: 'GPT-6 Luna', input: 0.10, output: 0.50, cached: 0.01, longMul: 2 },

    'claude-fable-5.2': { vendor: 'Anthropic', name: 'Claude Fable 5.2', input: 8.00, output: 40.00, cached: 0.20 },
    'claude-opus-5.5': { vendor: 'Anthropic', name: 'Claude Opus 5.5', input: 4.00, output: 20.00, cached: 0.20 },
    'claude-sonnet-5.5': { vendor: 'Anthropic', name: 'Claude Sonnet 5.5', input: 2.00, output: 10.00, cached: 0.10 },
    'claude-haiku-5.5': {
      vendor: 'Anthropic', name: 'Claude Haiku 5.5', input: 0.10, output: 0.50, cached: 0.01,
      tierAt: 100000, tier: { input: 0.50, output: 2.50, cached: 0.05 }
    },

    'gemini-4-carbon': { vendor: 'Google', name: 'Gemini 4 Carbon', input: 4.00, output: 20.00, cached: 0.20 },
    'gemini-4-neon': { vendor: 'Google', name: 'Gemini 4 Neon', input: 3.00, output: 15.00, cached: 0.15 },
    'gemini-4-hydrogen': { vendor: 'Google', name: 'Gemini 4 Hydrogen', input: 1.50, output: 7.50, cached: 0.075 }
  };

  var GROUPS = [
    { label: 'OpenAI', keys: ['gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna'] },
    { label: 'Anthropic', keys: ['claude-fable-5.2', 'claude-opus-5.5', 'claude-sonnet-5.5', 'claude-haiku-5.5'] },
    { label: 'Google', keys: ['gemini-4-carbon', 'gemini-4-neon', 'gemini-4-hydrogen'] }
  ];

  var PRESETS = {
    docs: { r: 8000, i: 6000, o: 500, c: 60 },
    chat: { r: 60000, i: 1800, o: 220, c: 70 },
    code: { r: 25000, i: 12000, o: 900, c: 55 }
  };

  var DEFAULTS = {
    r: 8000, i: 6000, o: 500, c: 60, fx: 1354, batch: false,
    m: ['gpt-6.3-astra', 'claude-sonnet-5.5', 'gemini-4-neon']
  };

  var DAYS = 30;

  /* ── 숫자 서식 ──────────────────────────────────── */

  function num(v, digits) {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    }).format(v);
  }

  function usd(v) {
    if (!isFinite(v) || v <= 0) return '$0';
    if (v < 0.01) return '$' + v.toFixed(4);
    if (v < 1) return '$' + v.toFixed(3);
    if (v < 1000) return '$' + v.toFixed(2).replace(/\.00$/, '');
    return '$' + num(Math.round(v));
  }

  function krw(v) {
    if (!isFinite(v) || v <= 0) return LANG === 'ko' ? '0원' : '₩0';
    if (LANG !== 'ko') {
      if (v < 1) return '<₩1';
      return '₩' + num(Math.round(v));
    }
    if (v < 1) return '1원 미만';
    if (v < 1000) return num(Math.round(v)) + '원';
    if (v < 10000) return num(Math.round(v / 10) * 10) + '원';
    var man = v / 10000;
    if (man < 10000) {
      var shown = man >= 100 ? num(Math.round(man)) : man.toFixed(man < 10 ? 1 : 0);
      return shown.replace(/\.0$/, '') + '만 원';
    }
    return (v / 100000000).toFixed(1) + '억 원';
  }

  function tokens(v) {
    if (LANG === 'ko') {
      if (v >= 100000000) return (v / 100000000).toFixed(1) + '억';
      if (v >= 10000) return num(Math.round(v / 10000)) + '만';
      return num(Math.round(v));
    }
    if (v >= 1000000000) return (v / 1000000000).toFixed(1) + 'B';
    if (v >= 1000000) return (v / 1000000).toFixed(1) + 'M';
    if (v >= 1000) return num(Math.round(v / 1000)) + 'K';
    return num(Math.round(v));
  }

  /* ── 계산 ───────────────────────────────────────── */

  function ratesFor(model, inputTokens, batch) {
    var r = { input: model.input, output: model.output, cached: model.cached };
    if (model.tier && inputTokens > model.tierAt) {
      r = { input: model.tier.input, output: model.tier.output, cached: model.tier.cached };
    } else if (model.longMul && inputTokens > 272000) {
      r.input *= model.longMul;
      r.output *= model.longMul;
      r.cached *= model.longMul;
    }
    if (batch) {
      r.input *= 0.5;
      r.output *= 0.5;
      r.cached *= 0.5;
    }
    return r;
  }

  function costOf(key, s) {
    var model = MODELS[key];
    if (!model) return null;
    var rates = ratesFor(model, s.i, s.batch);
    var inputTokens = s.r * s.i;
    var outputTokens = s.r * s.o;
    var cachedTokens = inputTokens * (s.c / 100);
    var freshTokens = inputTokens - cachedTokens;

    var inputCost = (freshTokens / 1e6) * rates.input + (cachedTokens / 1e6) * rates.cached;
    var outputCost = (outputTokens / 1e6) * rates.output;
    var total = inputCost + outputCost;
    var noCacheCost = (inputTokens / 1e6) * rates.input;

    return {
      key: key,
      model: model,
      inputCost: inputCost,
      outputCost: outputCost,
      total: total,
      saving: Math.max(0, noCacheCost - inputCost),
      perRequest: s.r > 0 ? total / s.r : 0,
      inputTokens: inputTokens,
      outputTokens: outputTokens
    };
  }

  /* ── 상태 ───────────────────────────────────────── */

  var state = {
    r: DEFAULTS.r, i: DEFAULTS.i, o: DEFAULTS.o, c: DEFAULTS.c,
    fx: DEFAULTS.fx, batch: DEFAULTS.batch, m: DEFAULTS.m.slice()
  };

  var root = document.getElementById('calculator');
  if (!root) return;

  var el = {
    r: document.getElementById('in-requests'),
    rRange: document.getElementById('rng-requests'),
    i: document.getElementById('in-input'),
    iRange: document.getElementById('rng-input'),
    o: document.getElementById('in-output'),
    oRange: document.getElementById('rng-output'),
    c: document.getElementById('in-cache'),
    cRange: document.getElementById('rng-cache'),
    fx: document.getElementById('in-fx'),
    batch: document.getElementById('in-batch'),
    selects: [
      document.getElementById('model-1'),
      document.getElementById('model-2'),
      document.getElementById('model-3')
    ],
    cards: [
      root.querySelector('[data-slot="1"]'),
      root.querySelector('[data-slot="2"]'),
      root.querySelector('[data-slot="3"]')
    ],
    presets: Array.prototype.slice.call(root.querySelectorAll('[data-preset]')),
    summary: document.getElementById('calc-summary'),
    msg: document.getElementById('calc-msg'),
    copy: document.getElementById('copy-link'),
    reset: document.getElementById('reset-calc')
  };

  /* ── 모델 선택지 만들기 ─────────────────────────── */

  function fillSelects() {
    el.selects.forEach(function (select) {
      if (!select) return;
      var current = select.value;
      select.innerHTML = '';
      var none = document.createElement('option');
      none.value = '';
      none.textContent = T('none', '선택 안 함');
      select.appendChild(none);
      GROUPS.forEach(function (group) {
        var og = document.createElement('optgroup');
        og.label = group.label;
        group.keys.forEach(function (key) {
          var opt = document.createElement('option');
          opt.value = key;
          opt.textContent = MODELS[key].name;
          og.appendChild(opt);
        });
        select.appendChild(og);
      });
      select.value = current;
    });
  }

  /* ── 입력 바인딩 ────────────────────────────────── */

  function clampInt(raw, min, max, fallback) {
    var v = parseInt(raw, 10);
    if (!isFinite(v)) v = fallback;
    if (v < min) v = min;
    if (v > max) v = max;
    return v;
  }

  function bindPair(numberEl, rangeEl, key, min, max) {
    if (!numberEl) return;
    numberEl.addEventListener('input', function () {
      var v = clampInt(numberEl.value, min, max, state[key]);
      state[key] = v;
      if (rangeEl) rangeEl.value = Math.min(v, parseInt(rangeEl.max, 10));
      markPreset(null);
      render();
    });
    numberEl.addEventListener('blur', function () {
      numberEl.value = state[key];
    });
    if (rangeEl) {
      rangeEl.addEventListener('input', function () {
        state[key] = parseInt(rangeEl.value, 10);
        numberEl.value = state[key];
        markPreset(null);
        render();
      });
    }
  }

  function syncInputs() {
    if (el.r) el.r.value = state.r;
    if (el.i) el.i.value = state.i;
    if (el.o) el.o.value = state.o;
    if (el.c) el.c.value = state.c;
    if (el.fx) el.fx.value = state.fx;
    if (el.rRange) el.rRange.value = Math.min(state.r, parseInt(el.rRange.max, 10));
    if (el.iRange) el.iRange.value = Math.min(state.i, parseInt(el.iRange.max, 10));
    if (el.oRange) el.oRange.value = Math.min(state.o, parseInt(el.oRange.max, 10));
    if (el.cRange) el.cRange.value = state.c;
    if (el.batch) el.batch.checked = state.batch;
    el.selects.forEach(function (select, idx) {
      if (!select) return;
      select.value = state.m[idx] || '';
      if (select.value !== (state.m[idx] || '')) state.m[idx] = select.value;
    });
  }

  /* ── 렌더 ───────────────────────────────────────── */

  function setField(card, key, value) {
    var node = card.querySelector('[data-k="' + key + '"]');
    if (node) node.textContent = value;
  }

  function markPreset(name) {
    el.presets.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-preset') === name ? 'true' : 'false');
    });
  }

  function updateFills() {
    [[el.rRange, state.r], [el.iRange, state.i], [el.oRange, state.o], [el.cRange, state.c]].forEach(function (pair) {
      var rangeEl = pair[0];
      if (!rangeEl) return;
      var min = parseFloat(rangeEl.min) || 0;
      var max = parseFloat(rangeEl.max) || 100;
      var v = parseFloat(rangeEl.value) || 0;
      var pct = max > min ? ((v - min) / (max - min)) * 100 : 0;
      rangeEl.style.setProperty('--fill', Math.max(0, Math.min(100, pct)).toFixed(1) + '%');
    });
  }

  function render() {
    updateFills();
    var results = state.m.map(function (key) {
      return key ? costOf(key, state) : null;
    });

    var active = results.filter(function (r) { return r; });
    var best = null;
    active.forEach(function (r) {
      if (!best || r.total < best.total) best = r;
    });

    results.forEach(function (res, idx) {
      var card = el.cards[idx];
      if (!card) return;
      if (!res) {
        card.hidden = true;
        card.classList.remove('is-best');
        return;
      }
      card.hidden = false;
      var tied = !!(best && active.length > 1 && Math.abs(res.total - best.total) < 0.005);
      card.classList.toggle('is-best', tied);
      var badge = card.querySelector('.t-best');
      if (badge) badge.hidden = !tied;

      var vendor = card.querySelector('.t-vendor');
      if (vendor) vendor.textContent = res.model.vendor;
      var title = card.querySelector('h3');
      if (title) title.textContent = res.model.name;

      setField(card, 'monthly', usd(res.total));
      setField(card, 'krw', T('about', '약') + ' ' + krw(res.total * state.fx));
      setField(card, 'daily', usd(res.total / DAYS) + ' · ' + krw((res.total / DAYS) * state.fx));
      setField(card, 'req', usd(res.perRequest) + ' · ' + krw(res.perRequest * state.fx));
      setField(card, 'input', usd(res.inputCost));
      setField(card, 'output', usd(res.outputCost));
      setField(card, 'tokens', (LANG === 'ko' ? '' : '') + tokens(res.inputTokens + res.outputTokens));

      var save = card.querySelector('.t-save');
      if (save) {
        if (state.c > 0) {
          save.hidden = false;
          save.textContent = T('savedPre', '캐싱 ') + state.c + T('savedMid', '% 반영으로 월 입력 비용 ') +
            usd(res.saving) + T('savedPost', ' 절감');
        } else {
          save.hidden = true;
        }
      }
    });

    if (el.summary) {
      var totalIn = state.r * state.i;
      var totalOut = state.r * state.o;
      var line = T('sumRequests', '월 요청') + ' <strong>' + num(state.r) + '</strong>' +
        ' · ' + T('sumTokens', '월 처리 토큰') + ' <strong>' + tokens(totalIn + totalOut) + '</strong>' +
        ' · ' + T('sumCache', '캐싱') + ' <strong>' + state.c + '%</strong>' +
        ' · ' + T('sumFx', '환율') + ' <strong>' + num(state.fx) + '</strong>' +
        (state.batch ? ' · <strong>' + T('sumBatch', '배치 50% 할인 적용') + '</strong>' : '');
      el.summary.innerHTML = line;
    }

    writeUrl();
  }

  /* ── URL 공유 ───────────────────────────────────── */

  var urlTimer = null;

  function writeUrl() {
    if (!window.history || !history.replaceState) return;
    clearTimeout(urlTimer);
    urlTimer = setTimeout(function () {
      try {
        var q = new URLSearchParams();
        q.set('r', state.r);
        q.set('i', state.i);
        q.set('o', state.o);
        q.set('c', state.c);
        q.set('fx', state.fx);
        if (state.batch) q.set('b', '1');
        q.set('m', state.m.filter(Boolean).join(','));
        history.replaceState(null, '', location.pathname + '?' + q.toString());
      } catch (e) { /* 파일로 열었을 때 등은 무시 */ }
    }, 250);
  }

  function readUrl() {
    if (!window.URLSearchParams) return;
    var q = new URLSearchParams(location.search);
    if (!q.toString()) return;
    if (q.has('r')) state.r = clampInt(q.get('r'), 1, 5000000, state.r);
    if (q.has('i')) state.i = clampInt(q.get('i'), 1, 2000000, state.i);
    if (q.has('o')) state.o = clampInt(q.get('o'), 0, 200000, state.o);
    if (q.has('c')) state.c = clampInt(q.get('c'), 0, 100, state.c);
    if (q.has('fx')) state.fx = clampInt(q.get('fx'), 500, 5000, state.fx);
    state.batch = q.get('b') === '1';
    if (q.has('m')) {
      var keys = q.get('m').split(',').slice(0, 3);
      state.m = [keys[0] || '', keys[1] || '', keys[2] || ''];
    }
  }

  /* ── 이벤트 ─────────────────────────────────────── */

  bindPair(el.r, el.rRange, 'r', 1, 5000000);
  bindPair(el.i, el.iRange, 'i', 1, 2000000);
  bindPair(el.o, el.oRange, 'o', 0, 200000);
  bindPair(el.c, el.cRange, 'c', 0, 100);

  if (el.fx) {
    el.fx.addEventListener('input', function () {
      state.fx = clampInt(el.fx.value, 500, 5000, state.fx);
      render();
    });
    el.fx.addEventListener('blur', function () { el.fx.value = state.fx; });
  }

  if (el.batch) {
    el.batch.addEventListener('change', function () {
      state.batch = el.batch.checked;
      render();
    });
  }

  el.selects.forEach(function (select, idx) {
    if (!select) return;
    select.addEventListener('change', function () {
      state.m[idx] = select.value;
      render();
    });
  });

  el.presets.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var preset = PRESETS[btn.getAttribute('data-preset')];
      if (!preset) return;
      state.r = preset.r;
      state.i = preset.i;
      state.o = preset.o;
      state.c = preset.c;
      syncInputs();
      markPreset(btn.getAttribute('data-preset'));
      render();
    });
  });

  if (el.copy) {
    el.copy.addEventListener('click', function () {
      var done = function () {
        if (el.msg) el.msg.textContent = T('copied', '이 조건의 결과 링크를 복사했습니다.');
      };
      var fail = function () {
        if (el.msg) el.msg.textContent = T('copyFail', '주소창의 링크를 직접 복사해 주세요.');
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(location.href).then(done, fail);
      } else {
        fail();
      }
    });
  }

  if (el.reset) {
    el.reset.addEventListener('click', function () {
      state.r = DEFAULTS.r;
      state.i = DEFAULTS.i;
      state.o = DEFAULTS.o;
      state.c = DEFAULTS.c;
      state.fx = DEFAULTS.fx;
      state.batch = DEFAULTS.batch;
      state.m = DEFAULTS.m.slice();
      syncInputs();
      markPreset('docs');
      render();
      if (el.msg) el.msg.textContent = '';
    });
  }

  /* ── 시작 ───────────────────────────────────────── */

  fillSelects();
  readUrl();
  syncInputs();
  markPreset(matchesPreset() ? matchesPreset() : null);
  render();

  function matchesPreset() {
    var found = null;
    Object.keys(PRESETS).forEach(function (name) {
      var p = PRESETS[name];
      if (p.r === state.r && p.i === state.i && p.o === state.o && p.c === state.c) found = name;
    });
    return found;
  }
})();
