/* 실시간 김치 프리미엄 & 환율 갭 허브
   · 업비트 공개 시세 API (KRW-BTC/ETH/XRP/SOL/USDT)
   · 글로벌 USD 시세: Coinbase spot API (CORS 허용)
   · 원/달러 환율: open.er-api.com (CORS 허용)
   셋 중 하나라도 실패하면 2026-12-24 07:33 KST 브리핑 기준 스냅샷으로 채우고,
   사용자가 표의 글로벌 가격·환율을 직접 고쳐 계산할 수 있습니다. */
(function () {
  'use strict';

  var I18N = window.KIMCHI_I18N || {};
  function T(k, fb) { return (I18N[k] !== undefined ? I18N[k] : fb); }
  var LANG = (document.documentElement.lang || 'ko').toLowerCase().indexOf('en') === 0 ? 'en' : 'ko';

  var COINS = [
    { sym: 'BTC', name: 'Bitcoin', upbit: 'KRW-BTC', cb: 'BTC-USD' },
    { sym: 'ETH', name: 'Ethereum', upbit: 'KRW-ETH', cb: 'ETH-USD' },
    { sym: 'XRP', name: 'XRP', upbit: 'KRW-XRP', cb: 'XRP-USD' },
    { sym: 'SOL', name: 'Solana', upbit: 'KRW-SOL', cb: 'SOL-USD' },
    { sym: 'USDT', name: 'Tether', upbit: 'KRW-USDT', cb: 'USDT-USD' }
  ];

  /* 2026-12-24 07:33 KST 브리핑 기준 스냅샷 (환율 1,339원 적용) */
  var SNAPSHOT = {
    asOf: '2026-12-24 07:33 KST',
    fx: 1339,
    upbit: { BTC: 63721000, ETH: 2062000, XRP: 1047, SOL: 79900, USDT: 1351 },
    usd: { BTC: 47097, ETH: 1525, XRP: 0.774, SOL: 59.04, USDT: 0.999 },
    chg: { BTC: -1.66, ETH: -1.20, XRP: -0.38, SOL: -1.96, USDT: 0.15 }
  };

  var state = {
    asOf: SNAPSHOT.asOf,
    mode: 'snapshot',
    fx: SNAPSHOT.fx,
    fxSource: 'snapshot',
    rows: {},
    usdtRate: null
  };

  function num(v, digits) {
    if (!isFinite(v)) return '—';
    return new Intl.NumberFormat('en-US', { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 }).format(v);
  }
  function krw(v) {
    if (!isFinite(v)) return '—';
    if (v >= 1000) return (LANG === 'ko' ? num(Math.round(v)) + '원' : '₩' + num(Math.round(v)));
    if (v >= 1) return (LANG === 'ko' ? num(v, 1) + '원' : '₩' + num(v, 1));
    return (LANG === 'ko' ? num(v, 3) + '원' : '₩' + num(v, 3));
  }
  function usd(v) {
    if (!isFinite(v)) return '—';
    if (v >= 1000) return '$' + num(v, 2);
    if (v >= 1) return '$' + num(v, 3);
    return '$' + v.toFixed(4);
  }
  function pct(v) {
    if (!isFinite(v)) return '—';
    return (v > 0 ? '+' : '') + v.toFixed(2) + '%';
  }
  function fxText(v) {
    if (!isFinite(v)) return '—';
    return (LANG === 'ko' ? num(Math.round(v)) + '원' : '₩' + num(Math.round(v)));
  }
  function cls(v) { return v > 0 ? 'pos' : (v < 0 ? 'neg' : 'neutral'); }

  function fetchJson(url, ms) {
    var opts = { cache: 'no-store' };
    var timer;
    if (typeof AbortController !== 'undefined') {
      var ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, ms || 8000);
    }
    return fetch(url, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }, function (err) { if (timer) clearTimeout(timer); throw err; });
  }

  function fetchUpbit() {
    var markets = COINS.map(function (c) { return c.upbit; }).join(',');
    return fetchJson('https://api.upbit.com/v1/ticker?markets=' + markets, 8000).then(function (arr) {
      var out = {};
      arr.forEach(function (t) {
        var sym = t.market.replace('KRW-', '');
        out[sym] = { price: Number(t.trade_price), chg: Number(t.signed_change_rate) * 100, ts: t.trade_timestamp };
      });
      return out;
    });
  }

  function fetchCoinbase() {
    return Promise.all(COINS.map(function (c) {
      return fetchJson('https://api.coinbase.com/v2/prices/' + c.cb + '/spot', 8000)
        .then(function (j) { return { sym: c.sym, price: Number(j.data.amount) }; })
        .catch(function () { return null; });
    })).then(function (arr) {
      var out = {};
      var ok = 0;
      arr.forEach(function (r) { if (r && isFinite(r.price) && r.price > 0) { out[r.sym] = r.price; ok++; } });
      return { data: out, ok: ok };
    });
  }

  function fetchFx() {
    return fetchJson('https://open.er-api.com/v6/latest/USD', 8000).then(function (j) {
      var r = j && j.rates ? Number(j.rates.KRW) : NaN;
      if (!isFinite(r)) throw new Error('no KRW rate');
      return r;
    });
  }

  function buildRows(upbit, usdData, chg) {
    COINS.forEach(function (c) {
      if (!state.rows[c.sym]) state.rows[c.sym] = {};
      var r = state.rows[c.sym];
      if (upbit && upbit[c.sym]) { r.krw = upbit[c.sym].price; r.chg = upbit[c.sym].chg; }
      else if (r.krw === undefined) { r.krw = SNAPSHOT.upbit[c.sym]; r.chg = SNAPSHOT.chg[c.sym]; }
      if (usdData && usdData[c.sym]) r.usd = usdData[c.sym];
      else if (r.usd === undefined) r.usd = SNAPSHOT.usd[c.sym];
    });
  }

  function kimchi(r) {
    if (!(r.usd > 0) || !(state.fx > 0) || !(r.krw > 0)) return NaN;
    return (r.krw / (r.usd * state.fx) - 1) * 100;
  }

  function renderTable() {
    var tb = document.getElementById('kimchi-rows');
    if (!tb) return;
    var html = '';
    var rates = [];
    COINS.forEach(function (c) {
      var r = state.rows[c.sym] || {};
      var k = kimchi(r);
      if (isFinite(k)) rates.push(k);
      var implied = (r.usd > 0) ? r.krw / r.usd : NaN;
      var gap = r.krw - r.usd * state.fx;
      var chgCls = cls(r.chg);
      html += '<tr data-sym="' + c.sym + '">'
        + '<td class="sym">' + c.sym + '<small>' + c.name + '</small></td>'
        + '<td class="num">' + krw(r.krw) + '</td>'
        + '<td class="num"><input class="hub-input-cell" type="number" inputmode="decimal" step="any" min="0" data-usd-edit="' + c.sym + '" aria-label="' + c.sym + ' ' + T('globalPriceAria', 'global USD price') + '" value="' + (r.usd !== undefined ? r.usd : '') + '"></td>'
        + '<td class="num">' + fxText(implied) + '</td>'
        + '<td class="num ' + cls(k) + '"><strong>' + pct(k) + '</strong></td>'
        + '<td class="num ' + (gap > 0 ? 'pos' : (gap < 0 ? 'neg' : 'neutral')) + '">' + krw(gap) + '</td>'
        + '<td class="num ' + chgCls + '">' + pct(r.chg) + '</td>'
        + '</tr>';
    });
    tb.innerHTML = html;

    /* 합계 KPI */
    var usdt = state.rows.USDT || {};
    state.usdtRate = usdt.usd > 0 ? usdt.krw / usdt.usd : null;

    var avg = rates.length ? rates.reduce(function (a, b) { return a + b; }, 0) / rates.length : NaN;
    var btcK = state.rows.BTC ? kimchi(state.rows.BTC) : NaN;
    var set = function (id, text, klass) {
      var el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      if (klass) { el.className = 'k-value ' + klass; }
    };
    set('kpi-btc', pct(btcK), cls(btcK));
    set('kpi-avg', pct(avg), cls(avg));
    set('kpi-fx', fxText(state.fx), '');
    set('kpi-usdt', state.usdtRate ? fxText(state.usdtRate) + ' (' + pct((state.usdtRate / state.fx - 1) * 100) + ')' : '—', '');

    var pill = document.getElementById('hub-pill');
    if (pill) {
      var modeKey = state.mode;
      pill.setAttribute('data-state', modeKey);
      pill.textContent = modeKey === 'live' ? T('live', '실시간')
        : (modeKey === 'manual' ? T('manual', '수동 입력')
        : (modeKey === 'partial' ? T('partial', '부분 실시간') : T('snapshot', '기준 스냅샷')));
      if (modeKey === 'manual') pill.setAttribute('data-state', 'partial');
    }
    var upd = document.getElementById('hub-updated');
    if (upd) upd.textContent = T('updated', '갱신') + ': ' + state.asOf;
    var src = document.getElementById('hub-src');
    if (src) src.textContent = T('sourceLine', '출처: Upbit · Coinbase · exchangerate-api');

    /* 수동 계산 패널의 기준값 동기화 (사용자가 아직 손대지 않은 경우만) */
    var cfx = document.getElementById('calc-fx');
    if (cfx && !cfx.dataset.touched) cfx.value = Math.round(state.fx * 100) / 100;
    var cusd = document.getElementById('calc-usd');
    if (cusd && !cusd.dataset.touched && state.rows.BTC) cusd.value = state.rows.BTC.usd;
    var ckrw = document.getElementById('calc-krw');
    if (ckrw && !ckrw.dataset.touched && state.rows.BTC) ckrw.value = state.rows.BTC.krw;

    renderManual();
    renderConverter();
  }

  function renderManual() {
    var out = document.getElementById('manual-out');
    if (!out) return;
    var fx = Number(document.getElementById('calc-fx').value);
    var usdP = Number(document.getElementById('calc-usd').value);
    var krwP = Number(document.getElementById('calc-krw').value);
    if (!(fx > 0) || !(usdP > 0) || !(krwP > 0)) {
      out.innerHTML = '<span class="hub-note">' + T('manualInvalid', '환율·달러 가격·원화 가격을 모두 0보다 크게 입력하세요.') + '</span>';
      return;
    }
    var fair = usdP * fx;
    var k = (krwP / fair - 1) * 100;
    var implied = krwP / usdP;
    out.innerHTML = ''
      + '<div class="hub-kpis">'
      + '<div class="hub-kpi"><span class="k-label">' + T('manualKimchi', '김치 프리미엄') + '</span><span class="k-value ' + cls(k) + '">' + pct(k) + '</span><span class="k-sub">' + T('manualFormula', '국내가 ÷ (해외가 × 환율) − 1') + '</span></div>'
      + '<div class="hub-kpi"><span class="k-label">' + T('manualFair', '해외가 기준 환산액') + '</span><span class="k-value">' + krw(fair) + '</span><span class="k-sub">' + usd(usdP) + ' × ' + fxText(fx) + '</span></div>'
      + '<div class="hub-kpi"><span class="k-label">' + T('manualGap', '국내·해외 가격 차이') + '</span><span class="k-value ' + cls(krwP - fair) + '">' + krw(krwP - fair) + '</span><span class="k-sub">' + T('manualImplied', '내재 환율') + ' ' + fxText(implied) + '</span></div>'
      + '</div>';
  }

  function renderConverter() {
    var out = document.getElementById('conv-out');
    if (!out) return;
    var amt = Number(document.getElementById('conv-amount').value);
    var cur = document.getElementById('conv-cur').value;
    if (!(amt >= 0)) amt = 0;
    var fx = state.fx;
    var usdt = state.usdtRate || fx;
    var usdVal, krwVal, usdUsdt, krwUsdt;
    if (cur === 'USD') {
      usdVal = amt; krwVal = amt * fx;
      usdUsdt = amt; krwUsdt = amt * usdt;
    } else {
      krwVal = amt; usdVal = amt / fx;
      krwUsdt = amt; usdUsdt = amt / usdt;
    }
    var unit = cur === 'USD' ? T('unitUsd', '달러') : T('unitKrw', '원');
    var mainVal = cur === 'USD' ? krw(krwVal) : usd(usdVal);
    var subFormula = cur === 'USD' ? (usd(amt) + ' × ' + fxText(fx)) : (krw(amt) + ' ÷ ' + fxText(fx));
    var otherVal = cur === 'USD' ? krw(krwUsdt) : usd(usdUsdt);
    var subOther = cur === 'USD' ? (usd(amt) + ' × ' + fxText(usdt)) : (krw(amt) + ' ÷ ' + fxText(usdt));
    var diffVal = cur === 'USD' ? (krwUsdt - krwVal) : (usdUsdt - usdVal);
    var diffText = cur === 'USD' ? krw(Math.abs(diffVal)) : usd(Math.abs(diffVal));
    out.innerHTML = ''
      + '<div class="hub-kpis">'
      + '<div class="hub-kpi"><span class="k-label">' + T('convFxA', '시장 환율 적용') + ' (' + fxText(fx) + ')</span><span class="k-value">' + mainVal + '</span><span class="k-sub">' + subFormula + '</span></div>'
      + '<div class="hub-kpi"><span class="k-label">' + T('convUsdt', '업비트 USDT 환율 적용') + ' (' + fxText(usdt) + ')</span><span class="k-value">' + otherVal + '</span><span class="k-sub">' + subOther + '</span></div>'
      + '<div class="hub-kpi"><span class="k-label">' + T('convGap', 'USDT 환율과 시장 환율 차이') + '</span><span class="k-value ' + (diffVal > 0 ? 'pos' : (diffVal < 0 ? 'neg' : 'neutral')) + '">' + (diffVal >= 0 ? '+' : '−') + diffText + '</span><span class="k-sub">' + pct((usdt / fx - 1) * 100) + ' · ' + T('convGapSub', 'USDT 환율이 더 비쌀수록 원화로 바꿀 때 불리') + '</span></div>'
      + '</div>';
  }

  function load() {
    var pill = document.getElementById('hub-pill');
    if (pill) { pill.setAttribute('data-state', 'loading'); pill.textContent = T('loading', '불러오는 중'); }

    var pUpbit = fetchUpbit().catch(function () { return null; });
    var pCb = fetchCoinbase();
    var pFx = fetchFx().catch(function () { return null; });

    Promise.all([pUpbit, pCb, pFx]).then(function (res) {
      var upbit = res[0];
      var cb = res[1];
      var fx = res[2];

      var upbitOk = !!(upbit && Object.keys(upbit).length);
      var cbOk = !!(cb && cb.ok >= 3);
      var fxOk = !!fx;

      if (fxOk && state.fxSource !== 'manual') { state.fx = fx; state.fxSource = 'live'; }
      var fxInput = document.getElementById('in-fx');
      if (fxInput && !fxInput.dataset.touched) fxInput.value = Math.round(state.fx * 100) / 100;

      if (upbitOk) buildRows(upbit, null, null);
      if (cbOk) buildRows(null, cb.data, null);
      if (!upbitOk) buildRows(null, null, null);

      var now = new Date();
      state.asOf = now.toLocaleTimeString(LANG === 'ko' ? 'ko-KR' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }) + ' ' + T('kst', 'KST');
      state.mode = (upbitOk && cbOk && fxOk) ? 'live' : ((upbitOk || cbOk || fxOk) ? 'partial' : 'snapshot');
      if (state.mode === 'partial') state.asOf += ' · ' + T('partialNote', '일부 스냅샷');
      renderTable();
    });
  }

  function bind() {
    var fxInput = document.getElementById('in-fx');
    if (fxInput) {
      fxInput.addEventListener('input', function () {
        fxInput.dataset.touched = '1';
        state.fxSource = 'manual';
        var v = Number(fxInput.value);
        if (v > 0) state.fx = v;
        renderTable();
      });
    }

    var tb = document.getElementById('kimchi-rows');
    if (tb) {
      tb.addEventListener('input', function (ev) {
        var el = ev.target;
        if (!el || !el.getAttribute) return;
        var sym = el.getAttribute('data-usd-edit');
        if (!sym) return;
        var v = Number(el.value);
        if (v > 0) { state.rows[sym].usd = v; state.mode = 'manual'; }
        renderTable();
      });
    }

    ['calc-fx', 'calc-usd', 'calc-krw'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', function () { el.dataset.touched = '1'; renderManual(); });
    });
    ['conv-amount', 'conv-cur'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', renderConverter);
      if (el) el.addEventListener('change', renderConverter);
    });

    var btn = document.getElementById('refresh-btn');
    if (btn) btn.addEventListener('click', function () {
      state.fxSource = 'live';
      if (fxInput) { delete fxInput.dataset.touched; }
      load();
    });

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') load();
    });
  }

  function init() {
    /* 초기 상태: 스냅샷으로 즉시 렌더 → 네트워크 응답 오면 교체 */
    buildRows(null, null, null);
    state.asOf = SNAPSHOT.asOf;
    state.mode = 'snapshot';
    var fxInput = document.getElementById('in-fx');
    if (fxInput) fxInput.value = SNAPSHOT.fx;
    renderTable();
    bind();
    load();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
