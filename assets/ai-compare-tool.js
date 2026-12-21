/* AI API 비용 비교 계산기 — 공용 엔진
   window.AI_COMPARE = {
     models: ['gemini-helium','gpt-6.3-astra','gpt-6.2-sol'],
     defaults: { req: 10000, inTok: 20000, outTok: 2000, cache: 0, fx: 1345, batch: false, hel40: false, offPeak: 60, opusShare: 20 },
     opts: { hel40: false, offPeak: false, mix: false, fx: false },
     presets: { base: { req, inTok, outTok, cache } ... },
     i18n: {...}
   }
   단가는 assets/ai-pricing-data.js (AIPricing) 를 사용합니다. */
(function () {
  'use strict';

  var CFG = window.AI_COMPARE || {};
  var P = window.AIPricing;
  var M = window.AI_MODELS || {};
  if (!P) return;

  var I18N = CFG.i18n || {};
  function T(k, fb) { return (I18N[k] !== undefined ? I18N[k] : fb); }
  var LANG = (document.documentElement.lang || 'ko').toLowerCase().indexOf('en') === 0 ? 'en' : 'ko';

  function num(v, d) {
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(v);
  }
  function usd(v) {
    if (!isFinite(v)) return '—';
    if (v <= 0) return '$0';
    if (v < 0.01) return '$' + v.toFixed(4);
    if (v < 1) return '$' + v.toFixed(3);
    if (v < 1000) return '$' + v.toFixed(2).replace(/\.00$/, '');
    return '$' + num(Math.round(v));
  }
  function usdFine(v) {
    if (!isFinite(v)) return '—';
    if (v < 0.01) return '$' + v.toFixed(5);
    if (v < 1) return '$' + v.toFixed(4);
    return '$' + v.toFixed(2);
  }
  function krw(v) {
    if (!isFinite(v)) return '—';
    if (v <= 0) return "₩0";
    return '₩' + num(Math.round(v));
  }
  function perM(v) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    if (v < 1) return '$' + v.toFixed(3).replace(/0$/, '');
    return '$' + v.toFixed(2);
  }
  function getVal(id, def) {
    var el = document.getElementById(id);
    if (!el) return def;
    var v = Number(el.value);
    return isFinite(v) ? v : def;
  }
  function checked(id) { var el = document.getElementById(id); return !!(el && el.checked); }

  function workload() {
    var d = CFG.defaults || {};
    return {
      req: Math.max(0, getVal('in-req', d.req || 10000)),
      inTok: Math.max(0, getVal('in-in', d.inTok || 8000)),
      outTok: Math.max(0, getVal('in-out', d.outTok || 500)),
      cache: Math.min(100, Math.max(0, getVal('in-cache', d.cache || 0))),
      batch: checked('chk-batch'),
      helOut: CFG.opts && CFG.opts.hel40 ? checked('chk-hel40') : false,
      offPeakShare: CFG.opts && CFG.opts.offPeak ? Math.min(100, Math.max(0, getVal('in-offpeak', d.offPeak === undefined ? 60 : d.offPeak))) : undefined
    };
  }

  function render() {
    var w = workload();
    var list = (CFG.models || []).filter(function (k) { return M[k] && M[k].input !== null; });
    var rows = list.map(function (key) {
      return { key: key, m: M[key], c: P.cost(key, w) };
    }).filter(function (r) { return r.c; });

    var sorted = rows.slice().sort(function (a, b) { return a.c.monthly - b.c.monthly; });
    var cheapest = sorted.length ? sorted[0].c.monthly : 0;
    var priciest = sorted.length ? sorted[sorted.length - 1].c.monthly : 0;

    var fx = 1345;
    if (CFG.opts && CFG.opts.fx) fx = Math.max(1, getVal('in-fx', 1345));

    /* ── 결과 카드 (앞의 3개 모델) ── */
    var cards = document.getElementById('result-cards');
    if (cards) {
      var html = '';
      var cardKeys = (CFG.cards || list.slice(0, 3));
      cardKeys.forEach(function (key) {
        var m = M[key];
        var c = P.cost(key, w);
        if (!m || !c) return;
        var isBest = c.monthly === cheapest;
        html += '<article class="t-result' + (isBest ? ' is-best' : '') + '" data-slot="' + key + '">'
          + (isBest ? '<span class="t-best">' + T('best', '최저 비용') + '</span>' : '')
          + '<span class="t-vendor">' + m.vendor + '</span>'
          + '<h3>' + m.name + '</h3>'
          + '<p class="t-cost"><span>' + usd(c.monthly) + '</span><small>' + T('perMonth', '/월') + '</small></p>'
          + (CFG.opts && CFG.opts.fx ? '<p class="t-krw">' + krw(c.monthly * fx) + ' / ' + T('month', '월') + '</p>' : '')
          + '<dl class="t-breakdown">'
          + '<div><dt>' + T('perReq', '요청당') + '</dt><dd>' + usdFine(c.perReq) + '</dd></div>'
          + '<div><dt>' + T('per1k', '1,000건당') + '</dt><dd>' + usd(c.per1k) + '</dd></div>'
          + '<div><dt>' + T('perYear', '연간') + '</dt><dd>' + usd(c.yearly) + '</dd></div>'
          + '<div><dt>' + T('vsCheapest', '최저가 대비') + '</dt><dd>' + (cheapest > 0 ? (c.monthly / cheapest).toFixed(2) + '×' : '—') + '</dd></div>'
          + '</dl></article>';
      });
      cards.innerHTML = html;
    }

    /* ── 전체 비교 표 ── */
    var tb = document.getElementById('result-rows');
    if (tb) {
      var th = '';
      sorted.forEach(function (r, i) {
        var mult = cheapest > 0 ? r.c.monthly / cheapest : 1;
        th += '<tr' + (i === 0 ? ' class="best-row"' : '') + '>'
          + '<td class="sym">' + r.m.name + (i === 0 ? '<span class="hub-badge-best">' + T('cheapest', '최저가') + '</span>' : '') + '<small>' + r.m.vendor + '</small></td>'
          + '<td class="num">' + perM(r.c.rates.input) + '</td>'
          + '<td class="num">' + perM(r.c.rates.cached) + '</td>'
          + '<td class="num">' + perM(r.c.rates.output) + '</td>'
          + '<td class="num"><strong>' + usd(r.c.monthly) + '</strong></td>'
          + (CFG.opts && CFG.opts.fx ? '<td class="num">' + krw(r.c.monthly * fx) + '</td>' : '')
          + '<td class="num">' + usd(r.c.yearly) + '</td>'
          + '<td class="num">' + (mult === 1 ? '1.00×' : mult.toFixed(2) + '×') + '</td>'
          + '</tr>';
      });
      tb.innerHTML = th;
    }

    /* ── 요약 ── */
    var sum = document.getElementById('calc-summary');
    if (sum && sorted.length) {
      var low = sorted[0], high = sorted[sorted.length - 1];
      var save = high.c.monthly > 0 ? (1 - low.c.monthly / high.c.monthly) * 100 : 0;
      var html2 = T('summaryLine', '월 <strong>{req}</strong>건 · 입력 <strong>{inp}</strong> 토큰 · 출력 <strong>{out}</strong> 토큰 · 캐시 <strong>{cache}%</strong> 기준: 가장 저렴한 <strong>{cheap}</strong> {cheapCost}/월, 가장 비싼 <strong>{dear}</strong> {dearCost}/월 대비 <strong>{save}%</strong> 절감.')
        .replace('{req}', num(w.req))
        .replace('{inp}', num(w.inTok))
        .replace('{out}', num(w.outTok))
        .replace('{cache}', num(w.cache))
        .replace('{cheap}', low.m.name)
        .replace('{cheapCost}', usd(low.c.monthly))
        .replace('{dear}', high.m.name)
        .replace('{dearCost}', usd(high.c.monthly))
        .replace('{save}', save.toFixed(0));
      sum.innerHTML = html2;
    }

    /* ── Claude 혼합 라우팅 ── */
    var mixOut = document.getElementById('mix-out');
    if (mixOut && CFG.opts && CFG.opts.mix) {
      var share = Math.min(100, Math.max(0, getVal('in-opus-share', 20))) / 100;
      var opus = P.cost('claude-opus-5.5', w);
      var sonnet = P.cost('claude-sonnet-5.5', w);
      var fable = M['claude-fable-5.2'] ? P.cost('claude-fable-5.2', w) : null;
      if (opus && sonnet) {
        var mix = share * opus.monthly + (1 - share) * sonnet.monthly;
        var saveVsOpus = opus.monthly > 0 ? (1 - mix / opus.monthly) * 100 : 0;
        var saveVsFable = fable && fable.monthly > 0 ? (1 - mix / fable.monthly) * 100 : 0;
        mixOut.innerHTML = ''
          + '<div class="hub-kpis">'
          + '<div class="hub-kpi"><span class="k-label">' + T('mixCost', '혼합 라우팅 월 비용') + ' (' + Math.round(share * 100) + '% Opus)</span><span class="k-value">' + usd(mix) + '</span><span class="k-sub">' + (CFG.opts && CFG.opts.fx ? krw(mix * fx) : '') + '</span></div>'
          + '<div class="hub-kpi"><span class="k-label">' + T('mixVsOpus', '전부 Opus 대비') + '</span><span class="k-value">−' + saveVsOpus.toFixed(1) + '%</span><span class="k-sub">' + usd(opus.monthly) + ' → ' + usd(mix) + '</span></div>'
          + (fable ? '<div class="hub-kpi"><span class="k-label">' + T('mixVsFable', '전부 Fable 대비') + '</span><span class="k-value">−' + saveVsFable.toFixed(1) + '%</span><span class="k-sub">' + usd(fable.monthly) + ' → ' + usd(mix) + '</span></div>' : '')
          + '</div>';
      }
    }

    /* ── 272K 초과 알림 ── */
    var longNote = document.getElementById('long-note');
    if (longNote) {
      if (w.inTok > 272000) {
        longNote.hidden = false;
        longNote.textContent = T('longActive', '입력이 272,000 토큰을 넘어 OpenAI 모델에는 요청 전체에 2배 단가가 적용됐고, Claude Haiku 5.5는 100K 초과 단가가 적용됐습니다.');
      } else {
        longNote.hidden = true;
      }
    }
  }

  function setField(id, v) { var el = document.getElementById(id); if (el) el.value = v; }

  function init() {
    var d = CFG.defaults || {};
    setField('in-req', d.req);
    setField('in-in', d.inTok);
    setField('in-out', d.outTok);
    setField('in-cache', d.cache);
    if (CFG.opts && CFG.opts.fx) setField('in-fx', d.fx || 1345);
    if (CFG.opts && CFG.opts.offPeak) setField('in-offpeak', d.offPeak === undefined ? 60 : d.offPeak);
    if (CFG.opts && CFG.opts.mix) setField('in-opus-share', d.opusShare === undefined ? 20 : d.opusShare);
    if (document.getElementById('chk-batch')) document.getElementById('chk-batch').checked = !!d.batch;
    if (document.getElementById('chk-hel40')) document.getElementById('chk-hel40').checked = !!d.hel40;

    ['in-req', 'in-in', 'in-out', 'in-cache', 'in-fx', 'in-offpeak', 'in-opus-share'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });
    ['chk-batch', 'chk-hel40'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('change', render);
    });

    var presets = document.querySelectorAll('[data-preset]');
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        var p = (CFG.presets || {})[b.getAttribute('data-preset')];
        if (!p) return;
        setField('in-req', p.req); setField('in-in', p.inTok); setField('in-out', p.outTok); setField('in-cache', p.cache);
        for (var j = 0; j < presets.length; j++) presets[j].setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true');
        render();
      });
    }

    var copyBtn = document.getElementById('copy-link');
    if (copyBtn) copyBtn.addEventListener('click', function () {
      var msgs = document.getElementById('calc-msg');
      try {
        var url = location.origin + location.pathname + '?req=' + encodeURIComponent(document.getElementById('in-req').value)
          + '&in=' + encodeURIComponent(document.getElementById('in-in').value)
          + '&out=' + encodeURIComponent(document.getElementById('in-out').value)
          + '&cache=' + encodeURIComponent(document.getElementById('in-cache').value);
        if (navigator.clipboard) navigator.clipboard.writeText(url);
        if (msgs) msgs.textContent = T('copied', '이 조건의 링크를 복사했습니다.');
      } catch (e) { if (msgs) msgs.textContent = T('copyFail', '주소창의 링크를 직접 복사해 주세요.'); }
    });
    var resetBtn = document.getElementById('reset-calc');
    if (resetBtn) resetBtn.addEventListener('click', function () {
      setField('in-req', d.req); setField('in-in', d.inTok); setField('in-out', d.outTok); setField('in-cache', d.cache);
      if (CFG.opts && CFG.opts.fx) setField('in-fx', d.fx || 1345);
      if (CFG.opts && CFG.opts.offPeak) setField('in-offpeak', d.offPeak === undefined ? 60 : d.offPeak);
      if (CFG.opts && CFG.opts.mix) setField('in-opus-share', d.opusShare === undefined ? 20 : d.opusShare);
      if (document.getElementById('chk-batch')) document.getElementById('chk-batch').checked = !!d.batch;
      if (document.getElementById('chk-hel40')) document.getElementById('chk-hel40').checked = !!d.hel40;
      render();
    });

    /* URL 쿼리로 조건 공유 */
    try {
      var q = new URLSearchParams(location.search);
      if (q.has('req')) setField('in-req', q.get('req'));
      if (q.has('in')) setField('in-in', q.get('in'));
      if (q.has('out')) setField('in-out', q.get('out'));
      if (q.has('cache')) setField('in-cache', q.get('cache'));
    } catch (e) { /* ignore */ }

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
