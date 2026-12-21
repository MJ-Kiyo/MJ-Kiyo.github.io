/* 최신 AI 모델 API 단가·스펙 비교 허브 — 월간 토큰 비용 시뮬레이터
   window.AI_MODELS / window.AIPricing (assets/ai-pricing-data.js) 를 사용합니다. */
(function () {
  'use strict';

  var I18N = window.AI_HUB_I18N || {};
  function T(k, fb) { return (I18N[k] !== undefined ? I18N[k] : fb); }
  var LANG = (document.documentElement.lang || 'ko').toLowerCase().indexOf('en') === 0 ? 'en' : 'ko';
  var M = window.AI_MODELS || {};
  var P = window.AIPricing;

  var ORDER = [
    'gemini-helium', 'gemini-4-neon', 'gemini-4-carbon',
    'claude-fable-5.2', 'claude-opus-5.5', 'claude-sonnet-5.5', 'claude-haiku-5.5',
    'gpt-6.3-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-6-luna',
    'deepseek-v4.1-flash', 'intellect-4', 'mistral-5-flash'
  ];

  function usd(v, digits) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (v === 0) return '$0';
    if (v < 0.01) return '$' + v.toFixed(4);
    if (v < 1) return '$' + v.toFixed(3);
    if (v < 1000) return '$' + v.toFixed(digits === undefined ? 2 : digits);
    return '$' + new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(v);
  }
  function perM(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (v < 1) return '$' + v.toFixed(3).replace(/0$/, '');
    return '$' + v.toFixed(2);
  }
  function num(v) { return new Intl.NumberFormat('en-US').format(Math.round(v)); }

  function readWorkload() {
    var g = function (id, def) {
      var el = document.getElementById(id);
      if (!el) return def;
      var v = Number(el.value);
      return isFinite(v) ? v : def;
    };
    return {
      req: Math.max(0, g('in-req', 10000)),
      inTok: Math.max(0, g('in-in', 8000)),
      outTok: Math.max(0, g('in-out', 500)),
      cache: Math.min(100, Math.max(0, g('in-cache', 60))),
      batch: !!(document.getElementById('chk-batch') && document.getElementById('chk-batch').checked)
    };
  }

  function render() {
    var w = readWorkload();
    var rows = [];
    ORDER.forEach(function (key) {
      var m = M[key];
      if (!m || m.input === null) return;
      var c = P.cost(key, w);
      if (!c) return;
      rows.push({ key: key, m: m, c: c });
    });
    rows.sort(function (a, b) { return a.c.monthly - b.c.monthly; });

    var tb = document.getElementById('sim-rows');
    if (tb) {
      var cheapest = rows.length ? rows[0].c.monthly : 0;
      var html = '';
      rows.forEach(function (r, i) {
        var mult = cheapest > 0 ? r.c.monthly / cheapest : 1;
        html += '<tr' + (i === 0 ? ' class="best-row"' : '') + '>'
          + '<td class="num">' + (i + 1) + '</td>'
          + '<td class="sym">' + r.m.name + (i === 0 ? '<span class="hub-badge-best">' + T('cheapest', '최저가') + '</span>' : '') + '<small>' + r.m.vendor + (r.m.aa ? ' · AA ' + r.m.aa : '') + '</small></td>'
          + '<td class="num">' + perM(r.c.rates.input) + '</td>'
          + '<td class="num">' + perM(r.c.rates.cached) + '</td>'
          + '<td class="num">' + perM(r.c.rates.output) + '</td>'
          + '<td class="num"><strong>' + usd(r.c.monthly) + '</strong></td>'
          + '<td class="num">' + usd(r.c.per1k) + '</td>'
          + '<td class="num">' + (mult === 1 ? '1.00×' : mult.toFixed(2) + '×') + '</td>'
          + '</tr>';
      });
      tb.innerHTML = html;
    }

    var sum = document.getElementById('sim-summary');
    if (sum && rows.length) {
      var cheap = rows[0];
      var dear = rows[rows.length - 1];
      var totalIn = w.req * w.inTok;
      var totalOut = w.req * w.outTok;
      sum.innerHTML = T('simSummary', '월 요청 <strong>{req}</strong>건 · 입력 <strong>{inp}</strong>M 토큰 · 출력 <strong>{out}</strong>M 토큰 기준 — 가장 저렴한 모델은 <strong>{cheap}</strong> ({cheapCost}/월), 가장 비싼 모델은 <strong>{dear}</strong> ({dearCost}/월)로 <strong>{ratio}배</strong> 차이입니다.')
        .replace('{req}', num(w.req))
        .replace('{inp}', (totalIn / 1e6).toFixed(1))
        .replace('{out}', (totalOut / 1e6).toFixed(1))
        .replace('{cheap}', cheap.m.name)
        .replace('{cheapCost}', usd(cheap.c.monthly))
        .replace('{dear}', dear.m.name)
        .replace('{dearCost}', usd(dear.c.monthly))
        .replace('{ratio}', cheap.c.monthly > 0 ? (dear.c.monthly / cheap.c.monthly).toFixed(1) : '—');
    }

    /* 단가표의 '이 워크로드 월 비용' 열도 함께 갱신 */
    ORDER.forEach(function (key) {
      var cell = document.querySelector('[data-model-cost="' + key + '"]');
      if (!cell) return;
      var c = P.cost(key, w);
      cell.textContent = c ? usd(c.monthly) : '오픈웨이트';
    });
  }

  function init() {
    ['in-req', 'in-in', 'in-out', 'in-cache'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', render);
    });
    var chk = document.getElementById('chk-batch');
    if (chk) chk.addEventListener('change', render);

    var presetBtns = document.querySelectorAll('[data-hub-preset]');
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        var map = (b.getAttribute('data-hub-preset') || '').split(',');
        if (map.length === 4) {
          document.getElementById('in-req').value = map[0];
          document.getElementById('in-in').value = map[1];
          document.getElementById('in-out').value = map[2];
          document.getElementById('in-cache').value = map[3];
          for (var j = 0; j < presetBtns.length; j++) presetBtns[j].setAttribute('aria-pressed', 'false');
          b.setAttribute('aria-pressed', 'true');
          render();
        }
      });
    }
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
