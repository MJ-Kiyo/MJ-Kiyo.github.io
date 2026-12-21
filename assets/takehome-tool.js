/* 연봉 실수령액 & 4대보험·소득세 계산기 (2026년 기준)
   · 국민연금 4.75% (기준소득월액 41만~659만 원, 2026.7~2027.6)
   · 건강보험 3.595% (전체 7.19%의 절반), 장기요양 건강보험료×13.14% (0.9448%/7.19%)
   · 고용보험 0.9% (실업급여 1.8%의 절반)
   · 소득세: 소득세법 시행령 별표2(2026.2.27 개정) 간이세액표 산식 재현
     (근로소득공제 + 기본공제 + 연금보험료공제 + 특별소득공제·세액공제 일부 + 근로소득세액공제 + 자녀세액공제)
   값은 원 단위. 10원 미만 버림. */
(function () {
  'use strict';

  var RATE = {
    pension: 4.75,
    pensionMin: 410000,
    pensionMax: 6590000,
    health: 3.595,
    ltcOfHealth: 13.14, // %
    employment: 0.9
  };

  var BRACKETS = [
    { upTo: 14000000, rate: 0.06, ded: 0 },
    { upTo: 50000000, rate: 0.15, ded: 1260000 },
    { upTo: 88000000, rate: 0.24, ded: 5760000 },
    { upTo: 150000000, rate: 0.35, ded: 15440000 },
    { upTo: 300000000, rate: 0.38, ded: 19940000 },
    { upTo: 500000000, rate: 0.40, ded: 25940000 },
    { upTo: 1000000000, rate: 0.42, ded: 35940000 },
    { upTo: Infinity, rate: 0.45, ded: 65940000 }
  ];

  function $(id) { return document.getElementById(id); }
  function val(id, def) { var el = $(id); var v = el ? Number(el.value) : NaN; return isFinite(v) ? v : def; }
  function floor10(v) { return Math.floor(v / 10) * 10; }
  function fmt(v) { return new Intl.NumberFormat('ko-KR').format(Math.round(v)); }
  function won(v) { return fmt(v) + '원'; }

  function earnedDeduction(g) {
    if (g <= 5000000) return g * 0.7;
    if (g <= 15000000) return 3500000 + (g - 5000000) * 0.4;
    if (g <= 45000000) return 7500000 + (g - 15000000) * 0.15;
    if (g <= 100000000) return 12000000 + (g - 45000000) * 0.05;
    return Math.min(20000000, 14750000 + (g - 100000000) * 0.02);
  }

  /* 간이세액표의 '특별소득공제 및 특별세액공제 중 일부' */
  function specialDeduction(g, family) {
    var f = Math.min(11, Math.max(1, family));
    if (f === 1) {
      if (g <= 30000000) return 3100000 + g * 0.04;
      if (g <= 45000000) return 3100000 + g * 0.04 - (g - 30000000) * 0.05;
      if (g <= 70000000) return 3100000 + g * 0.015;
      return 3100000 + g * 0.005;
    }
    if (f === 2) {
      if (g <= 30000000) return 3600000 + g * 0.04;
      if (g <= 45000000) return 3600000 + g * 0.04 - (g - 30000000) * 0.05;
      if (g <= 70000000) return 3600000 + g * 0.02;
      return 3600000 + g * 0.01;
    }
    if (g <= 30000000) return 5000000 + g * 0.07;
    if (g <= 45000000) return 5000000 + g * 0.07 - (g - 30000000) * 0.05;
    if (g <= 70000000) return 5000000 + g * 0.05;
    return 5000000 + g * 0.03;
  }

  function calcTax(taxBase) {
    if (taxBase <= 0) return 0;
    for (var i = 0; i < BRACKETS.length; i++) {
      if (taxBase <= BRACKETS[i].upTo) return taxBase * BRACKETS[i].rate - BRACKETS[i].ded;
    }
    return 0;
  }

  function earnedTaxCredit(tax, grossAnnual) {
    var c = tax <= 1300000 ? tax * 0.55 : 715000 + (tax - 1300000) * 0.3;
    var cap;
    if (grossAnnual <= 33000000) cap = 740000;
    else if (grossAnnual <= 70000000) cap = Math.max(660000, 740000 - (grossAnnual - 33000000) * 0.008);
    else if (grossAnnual <= 120000000) cap = Math.max(500000, 660000 - (grossAnnual - 70000000) * 0.5);
    else cap = Math.max(200000, 500000 - (grossAnnual - 120000000) * 0.5);
    return Math.min(c, cap);
  }

  function childCreditMonthly(children) {
    var n = Math.max(0, Math.floor(children));
    if (n <= 0) return 0;
    if (n === 1) return 20830;
    if (n === 2) return 45830;
    return 45830 + (n - 2) * 33330;
  }

  function calculate() {
    var salaryMan = Math.max(0, val('in-salary', 4200)); // 만 원
    var salary = salaryMan * 10000;
    var nonTax = Math.max(0, val('in-nontax', 200000));
    var family = Math.min(11, Math.max(1, Math.floor(val('in-family', 1))));
    var children = Math.max(0, Math.floor(val('in-children', 0)));
    var ratePct = val('in-withhold', 100);

    var monthlyGross = salary / 12;
    var monthlyTaxable = Math.max(0, monthlyGross - nonTax);

    var pensionBase = Math.min(RATE.pensionMax, Math.max(RATE.pensionMin, Math.floor(monthlyTaxable / 1000) * 1000));
    var pension = floor10(pensionBase * RATE.pension / 100);
    var health = floor10(monthlyTaxable * RATE.health / 100);
    var ltc = floor10(health * RATE.ltcOfHealth / 100);
    var employment = floor10(monthlyTaxable * RATE.employment / 100);

    var annualTaxable = monthlyTaxable * 12;
    var earned = earnedDeduction(annualTaxable);
    var basic = 1500000 * family;
    var pensionAnnual = pensionBase * 12 * RATE.pension / 100;
    var special = specialDeduction(annualTaxable, family);
    var taxBase = Math.max(0, annualTaxable - earned - basic - pensionAnnual - special);
    var grossTax = calcTax(taxBase);
    var credit = earnedTaxCredit(grossTax, annualTaxable);
    var annualNetTax = Math.max(0, grossTax - credit);

    var tableMonthly = Math.round(annualNetTax / 12);
    var afterChild = Math.max(0, tableMonthly - childCreditMonthly(children));
    var incomeTax = floor10(afterChild * ratePct / 100);
    if (incomeTax < 1000) incomeTax = 0;
    var localTax = floor10(incomeTax * 0.1);

    var totalDeduction = pension + health + ltc + employment + incomeTax + localTax;
    var netMonthly = monthlyGross - totalDeduction;

    return {
      salary: salary, nonTax: nonTax, family: family, children: children, ratePct: ratePct,
      monthlyGross: monthlyGross, monthlyTaxable: monthlyTaxable,
      pensionBase: pensionBase, pension: pension, health: health, ltc: ltc, employment: employment,
      incomeTax: incomeTax, localTax: localTax, totalDeduction: totalDeduction,
      netMonthly: netMonthly, netAnnual: netMonthly * 12,
      annualTaxable: annualTaxable, earned: earned, basic: basic, pensionAnnual: pensionAnnual, special: special,
      taxBase: taxBase, grossTax: grossTax, credit: credit, annualNetTax: annualNetTax
    };
  }

  function render() {
    var r = calculate();
    var k = $('takehome-kpis');
    if (k) {
      k.innerHTML = ''
        + '<div class="hub-kpi"><span class="k-label">월 실수령액</span><span class="k-value">' + won(r.netMonthly) + '</span><span class="k-sub">연 ' + won(r.netAnnual) + ' · 공제율 ' + (r.monthlyGross > 0 ? (r.totalDeduction / r.monthlyGross * 100).toFixed(1) : '0') + '%</span></div>'
        + '<div class="hub-kpi"><span class="k-label">4대보험 (근로자 부담)</span><span class="k-value">' + won(r.pension + r.health + r.ltc + r.employment) + '</span><span class="k-sub">연 ' + won((r.pension + r.health + r.ltc + r.employment) * 12) + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">소득세 + 지방소득세</span><span class="k-value">' + won(r.incomeTax + r.localTax) + '</span><span class="k-sub">연 ' + won((r.incomeTax + r.localTax) * 12) + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">월 공제 합계</span><span class="k-value">' + won(r.totalDeduction) + '</span><span class="k-sub">세전 월급 ' + won(r.monthlyGross) + '</span></div>';
    }

    var tb = $('takehome-rows');
    if (tb) {
      var row = function (label, amount, note) {
        return '<tr><td>' + label + '</td><td class="num">' + (amount >= 0 ? '−' : '+') + fmt(Math.abs(amount)) + '원</td><td>' + note + '</td></tr>';
      };
      tb.innerHTML = ''
        + '<tr><td>월 급여 (세전)</td><td class="num">' + fmt(r.monthlyGross) + '원</td><td>연봉 ' + fmt(r.salary) + '원 ÷ 12</td></tr>'
        + '<tr><td>비과세 (식대 등)</td><td class="num">' + fmt(r.nonTax) + '원</td><td>과세 대상 월 급여 ' + fmt(r.monthlyTaxable) + '원</td></tr>'
        + row('국민연금 (4.75%)', r.pension, '기준소득월액 ' + fmt(r.pensionBase) + '원 × 4.75% (상한 659만 원)')
        + row('건강보험 (3.595%)', r.health, '월 과세 급여 × 7.19%의 절반')
        + row('장기요양보험', r.ltc, '건강보험료 × 13.14% (보험료율 0.9448%)')
        + row('고용보험 (0.9%)', r.employment, '실업급여 보험료 1.8%의 절반')
        + row('근로소득세', r.incomeTax, '간이세액표 산식 · 공제대상가족 ' + r.family + '명 · 자녀 ' + r.children + '명 · 원천징수 ' + r.ratePct + '%')
        + row('지방소득세 (10%)', r.localTax, '소득세 × 10%')
        + '<tr><td><strong>월 실수령액</strong></td><td class="num"><strong>' + fmt(r.netMonthly) + '원</strong></td><td>연 ' + fmt(r.netAnnual) + '원</td></tr>';
    }

    var sum = $('takehome-summary');
    if (sum) {
      sum.innerHTML = '연봉 <strong>' + fmt(r.salary) + '원</strong>, 비과세 월 <strong>' + fmt(r.nonTax) + '원</strong>, 공제대상가족 <strong>' + r.family + '명</strong>(8~20세 자녀 ' + r.children + '명) 기준 월 실수령액은 <strong>' + fmt(r.netMonthly) + '원</strong>, 연 <strong>' + fmt(r.netAnnual) + '원</strong>입니다. 과세표준 추정 ' + fmt(r.taxBase) + '원, 산출세액 ' + fmt(r.grossTax) + '원 − 근로소득세액공제 ' + fmt(r.credit) + '원.';
    }

    var annual = $('takehome-annual');
    if (annual) {
      annual.innerHTML = ''
        + '<div><dt>과세 대상 연 급여</dt><dd>' + fmt(r.annualTaxable) + '원</dd></div>'
        + '<div><dt>근로소득공제</dt><dd>' + fmt(r.earned) + '원</dd></div>'
        + '<div><dt>기본공제 (' + r.family + '명 × 150만 원)</dt><dd>' + fmt(r.basic) + '원</dd></div>'
        + '<div><dt>연금보험료공제</dt><dd>' + fmt(r.pensionAnnual) + '원</dd></div>'
        + '<div><dt>특별소득·세액공제 일부</dt><dd>' + fmt(r.special) + '원</dd></div>'
        + '<div><dt>과세표준(추정)</dt><dd>' + fmt(r.taxBase) + '원</dd></div>'
        + '<div><dt>산출세액</dt><dd>' + fmt(r.grossTax) + '원</dd></div>'
        + '<div><dt>근로소득세액공제</dt><dd>' + fmt(r.credit) + '원</dd></div>'
        + '<div class="total"><dt>연간 소득세(원천징수 기준)</dt><dd>' + fmt(r.annualNetTax) + '원</dd></div>';
    }
  }

  function init() {
    ['in-salary', 'in-nontax', 'in-family', 'in-children', 'in-withhold'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });

    var presets = document.querySelectorAll('[data-salary-preset]');
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        var v = b.getAttribute('data-salary-preset');
        var sal = $('in-salary'); if (sal) sal.value = v;
        for (var j = 0; j < presets.length; j++) presets[j].setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true');
        render();
      });
    }

    /* 연봉별 월 실수령액 표 (정적 표를 계산기와 같은 산식으로 채움) */
    var tableBody = $('salary-table-body');
    if (tableBody) {
      var salaries = [3000, 4000, 5000, 6000, 7000, 8000, 10000];
      var rowsHtml = '';
      salaries.forEach(function (s) {
        var setVal = function (id, v) { var el = $(id); if (el) el.value = v; };
        var prev = { salary: $('in-salary') ? $('in-salary').value : 4200, nontax: $('in-nontax') ? $('in-nontax').value : 200000, family: $('in-family') ? $('in-family').value : 1, children: $('in-children') ? $('in-children').value : 0, withhold: $('in-withhold') ? $('in-withhold').value : 100 };
        setVal('in-salary', s); setVal('in-nontax', 200000); setVal('in-family', 1); setVal('in-children', 0); setVal('in-withhold', 100);
        var r = calculate();
        var ins = r.pension + r.health + r.ltc + r.employment;
        var tax = r.incomeTax + r.localTax;
        rowsHtml += '<tr><th scope="row">' + fmt(s) + '만 원</th><td class="num">' + fmt(ins) + '원</td><td class="num">' + fmt(tax) + '원</td><td class="num"><strong>' + fmt(r.netMonthly) + '원</strong></td><td class="num">' + fmt(s * 10000) + '원</td></tr>';
        setVal('in-salary', prev.salary); setVal('in-nontax', prev.nontax); setVal('in-family', prev.family); setVal('in-children', prev.children); setVal('in-withhold', prev.withhold);
      });
      tableBody.innerHTML = rowsHtml;
    }

    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
