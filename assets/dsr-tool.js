/* 주담대·전세대출 DSR 40% & 스트레스 DSR 한도 계산기
   기준: 2026년 하반기(2026.7.1~12.31) 은행연합회 스트레스 금리 공시,
   금융위 2025.10.15 대책·2025.10.29 전세대출 DSR 적용. 금액 단위 만 원. */
(function () {
  'use strict';

  var STRESS = {
    metro: { name: '수도권·규제지역', base: 3.0, baseRatio: 1.0, mix: [0.8, 0.6, 0.4], cyc: [0.4, 0.3, 0.2] },
    local: { name: '지방(규제지역 제외)', base: 1.5, baseRatio: 0.5, mix: [0.6, 0.4, 0.2], cyc: [0.3, 0.2, 0.1] },
    metroBuyCap: 60000 // 수도권·규제지역 주택구입 목적 주담대 최대 6억 원
  };

  function $(id) { return document.getElementById(id); }
  function val(id, def) { var el = $(id); var v = el ? Number(el.value) : NaN; return isFinite(v) ? v : def; }
  function fmt(v, d) {
    if (!isFinite(v)) return '—';
    return new Intl.NumberFormat('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(v);
  }
  function man(v) { return fmt(Math.round(v)) + '만 원'; }
  function eok(v) {
    if (!isFinite(v)) return '—';
    if (Math.abs(v) >= 10000) return (v / 10000).toFixed(v >= 100000 ? 1 : 2).replace(/\.0+$/, '') + '억 원';
    return man(v);
  }
  function pct(v, d) { return (isFinite(v) ? v.toFixed(d === undefined ? 1 : d) : '—') + '%'; }

  function factor(annualRatePct, months) {
    var r = annualRatePct / 100 / 12;
    if (r === 0) return 1 / months;
    var p = Math.pow(1 + r, months);
    return r * p / (p - 1);
  }
  function pmt(principal, annualRatePct, months) { return principal * factor(annualRatePct, months); }
  function inversePmt(monthlyPayment, annualRatePct, months) { return monthlyPayment / factor(annualRatePct, months); }

  function stressRateFor(regionKey, type, fixYears, term) {
    var reg = STRESS[regionKey] || STRESS.metro;
    if (type === 'fixed') return { rate: 0, label: '순수고정형(가산 없음)' };
    if (type === 'variable' || !type) {
      var v = reg.base * reg.baseRatio;
      return { rate: v, label: '변동형' };
    }
    var ratio = term > 0 ? fixYears / term : 0;
    var bucket;
    if (ratio >= 0.7) return { rate: 0, label: '고정기간 비중 70% 이상(가산 없음)' };
    if (ratio < 0.3) bucket = 0;
    else if (ratio < 0.5) bucket = 1;
    else bucket = 2;
    var arr = type === 'mixed' ? reg.mix : reg.cyc;
    var rate = reg.base * reg.baseRatio * arr[bucket];
    return { rate: rate, label: (type === 'mixed' ? '혼합형' : '주기형') + ' · 비중 ' + Math.round(ratio * 100) + '%' };
  }

  function compute() {
    var income = Math.max(0, val('in-income', 6000));
    var existing = Math.max(0, val('in-existing', 0));
    var credit = Math.max(0, val('in-credit', 0));
    var creditRate = Math.max(0, val('in-credit-rate', 5.0));
    var jeonse = Math.max(0, val('in-jeonse', 0));
    var jeonseRate = Math.max(0, val('in-jeonse-rate', 4.0));
    var jeonseDsr = !!($('chk-jeonse-dsr') && $('chk-jeonse-dsr').checked);
    var rate = Math.max(0, val('in-rate', 4.0));
    var term = Math.min(40, Math.max(1, val('in-term', 30)));
    var regionKey = $('in-region') ? $('in-region').value : 'metro';
    var type = $('in-type') ? $('in-type').value : 'variable';
    var fixYears = Math.max(0, val('in-fixyears', 5));
    var limitPct = val('in-limittype', 40);
    var buyCap = !!($('chk-buy-cap') && $('chk-buy-cap').checked);

    var room = income * limitPct / 100;
    var creditYear = credit > 0 ? credit / 5 + credit * creditRate / 100 : 0;
    var jeonseAnnual = 0;
    var jeonseStress = 0;
    if (jeonse > 0 && jeonseDsr) {
      jeonseStress = 1.5; // 기타대출(변동·3년 미만 가정) 스트레스 +1.5%p
      jeonseAnnual = jeonse * (jeonseRate + jeonseStress) / 100;
    }
    var existingTotal = existing + creditYear + jeonseAnnual;
    var avail = room - existingTotal;
    var st = stressRateFor(regionKey, type, fixYears, term);
    var months = term * 12;

    var loanStress = 0, loanNoStress = 0;
    if (avail > 0 && income > 0) {
      loanStress = Math.floor(inversePmt(avail / 12, rate + st.rate, months));
      loanNoStress = Math.floor(inversePmt(avail / 12, rate, months));
    }
    var capped = false;
    if (buyCap && regionKey === 'metro' && loanStress > STRESS.metroBuyCap) {
      loanStress = STRESS.metroBuyCap; capped = true;
    }
    if (capped && loanStress > loanNoStress) loanNoStress = loanStress;
    var payment = loanStress > 0 ? pmt(loanStress, rate, months) : 0;
    var dsrNow = income > 0 ? existingTotal / income * 100 : 0;

    return {
      income: income, room: room, existing: existing, credit: credit, creditYear: creditYear, jeonse: jeonse, jeonseAnnual: jeonseAnnual, jeonseStress: jeonseStress,
      existingTotal: existingTotal, avail: avail, rate: rate, term: term, regionKey: regionKey, type: type, st: st,
      loanStress: loanStress, loanNoStress: loanNoStress, cut: Math.max(0, loanNoStress - loanStress),
      payment: payment, dsrNow: dsrNow, limitPct: limitPct, capped: capped, months: months
    };
  }

  function render() {
    var r = compute();
    var k = $('dsr-kpis');
    if (k) {
      var noRoom = r.avail <= 0;
      k.innerHTML = ''
        + '<div class="hub-kpi"><span class="k-label">최대 주담대 한도 (스트레스 DSR)</span><span class="k-value">' + (noRoom ? '0원' : eok(r.loanStress)) + '</span><span class="k-sub">' + r.st.label + ' · 스트레스 +' + pct(r.st.rate, 2) + 'p → 적용금리 ' + pct(r.rate + r.st.rate, 2) + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">스트레스 미적용 한도</span><span class="k-value">' + (noRoom ? '0원' : eok(r.loanNoStress)) + '</span><span class="k-sub">' + (r.capped ? '주택구입 6억 한도 적용' : '실제 금리 ' + pct(r.rate, 2) + ' · ' + r.term + '년 원리금균등') + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">월 상환액 (실제 금리)</span><span class="k-value">' + (noRoom ? '0원' : man(r.payment)) + '</span><span class="k-sub">연 ' + man(r.payment * 12) + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">스트레스로 줄어드는 한도</span><span class="k-value">−' + eok(r.cut) + '</span><span class="k-sub">현재 DSR ' + pct(r.dsrNow) + ' · 한도 ' + r.limitPct + '%</span></div>';
    }

    var sum = $('dsr-summary');
    if (sum) {
      if (r.income <= 0) sum.textContent = '연소득을 입력하세요.';
      else if (r.avail <= 0) sum.textContent = '연소득의 ' + r.limitPct + '%(' + man(r.room) + ')를 기존 대출 원리금(' + man(r.existingTotal) + ')이 이미 넘어 신규 주담대 여력이 없습니다.';
      else sum.innerHTML = '연소득 ' + man(r.income) + '의 DSR 한도 ' + r.limitPct + '%는 연 ' + man(r.room) + '입니다. 기존 대출·신용대출·전세대출 이자로 ' + man(r.existingTotal) + '을 쓰고 남은 ' + man(r.avail) + '으로는 스트레스 금리 ' + pct(r.rate + r.st.rate, 2) + ' 기준 최대 <strong>' + eok(r.loanStress) + '</strong>까지 빌릴 수 있습니다.';
    }

    var tb = $('dsr-rows');
    if (tb) {
      var html = '';
      html += '<tr><td>연소득의 DSR 한도 (' + r.limitPct + '%)</td><td class="num">' + man(r.room) + '</td><td>' + man(r.income) + ' × ' + r.limitPct + '%</td></tr>';
      html += '<tr><td>기존 대출 연간 원리금</td><td class="num">' + man(r.existing) + '</td><td>입력값(이미 실행된 대출은 실행 당시 스트레스 기준)</td></tr>';
      if (r.credit > 0) html += '<tr><td>신용대출·마이너스통장 환산</td><td class="num">' + man(r.creditYear) + '</td><td>원금 5년 분할(' + man(r.credit / 5) + ') + 연이자 ' + man(r.credit * val('in-credit-rate', 5) / 100) + '</td></tr>';
      if (r.jeonse > 0) html += '<tr><td>전세대출 이자 (DSR 반영)</td><td class="num">' + man(r.jeonseAnnual) + '</td><td>' + (r.jeonseAnnual > 0 ? '1주택자 수도권·규제지역: 금리 +' + pct(r.jeonseStress, 2) + 'p 적용' : '원금 미반영 · 다른 대출 DSR에 이자만 합산') + '</td></tr>';
      html += '<tr><td>신규 주담대에 쓸 수 있는 연 원리금</td><td class="num"><strong>' + man(r.avail) + '</strong></td><td>한도 − 기존 대출</td></tr>';
      html += '<tr><td>적용 금리 (신규 주담대)</td><td class="num">' + pct(r.rate + r.st.rate, 2) + '</td><td>실제 ' + pct(r.rate, 2) + ' + 스트레스 ' + pct(r.st.rate, 2) + 'p (' + r.st.label + ')</td></tr>';
      html += '<tr><td>최대 주담대 한도</td><td class="num"><strong>' + eok(r.loanStress) + '</strong></td><td>' + r.term + '년 원리금균등, ' + r.months + '개월</td></tr>';
      html += '<tr><td>월 상환액 (실제 금리 기준)</td><td class="num">' + man(r.payment) + '</td><td>연 ' + man(r.payment * 12) + '</td></tr>';
      tb.innerHTML = html;
    }

    var fixField = $('field-fixyears');
    if (fixField) {
      fixField.hidden = !(r.type === 'mixed' || r.type === 'cycle');
    }
    var termNote = $('term-note');
    if (termNote) {
      termNote.hidden = !(r.type === 'mixed' || r.type === 'cycle');
    }
  }

  function init() {
    ['in-income', 'in-existing', 'in-credit', 'in-credit-rate', 'in-jeonse', 'in-jeonse-rate', 'in-rate', 'in-term', 'in-fixyears', 'in-region', 'in-type', 'in-limittype'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });
    ['chk-jeonse-dsr', 'chk-buy-cap'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', render);
    });
    var typeSel = $('in-type');
    if (typeSel) typeSel.dispatchEvent(new Event('change'));
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
