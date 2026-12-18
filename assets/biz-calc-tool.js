/* 소상공인 세금·서류 묶음 — 부가세·3.3%·세금계산서 역산·거래명세서 로직
   서버 없이 브라우저에서만 동작합니다. 모든 입력은 localStorage에만 저장됩니다.
   계산 근거: 부가가치세법 제34조·제61조·제63조·제69조, 같은 법 시행령 제109조·제111조,
             소득세법 제128조·제129조·제70조, 지방세법 제103조의13 (2026-12-17 확인). */

(function () {
  'use strict';

  /* ── 작은 도구들 ──────────────────────────────────── */

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function num(v) {
    var n = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, ''));
    return isFinite(n) ? n : 0;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function won(n) {
    return new Intl.NumberFormat('ko-KR').format(Math.round(n || 0)) + '원';
  }

  function wonPlain(n) {
    return new Intl.NumberFormat('ko-KR').format(Math.round(n || 0));
  }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDateKo(iso) {
    if (!iso) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
    if (!m) return String(iso);
    return Number(m[1]) + '. ' + Number(m[2]) + '. ' + Number(m[3]) + '.';
  }

  function dateOf(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
    if (!m) return new Date();
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? new Date() : d;
  }

  function read(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }

  function write(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { return false; }
  }

  /* ── 탭 ───────────────────────────────────────────── */

  var TABS = ['vat', 'withholding', 'invoice', 'statement'];
  var KEY_TAB = 'wcdBizCalc.tab.v1';
  var currentTab = 'vat';

  function setTab(id, silent) {
    if (TABS.indexOf(id) < 0) id = 'vat';
    currentTab = id;
    TABS.forEach(function (t) {
      var btn = $('[data-tab="' + t + '"]');
      var panel = document.getElementById('panel-' + t);
      var on = t === id;
      if (btn) {
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.setAttribute('tabindex', on ? '0' : '-1');
      }
      if (panel) panel.hidden = !on;
    });
    write(KEY_TAB, id);
    if (!silent) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* 해시를 못 바꾸는 환경 */ }
    }
    renderAllSheets();
  }

  function bindTabs() {
    var bar = $('[role="tablist"]');
    if (!bar) return;
    $$('[data-tab]', bar).forEach(function (btn) {
      btn.addEventListener('click', function () { setTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (ev) {
        var i = TABS.indexOf(btn.getAttribute('data-tab'));
        var next = -1;
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') next = (i + 1) % TABS.length;
        if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') next = (i - 1 + TABS.length) % TABS.length;
        if (ev.key === 'Home') next = 0;
        if (ev.key === 'End') next = TABS.length - 1;
        if (next < 0) return;
        ev.preventDefault();
        var target = $('[data-tab="' + TABS[next] + '"]');
        if (target) target.focus();
        setTab(TABS[next]);
      });
    });
  }

  /* ══ 1. 부가세 계산기 ══════════════════════════════ */

  var VAT_RATE_DEFAULT = 10;
  var vatAnchor = 'net';           // 마지막으로 고친 칸: 'net' | 'gross'

  function vatState() {
    return {
      net: num($('#vat-net') ? $('#vat-net').value : 0),
      gross: num($('#vat-gross') ? $('#vat-gross').value : 0),
      rate: $('#vat-rate') && $('#vat-rate').value !== '' ? num($('#vat-rate').value) : VAT_RATE_DEFAULT
    };
  }

  function vatFromNet(net, rate) {
    var tax = Math.round(net * rate / 100);
    return { net: Math.round(net), tax: tax, gross: Math.round(net) + tax };
  }

  function vatFromGross(gross, rate) {
    var net = rate === 0 ? Math.round(gross) : Math.round(gross * 100 / (100 + rate));
    return { net: net, tax: Math.round(gross) - net, gross: Math.round(gross) };
  }

  function refreshVat(anchor) {
    var netEl = $('#vat-net'), grossEl = $('#vat-gross'), rateEl = $('#vat-rate'), taxEl = $('#vat-tax');
    if (!netEl || !grossEl) return;
    var rate = rateEl && rateEl.value !== '' ? num(rateEl.value) : VAT_RATE_DEFAULT;
    var v = (anchor || vatAnchor) === 'gross'
      ? vatFromGross(num(grossEl.value), rate)
      : vatFromNet(num(netEl.value), rate);
    if ((anchor || vatAnchor) === 'gross') netEl.value = v.net || '';
    else grossEl.value = v.gross || '';
    if (taxEl) taxEl.textContent = won(v.tax);
    renderVatSheet(v, rate);
    renderCompare();
  }

  /* 일반과세자 vs 간이과세자 */

  var INDUSTRIES = [
    { rate: 15, label: '소매업·음식점업 (15%)', hint: '재생용 재료수집 및 판매업 포함' },
    { rate: 20, label: '제조업·농업·임업·어업 (20%)', hint: '소화물 전문 운송업 포함' },
    { rate: 25, label: '숙박업 (25%)', hint: '' },
    { rate: 30, label: '건설업·운수·창고업·정보통신업 (30%)', hint: '소화물 전문 운송업은 제외' },
    { rate: 40, label: '금융·보험·전문·과학·기술·부동산임대업 등 (40%)', hint: '사업시설관리·사업지원·임대서비스업 포함' },
    { rate: 30, label: '그 밖의 서비스업 (30%)', hint: '' }
  ];

  var LIMIT_SIMPLE = 104000000;   // 간이과세 기준: 직전 연도 공급대가 1억 400만 원 미만
  var LIMIT_EXEMPT = 48000000;    // 납부면제 기준: 해당 과세기간 공급대가 4,800만 원 미만

  function compareState() {
    var salesEl = $('#cmp-sales'), buyEl = $('#cmp-buy'), indEl = $('#cmp-industry');
    var rate = indEl ? num(indEl.value) || 15 : 15;
    return {
      sales: salesEl ? num(salesEl.value) : 0,
      buy: buyEl ? num(buyEl.value) : 0,
      rate: rate
    };
  }

  function compareCalc() {
    var s = compareState();
    var salesNet = Math.round(s.sales / 1.1);
    var salesTax = Math.round(s.sales) - salesNet;
    var buyNet = Math.round(s.buy / 1.1);
    var buyTax = Math.round(s.buy) - buyNet;

    var generalDue = salesTax - buyTax;

    var simpleBase = Math.round(s.sales * s.rate / 100);
    var simpleCharged = Math.round(simpleBase * 0.1);
    var simpleCredit = Math.round(s.buy * 0.005);
    if (simpleCredit > simpleCharged) simpleCredit = simpleCharged;
    var simpleDue = simpleCharged - simpleCredit;

    var exempt = s.sales > 0 && s.sales < LIMIT_EXEMPT;
    var eligible = s.sales > 0 && s.sales < LIMIT_SIMPLE;

    return {
      sales: s.sales, buy: s.buy, rate: s.rate,
      salesNet: salesNet, salesTax: salesTax, buyNet: buyNet, buyTax: buyTax,
      generalDue: generalDue,
      simpleBase: simpleBase, simpleCharged: simpleCharged, simpleCredit: simpleCredit,
      simpleDue: exempt ? 0 : simpleDue,
      simpleDueIfCharged: simpleDue,
      exempt: exempt, eligible: eligible,
      diff: (exempt ? 0 : simpleDue) - generalDue
    };
  }

  function compareBadge(c) {
    if (!c.sales) return '<span class="b-badge b-badge--muted">매출을 입력하세요</span>';
    if (!c.eligible) return '<span class="b-badge b-badge--muted">간이과세 기준 초과</span>';
    if (c.exempt) return '<span class="b-badge">간이과세 · 납부면제 대상</span>';
    return '<span class="b-badge">간이과세 대상</span>';
  }

  function renderCompare() {
    var out = $('#cmp-result');
    if (!out) return;
    var c = compareCalc();
    if (!c.sales) {
      out.innerHTML = '<div class="b-cmp-head">' + compareBadge(c) + '</div>' +
        '<p class="b-cmp-note">연 매출(공급대가)을 넣으면 간이과세 적용 여부와 일반과세자·간이과세자의 연 납부세액이 여기에 나옵니다.</p>';
      renderVatCompareSheet(c);
      return;
    }
    var generalText = c.generalDue >= 0 ? won(c.generalDue) : '환급·이월 ' + won(-c.generalDue);
    var simpleNote = c.exempt
      ? '<span class="b-small">납부면제 (계산상 ' + won(c.simpleDueIfCharged) + ')</span>'
      : '<span class="b-small">산출 ' + won(c.simpleCharged) + ' − 매입공제 ' + won(c.simpleCredit) + '</span>';

    out.innerHTML = '' +
      '<div class="b-cmp-head">' + compareBadge(c) + '</div>' +
      '<table class="b-cmp">' +
        '<caption class="b-cmp-caption">연 매출 ' + wonPlain(c.sales) + '원 · 연 매입 ' + wonPlain(c.buy) + '원(세금계산서 수취분) · 부가가치율 ' + c.rate + '% 가정</caption>' +
        '<thead><tr><th scope="col">구분</th><th scope="col">일반과세자</th><th scope="col">간이과세자</th></tr></thead>' +
        '<tbody>' +
          '<tr><th scope="row">매출세액</th><td class="num">' + won(c.salesTax) + '</td><td class="num">' + won(c.simpleCharged) + ' 산출</td></tr>' +
          '<tr><th scope="row">매입 공제</th><td class="num">−' + won(c.buyTax) + '</td><td class="num">−' + won(c.simpleCredit) + ' (0.5%)</td></tr>' +
          '<tr class="is-key"><th scope="row">연 납부세액</th><td class="num">' + generalText + '</td><td class="num">' + won(c.simpleDue) + '</td></tr>' +
        '</tbody>' +
      '</table>' +
      '<p class="b-cmp-note">' + simpleNote + ' · ' + (c.eligible
        ? (c.exempt
            ? '연 매출이 4,800만 원 미만이라 간이과세로 계산하면 납부의무가 면제됩니다.'
            : '연 매출이 1억 400만 원 미만이라 간이과세 적용 대상입니다.')
        : '연 매출이 1억 400만 원 이상이라 간이과세를 적용받을 수 없습니다.') + '</p>';

    renderVatCompareSheet(c);
  }

  /* ══ 2. 3.3% 원천징수 ══════════════════════════════ */

  var whAnchor = 'gross';

  function withholding(gross) {
    var g = Math.max(0, Math.round(gross));
    var income = Math.floor(g * 0.03);
    var local = Math.floor(income * 0.1);
    return { gross: g, income: income, local: local, total: income + local, net: g - income - local };
  }

  function withholdingSolve(netTarget) {
    var target = Math.max(0, Math.round(netTarget));
    if (!target) return withholding(0);
    var guess = Math.round(target / 0.967);
    var best = guess, bestGap = Infinity;
    for (var g = guess - 4; g <= guess + 4; g++) {
      if (g < 0) continue;
      var gap = Math.abs(withholding(g).net - target);
      if (gap < bestGap) { bestGap = gap; best = g; }
    }
    return withholding(best);
  }

  function refreshWithholding(anchor) {
    var grossEl = $('#wh-gross'), netEl = $('#wh-net');
    if (!grossEl || !netEl) return;
    var r = (anchor || whAnchor) === 'net'
      ? withholdingSolve(num(netEl.value))
      : withholding(num(grossEl.value));
    if ((anchor || whAnchor) === 'net') grossEl.value = r.gross || '';
    else netEl.value = r.net || '';
    var map = { '#wh-income': r.income, '#wh-local': r.local, '#wh-total': r.total, '#wh-net-out': r.net };
    Object.keys(map).forEach(function (sel) {
      var el = $(sel);
      if (el) el.textContent = won(map[sel]);
    });
    renderWithholdingSheet(r);
  }

  /* ══ 3. 세금계산서 역산 ════════════════════════════ */

  function invoiceDue(iso) {
    var d = dateOf(iso);
    var y = d.getFullYear(), m = d.getMonth();
    var due = new Date(y, m + 1, 10);
    // 10일이 토요일·공휴일이면 다음 영업일 (일요일은 넘기고, 공휴일은 안내 문구로 처리)
    while (due.getDay() === 0 || due.getDay() === 6) due.setDate(due.getDate() + 1);
    return due;
  }

  function refreshInvoice() {
    var grossEl = $('#ti-gross'), dateEl = $('#ti-date');
    if (!grossEl) return;
    var gross = Math.round(num(grossEl.value));
    var net = Math.round(gross / 1.1);
    var tax = gross - net;
    var set = function (sel, text) { var el = $(sel); if (el) el.textContent = text; };
    set('#ti-net', won(net));
    set('#ti-tax', won(tax));

    var iso = dateEl && dateEl.value ? dateEl.value : todayISO();
    var due = invoiceDue(iso);
    set('#ti-due', fmtDateKo(due.getFullYear() + '-' + pad(due.getMonth() + 1) + '-' + pad(due.getDate())));
    var today = dateOf(todayISO());
    var days = Math.round((due - today) / 86400000);
    set('#ti-days', days > 0 ? '오늘부터 ' + days + '일 남음' : (days === 0 ? '오늘이 발행기한입니다' : '발행기한이 ' + (-days) + '일 지났습니다'));
    renderInvoiceSheet({ gross: gross, net: net, tax: tax, iso: iso, due: due, days: days });
  }

  /* ══ 4. 거래명세서 ═════════════════════════════════ */

  var KEY_ST = 'wcdBizCalc.statement.v1';
  var st = null;
  var stTimer = null;

  function emptyStatement() {
    return {
      sup: { name: '', reg: '', ceo: '', addr: '', biz: '', item: '' },
      buy: { name: '', reg: '', ceo: '', addr: '', biz: '', item: '' },
      date: todayISO(),
      rate: 10,
      note: '',
      items: [{ desc: '', spec: '', qty: 1, price: 0 }]
    };
  }

  function normalizeStatement(s) {
    var d = emptyStatement();
    if (!s || typeof s !== 'object') return d;
    ['sup', 'buy'].forEach(function (k) {
      if (s[k] && typeof s[k] === 'object') {
        ['name', 'reg', 'ceo', 'addr', 'biz', 'item'].forEach(function (f) {
          if (typeof s[k][f] === 'string') d[k][f] = s[k][f];
        });
      }
    });
    d.date = typeof s.date === 'string' && s.date ? s.date : d.date;
    d.rate = s.rate === undefined ? 10 : num(s.rate);
    d.note = typeof s.note === 'string' ? s.note : '';
    d.items = Array.isArray(s.items) && s.items.length
      ? s.items.map(function (it) {
          return {
            desc: typeof it.desc === 'string' ? it.desc : '',
            spec: typeof it.spec === 'string' ? it.spec : '',
            qty: num(it.qty),
            price: num(it.price)
          };
        })
      : d.items;
    return d;
  }

  var ST_FIELDS = [
    ['st-sup-name', 'sup', 'name'], ['st-sup-reg', 'sup', 'reg'], ['st-sup-ceo', 'sup', 'ceo'],
    ['st-sup-addr', 'sup', 'addr'], ['st-sup-biz', 'sup', 'biz'], ['st-sup-item', 'sup', 'item'],
    ['st-buy-name', 'buy', 'name'], ['st-buy-reg', 'buy', 'reg'], ['st-buy-ceo', 'buy', 'ceo'],
    ['st-buy-addr', 'buy', 'addr'], ['st-buy-biz', 'buy', 'biz'], ['st-buy-item', 'buy', 'item']
  ];

  function stCompute() {
    var rate = num($('#st-rate') ? $('#st-rate').value : 10);
    var rows = st.items.map(function (it) {
      var supply = Math.round(num(it.qty) * num(it.price));
      return {
        desc: it.desc, spec: it.spec, qty: num(it.qty), price: num(it.price),
        supply: supply, tax: Math.round(supply * rate / 100)
      };
    });
    var supplySum = rows.reduce(function (a, r) { return a + r.supply; }, 0);
    var taxSum = rows.reduce(function (a, r) { return a + r.tax; }, 0);
    return { rows: rows, rate: rate, supplySum: supplySum, taxSum: taxSum, total: supplySum + taxSum };
  }

  function stRowHTML(it, i) {
    var supply = Math.round(num(it.qty) * num(it.price));
    var rate = num($('#st-rate') ? $('#st-rate').value : 10);
    var tax = Math.round(supply * rate / 100);
    return '' +
      '<div class="b-item" data-i="' + i + '">' +
        '<div class="b-item-top">' +
          '<span class="t-item-num" aria-hidden="true">' + (i + 1) + '</span>' +
          '<input class="b-item-desc" type="text" data-k="desc" value="' + esc(it.desc) + '" placeholder="품목 (예: 원두 1kg)" aria-label="품목 ' + (i + 1) + '">' +
          '<input class="b-item-spec" type="text" data-k="spec" value="' + esc(it.spec) + '" placeholder="규격" aria-label="규격 ' + (i + 1) + '">' +
          '<button type="button" class="t-item-del" data-act="del" aria-label="품목 ' + (i + 1) + ' 삭제">×</button>' +
        '</div>' +
        '<div class="b-item-grid">' +
          '<label>수량<input type="number" inputmode="decimal" step="any" min="0" data-k="qty" value="' + esc(num(it.qty)) + '"></label>' +
          '<label>단가<input type="number" inputmode="decimal" step="any" min="0" data-k="price" value="' + esc(num(it.price)) + '"></label>' +
          '<p class="b-item-amt"><span>공급가액</span><b data-supply>' + won(supply) + '</b></p>' +
          '<p class="b-item-amt"><span>세액</span><b data-tax>' + won(tax) + '</b></p>' +
        '</div>' +
      '</div>';
  }

  function renderStItems() {
    var wrap = $('#st-items');
    if (!wrap) return;
    wrap.innerHTML = st.items.map(stRowHTML).join('');
    $$('.b-item', wrap).forEach(function (row) {
      var i = Number(row.getAttribute('data-i'));
      $$('[data-k]', row).forEach(function (input) {
        input.addEventListener('input', function () {
          var k = input.getAttribute('data-k');
          st.items[i][k] = (k === 'qty' || k === 'price') ? num(input.value) : input.value;
          var supply = Math.round(num(st.items[i].qty) * num(st.items[i].price));
          var rate = num($('#st-rate').value);
          var sEl = $('[data-supply]', row), tEl = $('[data-tax]', row);
          if (sEl) sEl.textContent = won(supply);
          if (tEl) tEl.textContent = won(Math.round(supply * rate / 100));
          renderStTotals();
          renderStatementSheet();
          scheduleSt();
        });
      });
      var del = $('[data-act="del"]', row);
      if (del) del.addEventListener('click', function () {
        if (st.items.length === 1) st.items = [{ desc: '', spec: '', qty: 1, price: 0 }];
        else st.items.splice(i, 1);
        renderStItems(); renderStTotals(); renderStatementSheet(); scheduleSt();
      });
    });
  }

  function renderStTotals() {
    var out = $('#st-totals');
    if (!out) return;
    var c = stCompute();
    out.innerHTML = '' +
      '<div><dt>공급가액 합계</dt><dd>' + won(c.supplySum) + '</dd></div>' +
      '<div><dt>세액 합계 (' + c.rate + '%)</dt><dd>' + won(c.taxSum) + '</dd></div>' +
      '<div class="is-total"><dt>합계금액</dt><dd>' + won(c.total) + '</dd></div>';
  }

  function bindStFields() {
    ST_FIELDS.forEach(function (f) {
      var el = document.getElementById(f[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        st[f[1]][f[2]] = el.value;
        renderStatementSheet();
        scheduleSt();
      });
    });
    var dateEl = $('#st-date');
    if (dateEl) dateEl.addEventListener('input', function () {
      st.date = dateEl.value; renderStatementSheet(); scheduleSt();
    });
    var rateEl = $('#st-rate');
    if (rateEl) rateEl.addEventListener('input', function () {
      st.rate = num(rateEl.value);
      renderStTotals(); renderStItems(); renderStatementSheet(); scheduleSt();
    });
    var noteEl = $('#st-note');
    if (noteEl) noteEl.addEventListener('input', function () {
      st.note = noteEl.value; renderStatementSheet(); scheduleSt();
    });
  }

  function syncStForm() {
    ST_FIELDS.forEach(function (f) {
      var el = document.getElementById(f[0]);
      if (el) el.value = st[f[1]][f[2]] || '';
    });
    if ($('#st-date')) $('#st-date').value = st.date || '';
    if ($('#st-rate')) $('#st-rate').value = st.rate;
    if ($('#st-note')) $('#st-note').value = st.note || '';
  }

  function partyBlock(label, p) {
    var rows = '';
    if (p.reg) rows += '<div><dt>등록번호</dt><dd>' + esc(p.reg) + '</dd></div>';
    if (p.ceo) rows += '<div><dt>대표자</dt><dd>' + esc(p.ceo) + '</dd></div>';
    if (p.addr) rows += '<div><dt>주소</dt><dd>' + esc(p.addr) + '</dd></div>';
    if (p.biz) rows += '<div><dt>업태</dt><dd>' + esc(p.biz) + '</dd></div>';
    if (p.item) rows += '<div><dt>종목</dt><dd>' + esc(p.item) + '</dd></div>';
    return '' +
      '<div class="st-party">' +
        '<p class="sheet-label">' + esc(label) + '</p>' +
        '<p class="st-party-name">' + esc(p.name || (label === '공급자' ? '공급자 상호' : '공급받는자 상호')) + '</p>' +
        (rows ? '<dl>' + rows + '</dl>' : '') +
      '</div>';
  }

  function statementSheetHTML() {
    var c = stCompute();
    var body = '';
    var shown = 0;
    c.rows.forEach(function (r) {
      if (!r.desc && !r.supply) return;
      shown++;
      body += '<tr>' +
        '<td>' + (esc(r.desc) || '&nbsp;') + '</td>' +
        '<td class="unit">' + esc(r.spec) + '</td>' +
        '<td class="num">' + esc(String(Math.round(r.qty * 1000) / 1000)) + '</td>' +
        '<td class="num">' + wonPlain(r.price) + '</td>' +
        '<td class="num">' + wonPlain(r.supply) + '</td>' +
        '<td class="num">' + wonPlain(r.tax) + '</td>' +
      '</tr>';
    });
    if (!shown) {
      body = '<tr><td colspan="6" class="st-empty">품목을 입력하면 이 표에 표시됩니다.</td></tr>';
    }

    return '' +
      '<div class="b-sheet-head">' +
        '<p class="b-sheet-title">거래명세서</p>' +
        '<dl class="sheet-meta">' +
          '<div><dt>작성 연월일</dt><dd>' + esc(fmtDateKo(st.date)) + '</dd></div>' +
        '</dl>' +
      '</div>' +
      '<div class="st-parties">' +
        partyBlock('공급자', st.sup) +
        partyBlock('공급받는자', st.buy) +
      '</div>' +
      '<table class="sheet-table sheet-table--stmt">' +
        '<thead><tr>' +
          '<th>품목</th><th>규격</th><th class="num">수량</th>' +
          '<th class="num">단가</th><th class="num">공급가액</th><th class="num">세액</th>' +
        '</tr></thead>' +
        '<tbody>' + body + '</tbody>' +
      '</table>' +
      '<div class="sheet-totals"><dl>' +
        '<div><dt>공급가액 합계</dt><dd>' + wonPlain(c.supplySum) + '</dd></div>' +
        '<div><dt>세액 합계</dt><dd>' + wonPlain(c.taxSum) + '</dd></div>' +
        '<div class="is-total"><dt>합계금액</dt><dd>' + won(c.total) + '</dd></div>' +
      '</dl></div>' +
      (st.note ? '<div class="sheet-blocks"><div class="sheet-block"><p class="sheet-label">비고</p><p>' + esc(st.note) + '</p></div></div>' : '') +
      '<div class="st-sign">' +
        '<span>인수자 (공급받는자 확인)</span>' +
        '<span class="st-sign-line">서명 또는 날인</span>' +
      '</div>';
  }

  function renderStatementSheet() {
    var el = $('#st-sheet');
    if (el) el.innerHTML = statementSheetHTML();
  }

  function scheduleSt() {
    if (stTimer) clearTimeout(stTimer);
    stTimer = setTimeout(function () { write(KEY_ST, st); }, 400);
  }

  function newStatement() {
    if (typeof window.confirm === 'function' && !window.confirm('입력한 내용을 지우고 새 거래명세서를 시작할까요? 공급자 정보는 그대로 둡니다.')) return;
    var sup = st.sup;
    st = emptyStatement();
    st.sup = sup;
    syncStForm(); renderStItems(); renderStTotals(); renderStatementSheet(); scheduleSt();
    var msg = $('#st-msg');
    if (msg) msg.textContent = '새 거래명세서를 시작했습니다. 공급자 정보는 남겨 두었습니다.';
  }

  /* ── 인쇄용 시트(계산기 3종) ─────────────────────── */

  function sheetHead(title, sub) {
    return '<div class="b-sheet-head">' +
      '<div><p class="b-sheet-kicker">' + esc(sub) + '</p><p class="b-sheet-title">' + esc(title) + '</p></div>' +
      '<dl class="sheet-meta"><div><dt>기준일</dt><dd>' + esc(fmtDateKo(todayISO())) + '</dd></div></dl>' +
    '</div>';
  }

  function rowsHTML(pairs) {
    return '<dl class="b-sheet-dl">' + pairs.map(function (p) {
      return '<div' + (p[2] ? ' class="is-key"' : '') + '><dt>' + esc(p[0]) + '</dt><dd>' + esc(p[1]) + '</dd></div>';
    }).join('') + '</dl>';
  }

  function renderVatSheet(v, rate) {
    var el = $('#vat-sheet');
    if (!el) return;
    el.innerHTML = sheetHead('부가세 계산 결과', '부가가치세 10% 기준') +
      rowsHTML([
        ['공급가액', won(v.net)],
        ['부가세 (' + rate + '%)', won(v.tax)],
        ['합계금액', won(v.gross), true]
      ]) +
      '<p class="b-sheet-foot">공급가액 × ' + rate + '% = 부가세. 합계금액에서 역산할 때는 합계 ÷ ' + (100 + rate) + ' × 100을 반올림합니다.</p>';
  }

  function renderVatCompareSheet(c) {
    var el = $('#vat-compare-sheet');
    if (!el) return;
    if (!c.sales) {
      el.innerHTML = sheetHead('일반과세자 · 간이과세자 비교', '연 매출을 입력하면 계산됩니다') +
        '<p class="b-sheet-foot">직전 연도 공급대가(부가세 포함 매출)를 넣으면 간이과세 적용 여부와 양쪽 납부세액을 함께 보여 줍니다.</p>';
      return;
    }
    var generalText = c.generalDue >= 0 ? won(c.generalDue) : '환불·이월 ' + won(-c.generalDue);
    el.innerHTML = sheetHead('일반과세자 · 간이과세자 비교', '연 매출 ' + won(c.sales) + ' 기준') +
      '<table class="sheet-table sheet-table--cmp">' +
        '<thead><tr><th>구분</th><th class="num">일반과세자</th><th class="num">간이과세자</th></tr></thead>' +
        '<tbody>' +
          '<tr><td>매출세액</td><td class="num">' + wonPlain(c.salesTax) + '</td><td class="num">' + wonPlain(c.simpleCharged) + '</td></tr>' +
          '<tr><td>매입 공제</td><td class="num">' + wonPlain(c.buyTax) + '</td><td class="num">' + wonPlain(c.simpleCredit) + '</td></tr>' +
          '<tr><td><strong>연 납부세액</strong></td><td class="num"><strong>' + esc(generalText) + '</strong></td><td class="num"><strong>' + wonPlain(c.simpleDue) + '</strong></td></tr>' +
        '</tbody>' +
      '</table>' +
      '<p class="b-sheet-foot">' + (c.eligible
        ? (c.exempt ? '연 매출 4,800만 원 미만 — 간이과세 납부의무 면제 대상' : '연 매출 1억 400만 원 미만 — 간이과세 적용 대상')
        : '연 매출 1억 400만 원 이상 — 간이과세 적용 불가') +
      ' · 부가가치율 ' + c.rate + '% 가정 · 근거 부가가치세법 제61조·제63조·제69조, 시행령 제109조·제111조 (2026-12-17 확인)</p>';
  }

  function renderWithholdingSheet(r) {
    var el = $('#wh-sheet');
    if (!el) return;
    el.innerHTML = sheetHead('3.3% 원천징수 계산', '사업소득 원천징수') +
      rowsHTML([
        ['세전 계약금(지급액)', won(r.gross)],
        ['소득세 3%', '−' + won(r.income)],
        ['개인지방소득세 0.3%', '−' + won(r.local)],
        ['공제 합계 3.3%', '−' + won(r.total)],
        ['실수령액', won(r.net), true]
      ]) +
      '<p class="b-sheet-foot">소득세법 제129조 제1항 제3호 3%, 지방세법 제103조의13 제1항(소득세의 10%) 0.3%. 원 단위 미만은 절사합니다.</p>';
  }

  function renderInvoiceSheet(v) {
    var el = $('#ti-sheet');
    if (!el) return;
    el.innerHTML = sheetHead('세금계산서 역산 내역', '부가세 포함 금액 분리') +
      rowsHTML([
        ['총 입금액(부가세 포함)', won(v.gross)],
        ['공급가액', won(v.net)],
        ['세액 (10%)', won(v.tax)],
        ['공급일', fmtDateKo(v.iso)]
      ]) +
      '<p class="b-sheet-foot">발행기한 <strong>' + esc(fmtDateKo(v.due.getFullYear() + '-' + pad(v.due.getMonth() + 1) + '-' + pad(v.due.getDate()))) + '</strong> — 공급일이 속하는 달의 다음 달 10일(공휴일·토요일이면 다음 영업일). 부가가치세법 제34조 제3항.</p>';
  }

  function renderAllSheets() {
    var v = vatState();
    var anchor = vatAnchor;
    var vv = anchor === 'gross' ? vatFromGross(v.gross, v.rate) : vatFromNet(v.net, v.rate);
    if ($('#vat-rate') && $('#vat-rate').value === '') vv = vatFromNet(v.net, VAT_RATE_DEFAULT);
    renderVatSheet(vv, v.rate || VAT_RATE_DEFAULT);
    renderCompare();
    var w = whAnchor === 'net' ? withholdingSolve(num($('#wh-net') ? $('#wh-net').value : 0)) : withholding(num($('#wh-gross') ? $('#wh-gross').value : 0));
    renderWithholdingSheet(w);
    var gross = Math.round(num($('#ti-gross') ? $('#ti-gross').value : 0));
    var net = Math.round(gross / 1.1);
    var iso = $('#ti-date') && $('#ti-date').value ? $('#ti-date').value : todayISO();
    var due = invoiceDue(iso);
    renderInvoiceSheet({ gross: gross, net: net, tax: gross - net, iso: iso, due: due });
    renderStatementSheet();
  }

  /* ── 인쇄 ─────────────────────────────────────────── */

  function printSheet() {
    renderAllSheets();
    var original = document.title;
    var title = original;
    if (currentTab === 'vat') title = '부가세 계산 결과 — 월가 & 코인 데일리';
    else if (currentTab === 'withholding') title = '3.3% 원천징수 계산 — 월가 & 코인 데일리';
    else if (currentTab === 'invoice') title = '세금계산서 역산 — 월가 & 코인 데일리';
    else {
      var parts = ['거래명세서', st.buy.name, fmtDateKo(st.date)].filter(Boolean);
      title = parts.join(' — ');
    }
    document.title = title;
    var restore = function () {
      document.title = original;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    setTimeout(restore, 60000);
  }

  /* ── 시작 ─────────────────────────────────────────── */

  function init() {
    st = normalizeStatement(read(KEY_ST, null));

    // 1. 부가세
    var netEl = $('#vat-net'), grossEl = $('#vat-gross'), rateEl = $('#vat-rate');
    if (netEl) netEl.addEventListener('input', function () { vatAnchor = 'net'; refreshVat('net'); });
    if (grossEl) grossEl.addEventListener('input', function () { vatAnchor = 'gross'; refreshVat('gross'); });
    if (rateEl) rateEl.addEventListener('input', function () { refreshVat(vatAnchor); });
    ['#cmp-sales', '#cmp-buy'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.addEventListener('input', renderCompare);
    });
    var ind = $('#cmp-industry');
    if (ind) ind.addEventListener('change', renderCompare);

    // 2. 3.3%
    var wg = $('#wh-gross'), wn = $('#wh-net');
    if (wg) wg.addEventListener('input', function () { whAnchor = 'gross'; refreshWithholding('gross'); });
    if (wn) wn.addEventListener('input', function () { whAnchor = 'net'; refreshWithholding('net'); });

    // 3. 세금계산서
    var tg = $('#ti-gross'), td = $('#ti-date');
    if (tg) tg.addEventListener('input', refreshInvoice);
    if (td) { if (!td.value) td.value = todayISO(); td.addEventListener('input', refreshInvoice); }

    // 4. 거래명세서
    bindStFields();
    syncStForm();
    renderStItems();
    renderStTotals();
    var addBtn = $('#st-add');
    if (addBtn) addBtn.addEventListener('click', function () {
      st.items.push({ desc: '', spec: '', qty: 1, price: 0 });
      renderStItems(); renderStTotals(); renderStatementSheet(); scheduleSt();
      var rows = $$('.b-item', $('#st-items'));
      var last = rows[rows.length - 1];
      if (last) { var input = $('.b-item-desc', last); if (input) input.focus(); }
    });
    var resetBtn = $('#st-reset');
    if (resetBtn) resetBtn.addEventListener('click', newStatement);

    // 인쇄 버튼 (모든 탭)
    $$('[data-print]').forEach(function (b) { b.addEventListener('click', printSheet); });

    bindTabs();

    // 첫 화면 기본값 (예시 금액)
    if (tg && !tg.value) tg.value = 1100000;
    if (wg && !wg.value) wg.value = 3000000;
    if (netEl && !netEl.value) netEl.value = 1000000;

    var hash = (location.hash || '').replace('#', '');
    var savedTab = read(KEY_TAB, 'vat');
    var pageDefaultTab = window.BIZ_CALC_DEFAULT_TAB || document.documentElement.getAttribute('data-default-tab') || '';
    var initialTab = TABS.indexOf(hash) >= 0 ? hash
      : (TABS.indexOf(pageDefaultTab) >= 0 ? pageDefaultTab
      : (TABS.indexOf(savedTab) >= 0 ? savedTab : 'vat'));
    setTab(initialTab, true);

    refreshVat('net');
    refreshWithholding('gross');
    refreshInvoice();
    renderStatementSheet();
    window.addEventListener('beforeprint', renderAllSheets);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
