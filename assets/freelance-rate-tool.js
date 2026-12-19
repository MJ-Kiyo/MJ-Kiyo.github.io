/* 프리랜서 시급·세금 역산 계산기 / Freelance Rate & Tax Calculator — 계산 로직
   목표 연 실수령액(Net Income)에서 거꾸로 필요한 매출·시간당 청구 단가를 구한다.

   [영문판 · 미국] Self-employment tax 15.3%:
     SE 과세표준 = 순이익(매출 − 경비) × 92.35%
     SE 세금 = 순이익 × 92.35% × 15.3% (= 순이익의 14.12955%)
     SE 세금의 절반은 소득세에서 공제. 연방+주 소득세 = (순이익 − SE 세금/2) × 실효세율.
     → 순이익 P = 목표 실수령 N / [1 − a − t × (1 − a/2)],  a = 0.9235 × SE율
     출처: IRS Schedule SE, Self-Employment Tax (2026-12-19 확인).
   [국문판 · 한국] 종합소득세 누진세율(소득세법 제55조, 2026-12-19 확인) + 지방소득세 10%:
     14백만 이하 6% / 50백만 15% / 88백만 24% / 1.5억 35% / 3억 38% / 5억 40% / 10억 42% / 초과 45%
     과세표준 = 매출 − 경비, 세액 = 과세표준×세율 − 누진공제. 지방소득세 = 국세 × 10%.
     3.3% 원천징수(소득세 3% + 지방소득세 0.3%)는 매출 전액에 대해 선납, 5월 정산에서 차감.
     간단 모드에서는 3.3% 원천징수만 반영: 매출 = (실수령 + 경비) ÷ (1 − 원천징수율).
   기본공제·세액공제·필요경비율은 반영하지 않는다(경비 입력칸에 실제 비용을 넣는다).

   값을 고칠 때는 이 파일 상단 상수(US_SE_BASE, KR_BRACKETS, DEFAULTS, PRESETS)만 수정하면
   두 언어 페이지에 함께 반영된다. */

(function () {
  'use strict';

  var LANG = (document.documentElement.lang || 'ko').slice(0, 2);
  var I18N = window.FREELANCE_I18N || {};

  function T(key, fallback) {
    return (I18N[key] !== undefined ? I18N[key] : fallback);
  }

  /* ── 세법 상수 ─────────────────────────────────────── */

  var US_SE_BASE = 0.9235;        // Schedule SE: 순이익의 92.35%가 자영업세 과세표준
  var US_SE_RATE = 15.3;          // 자영업세율 기본값 (%) — 사회보장 12.4% + 메디케어 2.9%
  var US_INCOME_RATE = 22;        // 연방+주 소득세 실효세율 기본값 (%)

  var KR_BRACKETS = [             // [과세표준 상한, 세율, 누진공제] — 소득세법 제55조
    [14000000, 0.06, 0],
    [50000000, 0.15, 1260000],
    [88000000, 0.24, 5760000],
    [150000000, 0.35, 15440000],
    [300000000, 0.38, 19940000],
    [500000000, 0.40, 25940000],
    [1000000000, 0.42, 35940000],
    [Infinity, 0.45, 65940000]
  ];
  var KR_LOCAL_RATE = 0.10;       // 지방소득세 = 국세의 10%
  var KR_WH_RATE = 3.3;           // 원천징수율 기본값 (%) — 소득세 3% + 지방소득세 0.3%
  var DAY_HOURS = 8;              // 일당 기준 하루 시간

  /* ── 기본값·프리셋 ─────────────────────────────────── */

  var DEFAULTS = LANG === 'ko'
    ? { n: 60000000, w: 48, h: 25, e: 6000000, se: US_SE_RATE, it: US_INCOME_RATE, m: 'comprehensive', wh: KR_WH_RATE }
    : { n: 120000, w: 48, h: 25, e: 12000, se: US_SE_RATE, it: US_INCOME_RATE, m: 'comprehensive', wh: KR_WH_RATE };

  var PRESETS = LANG === 'ko'
    ? {
        base: { n: 60000000, w: 48, h: 25, e: 6000000, se: US_SE_RATE, it: US_INCOME_RATE, m: 'comprehensive', wh: KR_WH_RATE },
        side: { n: 20000000, w: 44, h: 12, e: 2000000, se: US_SE_RATE, it: US_INCOME_RATE, m: 'comprehensive', wh: KR_WH_RATE },
        pro: { n: 100000000, w: 48, h: 32, e: 12000000, se: US_SE_RATE, it: US_INCOME_RATE, m: 'comprehensive', wh: KR_WH_RATE }
      }
    : {
        base: { n: 120000, w: 48, h: 25, e: 12000, se: US_SE_RATE, it: 22, m: 'comprehensive', wh: KR_WH_RATE },
        part: { n: 60000, w: 46, h: 15, e: 4000, se: US_SE_RATE, it: 15, m: 'comprehensive', wh: KR_WH_RATE },
        agency: { n: 200000, w: 48, h: 30, e: 25000, se: US_SE_RATE, it: 30, m: 'comprehensive', wh: KR_WH_RATE }
      };

  /* ── 숫자 서식 ─────────────────────────────────────── */

  function num(v, digits) {
    return new Intl.NumberFormat('en-US', {
      minimumFractionDigits: digits || 0,
      maximumFractionDigits: digits || 0
    }).format(v);
  }

  function money(v, digits) {
    if (!isFinite(v)) return LANG === 'ko' ? '0원' : '$0';
    if (LANG === 'ko') {
      return num(Math.round(v)) + '원';
    }
    var d = digits !== undefined ? digits : (Math.abs(v) < 1000 ? 2 : 0);
    return '$' + num(v, d);
  }

  function pct(v, digits) {
    if (!isFinite(v)) return '0%';
    return (v * 100).toFixed(digits === undefined ? 1 : digits) + '%';
  }

  /* ── 세금 계산 ─────────────────────────────────────── */

  function krNationalTax(taxable) {
    if (!(taxable > 0)) return 0;
    for (var i = 0; i < KR_BRACKETS.length; i++) {
      var b = KR_BRACKETS[i];
      if (taxable <= b[0]) return Math.max(0, taxable * b[1] - b[2]);
    }
    return 0;
  }

  function calcKR(s) {
    var w = clamp(s.wh, 0, 20) / 100;
    var E = Math.max(0, s.e);
    var N = Math.max(0, s.n);
    var R, nat = 0, local = 0, totalTax, withholding, balance, mode = s.m;

    if (mode === 'withholding') {
      R = (N + E) / (1 - w);
      withholding = R * w;
      totalTax = withholding;
      nat = totalTax / 1.1;
      local = totalTax - nat;
      balance = 0;
    } else {
      R = N + E;
      for (var i = 0; i < 80; i++) {
        nat = krNationalTax(R - E);
        local = nat * KR_LOCAL_RATE;
        totalTax = nat + local;
        R = N + E + totalTax;
      }
      nat = krNationalTax(R - E);
      local = nat * KR_LOCAL_RATE;
      totalTax = nat + local;
      withholding = R * w;
      balance = totalTax - withholding;
    }

    var net = R - E - totalTax;
    var hours = Math.max(1, s.w) * Math.max(0.1, s.h);
    return {
      revenue: R, expenses: E, natTax: nat, localTax: local,
      totalTax: totalTax, withholding: withholding, balance: balance,
      net: net, effective: R > 0 ? totalTax / R : 0,
      billable: hours, hourly: R / hours, daily: (R / hours) * DAY_HOURS,
      weekly: R / Math.max(1, s.w), monthly: R / 12, mode: mode
    };
  }

  function calcUS(s) {
    var a = US_SE_BASE * clamp(s.se, 0, 30) / 100;
    var t = clamp(s.it, 0, 60) / 100;
    var E = Math.max(0, s.e);
    var N = Math.max(0, s.n);
    var denom = 1 - a - t * (1 - a / 2);
    var P = denom > 0.05 ? N / denom : 0;
    var seTax = P * a;
    var incomeTax = t * (P - seTax / 2);
    var totalTax = seTax + incomeTax;
    var R = P + E;
    var hours = Math.max(1, s.w) * Math.max(0.1, s.h);
    return {
      revenue: R, expenses: E, seTax: seTax, incomeTax: incomeTax,
      totalTax: totalTax, net: P - totalTax, effective: R > 0 ? totalTax / R : 0,
      billable: hours, hourly: R / hours, daily: (R / hours) * DAY_HOURS,
      weekly: R / Math.max(1, s.w), monthly: R / 12, profit: P,
      valid: denom > 0.05
    };
  }

  function clamp(v, min, max) {
    v = parseFloat(v);
    if (!isFinite(v)) return min;
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  /* ── 상태·요소 ─────────────────────────────────────── */

  var root = document.getElementById('calculator');
  if (!root) return;

  var state = {
    n: DEFAULTS.n, w: DEFAULTS.w, h: DEFAULTS.h, e: DEFAULTS.e,
    se: DEFAULTS.se, it: DEFAULTS.it, m: DEFAULTS.m, wh: DEFAULTS.wh
  };

  var el = {
    n: document.getElementById('in-net'),
    w: document.getElementById('in-weeks'),
    h: document.getElementById('in-hours'),
    e: document.getElementById('in-expenses'),
    se: document.getElementById('in-se'),
    seRange: document.getElementById('rng-se'),
    it: document.getElementById('in-itax'),
    itRange: document.getElementById('rng-itax'),
    wh: document.getElementById('in-wh'),
    mode: document.getElementById('in-mode'),
    presets: Array.prototype.slice.call(root.querySelectorAll('[data-preset]')),
    msg: document.getElementById('calc-msg'),
    summary: document.getElementById('calc-summary'),
    copy: document.getElementById('copy-link'),
    reset: document.getElementById('reset-calc'),
    out: {
      hourly: root.querySelector('[data-out="hourly"]'),
      daily: root.querySelector('[data-out="daily"]'),
      monthly: root.querySelector('[data-out="monthly"]')
    },
    fields: Array.prototype.slice.call(document.querySelectorAll('[data-k]'))
  };

  function limitFor(key) {
    switch (key) {
      case 'n': return LANG === 'ko' ? [1000000, 5000000000] : [5000, 5000000];
      case 'e': return LANG === 'ko' ? [0, 2000000000] : [0, 2000000];
      case 'w': return [1, 52];
      case 'h': return [1, 60];
      case 'se': return [0, 30];
      case 'it': return [0, 60];
      case 'wh': return [0, 20];
      default: return [0, 1e12];
    }
  }

  function bind(key, node) {
    if (!node) return;
    var lim = limitFor(key);
    node.addEventListener('input', function () {
      var v = clamp(node.value, lim[0], lim[1]);
      state[key] = v;
      if (key === 'se' && el.seRange) el.seRange.value = v;
      if (key === 'it' && el.itRange) el.itRange.value = v;
      markPreset(null);
      render();
    });
    node.addEventListener('blur', function () { node.value = state[key]; });
  }

  function bindRange(key, node, numberNode) {
    if (!node) return;
    node.addEventListener('input', function () {
      var v = parseFloat(node.value) || 0;
      state[key] = v;
      if (numberNode) numberNode.value = v;
      markPreset(null);
      render();
    });
  }

  bind('n', el.n);
  bind('w', el.w);
  bind('h', el.h);
  bind('e', el.e);
  bind('se', el.se);
  bind('it', el.it);
  bind('wh', el.wh);
  bindRange('se', el.seRange, el.se);
  bindRange('it', el.itRange, el.it);

  if (el.mode) {
    el.mode.addEventListener('change', function () {
      state.m = el.mode.value;
      markPreset(null);
      render();
    });
  }

  function syncInputs() {
    if (el.n) el.n.value = state.n;
    if (el.w) el.w.value = state.w;
    if (el.h) el.h.value = state.h;
    if (el.e) el.e.value = state.e;
    if (el.se) el.se.value = state.se;
    if (el.it) el.it.value = state.it;
    if (el.wh) el.wh.value = state.wh;
    if (el.seRange) el.seRange.value = state.se;
    if (el.itRange) el.itRange.value = state.it;
    if (el.mode) el.mode.value = state.m;
  }

  function markPreset(name) {
    el.presets.forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.getAttribute('data-preset') === name ? 'true' : 'false');
    });
  }

  function matchesPreset() {
    var found = null;
    Object.keys(PRESETS).forEach(function (name) {
      var p = PRESETS[name];
      if (p.n === state.n && p.w === state.w && p.h === state.h && p.e === state.e &&
          p.se === state.se && p.it === state.it && p.m === state.m && p.wh === state.wh) found = name;
    });
    return found;
  }

  function setK(key, value) {
    for (var i = 0; i < el.fields.length; i++) {
      if (el.fields[i].getAttribute('data-k') === key) el.fields[i].textContent = value;
    }
  }

  function updateFills() {
    [[el.seRange, state.se], [el.itRange, state.it]].forEach(function (pair) {
      var rangeEl = pair[0];
      if (!rangeEl) return;
      var min = parseFloat(rangeEl.min) || 0;
      var max = parseFloat(rangeEl.max) || 100;
      var v = parseFloat(rangeEl.value) || 0;
      var p = max > min ? ((v - min) / (max - min)) * 100 : 0;
      rangeEl.style.setProperty('--fill', Math.max(0, Math.min(100, p)).toFixed(1) + '%');
    });
  }

  /* ── 렌더 ───────────────────────────────────────── */

  function render() {
    updateFills();
    var r = LANG === 'ko' ? calcKR(state) : calcUS(state);
    var ok = r.valid !== false && isFinite(r.hourly) && r.hourly > 0;

    if (el.out.hourly) el.out.hourly.textContent = ok ? money(r.hourly, LANG === 'ko' ? 0 : 2) : '—';
    if (el.out.daily) el.out.daily.textContent = ok ? money(r.daily, LANG === 'ko' ? 0 : 0) : '—';
    if (el.out.monthly) el.out.monthly.textContent = ok ? money(r.monthly, LANG === 'ko' ? 0 : 0) : '—';

    setK('annualRevenue', money(r.revenue));
    setK('billable', num(Math.round(r.billable)) + (LANG === 'ko' ? '시간' : ' h'));
    setK('weekly', money(r.weekly));
    setK('weeks', num(state.w) + (LANG === 'ko' ? '주' : ' wks'));
    setK('hoursWeek', num(state.h) + (LANG === 'ko' ? '시간' : ' h'));
    setK('expenses', money(r.expenses));
    setK('totalTax', money(r.totalTax));
    setK('net', money(r.net));
    setK('effRate', pct(r.effective));

    if (LANG === 'ko') {
      setK('natTax', money(r.natTax));
      setK('localTax', money(r.localTax));
      setK('withholding', money(r.withholding));
      if (r.mode === 'withholding') {
        setK('balance', T('settleFlat', '3.3% 원천징수만 반영 · 5월 정산 미반영'));
      } else if (r.balance > 0) {
        setK('balance', T('settleDue', '추가납부') + ' ' + money(r.balance));
      } else if (r.balance < 0) {
        setK('balance', T('settleRefund', '환급 예상') + ' ' + money(-r.balance));
      } else {
        setK('balance', T('settleNone', '차액 없음'));
      }
    } else {
      setK('seTax', money(r.seTax));
      setK('incomeTax', money(r.incomeTax));
      setK('profit', money(r.profit));
    }

    if (el.summary) {
      var txt;
      if (LANG === 'ko') {
        txt = T('sumNet', '목표 실수령') + ' <strong>' + money(state.n) + '</strong>' +
          ' · <strong>' + num(state.w) + '주</strong> × 주당 <strong>' + num(state.h) + '시간</strong>' +
          ' · 경비 <strong>' + money(state.e) + '</strong>' +
          (state.m === 'withholding' ? ' · <strong>3.3% 원천징수만</strong>' : ' · <strong>종합소득세 누진 반영</strong>');
      } else {
        txt = T('sumNet', 'Target net') + ' <strong>' + money(state.n) + '</strong>' +
          ' · <strong>' + num(state.w) + ' wks</strong> × <strong>' + num(state.h) + ' h/wk</strong>' +
          ' · expenses <strong>' + money(state.e) + '</strong>' +
          ' · SE <strong>' + state.se + '%</strong> · income tax <strong>' + state.it + '%</strong>';
      }
      el.summary.innerHTML = txt;
    }

    if (el.msg) {
      el.msg.textContent = ok ? '' : T('invalid', '세율 조합이 너무 높아 계산할 수 없습니다. 세율을 낮춰 보세요.');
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
        q.set('n', state.n);
        q.set('w', state.w);
        q.set('h', state.h);
        q.set('e', state.e);
        if (LANG === 'ko') {
          q.set('m', state.m);
          q.set('wh', state.wh);
        } else {
          q.set('se', state.se);
          q.set('it', state.it);
        }
        history.replaceState(null, '', location.pathname + '?' + q.toString());
      } catch (e) { /* 파일로 열었을 때 등은 무시 */ }
    }, 250);
  }

  function readUrl() {
    if (!window.URLSearchParams) return;
    var q = new URLSearchParams(location.search);
    if (!q.toString()) return;
    var lim;
    if (q.has('n')) { lim = limitFor('n'); state.n = clamp(q.get('n'), lim[0], lim[1]); }
    if (q.has('w')) state.w = clamp(q.get('w'), 1, 52);
    if (q.has('h')) state.h = clamp(q.get('h'), 1, 60);
    if (q.has('e')) { lim = limitFor('e'); state.e = clamp(q.get('e'), lim[0], lim[1]); }
    if (LANG === 'ko') {
      if (q.has('m') && (q.get('m') === 'comprehensive' || q.get('m') === 'withholding')) state.m = q.get('m');
      if (q.has('wh')) state.wh = clamp(q.get('wh'), 0, 20);
    } else {
      if (q.has('se')) state.se = clamp(q.get('se'), 0, 30);
      if (q.has('it')) state.it = clamp(q.get('it'), 0, 60);
    }
  }

  /* ── 이벤트 ─────────────────────────────────────── */

  el.presets.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var preset = PRESETS[btn.getAttribute('data-preset')];
      if (!preset) return;
      Object.keys(preset).forEach(function (k) { state[k] = preset[k]; });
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
      Object.keys(DEFAULTS).forEach(function (k) { state[k] = DEFAULTS[k]; });
      syncInputs();
      markPreset('base');
      render();
      if (el.msg) el.msg.textContent = '';
    });
  }

  /* ── 시작 ───────────────────────────────────────── */

  readUrl();
  syncInputs();
  markPreset(matchesPreset() || null);
  render();
})();
