/* 건강보험 피부양자 자격·소득·재산 탈락 체크기
   기준: 국민건강보험법 시행규칙 별표 1의2(소득·재산 요건), 공단 안내(2026 확인).
   금액 단위는 만 원. */
(function () {
  'use strict';

  var LIMITS = {
    totalIncome: 2000,      // 연간 합산소득 2,000만 원
    bizNoReg: 500,          // 사업자등록 없을 때 사업소득 500만 원까지 인정
    propertyLow: 54000,     // 재산세 과세표준 5.4억 원
    propertyHigh: 90000,    // 9억 원
    propertyMidIncome: 1000,// 5.4억 초과~9억 이하 구간의 소득 기준 1,000만 원
    financialExempt: 1000   // 이자·배당은 1,000만 원 이하이면 합산에서 제외
  };

  function $(id) { return document.getElementById(id); }
  function val(id, def) { var el = $(id); var v = el ? Number(el.value) : NaN; return isFinite(v) ? v : def; }
  function fmt(v, d) {
    if (!isFinite(v)) return '—';
    return new Intl.NumberFormat('ko-KR', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }).format(v);
  }
  function man(v) { return fmt(Math.round(v)) + '만 원'; }
  function pct(v) { return (v >= 0 ? '여유 ' + man(v) : '초과 ' + man(-v)); }

  function evaluate() {
    var bizReg = $('in-biz-reg') ? $('in-biz-reg').value : 'no';
    var bizIncome = Math.max(0, val('in-biz-income', 0));
    var rental = !!( $('chk-rental') && $('chk-rental').checked );
    var financial = Math.max(0, val('in-financial', 0));
    var other = Math.max(0, val('in-other', 0));
    var property = Math.max(0, val('in-property', 0));

    var financialCounted = financial > LIMITS.financialExempt ? financial : 0;
    var total = other + bizIncome + financialCounted;
    var totalConservative = other + bizIncome + financial;

    var fails = [];
    var notes = [];

    /* 1) 소득 요건 */
    if (total > LIMITS.totalIncome) {
      fails.push('합산소득이 연 ' + man(total) + '로 기준(2,000만 원)을 ' + man(total - LIMITS.totalIncome) + ' 넘습니다.');
    } else if (totalConservative > LIMITS.totalIncome) {
      fails.push('이자·배당 1,000만 원 초과분을 모두 합산하면 연 ' + man(totalConservative) + '로 2,000만 원을 넘습니다(공단 판정에 따라 불리하게 계산될 수 있음).');
    }
    if (financial > 0 && financial <= LIMITS.financialExempt) {
      notes.push('이자·배당 ' + man(financial) + '은 연 1,000만 원 이하라 합산소득에서 제외해 계산했습니다(시행규칙 제44조 단서).');
    }

    /* 2) 사업소득 요건 */
    if (rental) {
      fails.push('주택임대소득이 있으면 사업자등록 여부와 관계없이 피부양자에서 제외됩니다.');
    }
    if (bizReg === 'yes') {
      if (bizIncome > 0) {
        fails.push('사업자등록이 있고 사업소득이 ' + man(bizIncome) + ' 있습니다. 금액과 관계없이 사업소득 요건에서 탈락합니다.');
      } else {
        notes.push('사업자등록이 있어도 그해 사업소득이 0원이면 사업소득 요건 자체는 충족합니다. 다만 다음 해 11월 국세청 확정 소득으로 정산하므로 0원 유지를 확인해야 합니다.');
      }
    } else if (bizIncome > LIMITS.bizNoReg) {
      fails.push('사업자등록이 없어도 사업소득이 연 ' + man(bizIncome) + '로 500만 원을 넘으면 탈락합니다.');
    } else if (bizIncome > 0) {
      notes.push('사업자등록이 없고 사업소득 ' + man(bizIncome) + '은 500만 원 이하라 사업소득이 없는 것으로 봅니다(주택임대소득 제외).');
    }

    /* 3) 재산 요건 */
    var propBand = 'low';
    if (property > LIMITS.propertyHigh) {
      propBand = 'over';
      fails.push('재산세 과세표준 합계가 ' + man(property) + '로 9억 원을 넘습니다. 소득과 무관하게 재산 요건에서 탈락합니다.');
    } else if (property > LIMITS.propertyLow) {
      propBand = 'mid';
      if (total > LIMITS.propertyMidIncome) {
        fails.push('재산세 과세표준이 5.4억 원 초과~9억 원 이하 구간이라 연 소득 1,000만 원 이하가 필요합니다. 현재 합산소득 ' + man(total) + '으로 기준을 넘습니다.');
      } else {
        notes.push('재산세 과세표준 ' + man(property) + '은 5.4억 원 초과~9억 원 이하 구간입니다. 연 소득 1,000만 원 이하 조건을 충족합니다.');
      }
    } else {
      notes.push('재산세 과세표준 ' + man(property) + '은 5.4억 원 이하입니다.');
    }

    return { ok: fails.length === 0, fails: fails, notes: notes, total: total, totalConservative: totalConservative, financialCounted: financialCounted, property: property, propBand: propBand, financial: financial, other: other, bizIncome: bizIncome, bizReg: bizReg };
  }

  function render() {
    var r = evaluate();
    var out = $('nhis-result');
    if (out) {
      var badge = r.ok
        ? '<span class="hub-pill" data-state="live">자격 유지 가능</span>'
        : '<span class="hub-pill" data-state="snapshot">탈락 요건 해당</span>';
      var html = '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px">' + badge
        + '<strong style="font-family:var(--font-serif);font-size:1.3rem;font-weight:500">' + (r.ok ? '현재 입력값 기준으로는 피부양자 요건을 충족합니다' : '현재 입력값 기준으로는 피부양자 자격을 유지하기 어렵습니다') + '</strong></div>';
      if (r.fails.length) {
        html += '<ul class="t-steps" style="margin-top:12px">' + r.fails.map(function (f) { return '<li>' + f + '</li>'; }).join('') + '</ul>';
      }
      if (r.notes.length) {
        html += '<div class="t-note" style="margin-top:12px"><p>' + r.notes.join(' ') + '</p></div>';
      }
      out.innerHTML = html;
    }

    var k = $('nhis-kpis');
    if (k) {
      var bandLabel = r.propBand === 'low' ? '5.4억 이하' : (r.propBand === 'mid' ? '5.4억 초과~9억 이하' : '9억 초과');
      var propLimit = r.propBand === 'low' ? 2000 : (r.propBand === 'mid' ? 1000 : 0);
      var incomeHeadroom = r.propBand === 'mid' ? Math.min(2000, 1000) - r.total : 2000 - r.total;
      var propHeadroom = (r.propBand === 'over') ? 0 : (90000 - r.property);
      k.innerHTML = ''
        + '<div class="hub-kpi"><span class="k-label">합산소득</span><span class="k-value ' + (r.total > 2000 ? 'pos' : '') + '">' + man(r.total) + '</span><span class="k-sub">' + (r.financialCounted === 0 && r.financial > 0 ? '이자·배당 ' + man(r.financial) + ' 제외 기준' : '기준 2,000만 원') + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">' + (r.propBand === 'mid' ? '소득 기준(1,000만) 대비' : '소득 여유') + '</span><span class="k-value">' + pct(incomeHeadroom) + '</span><span class="k-sub">' + (r.propBand === 'mid' ? '재산 중간 구간: 연 소득 1,000만 원 이하' : '합산소득 기준 2,000만 원') + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">재산세 과세표준</span><span class="k-value">' + man(r.property) + '</span><span class="k-sub">' + bandLabel + ' · 9억까지 ' + man(Math.max(0, propHeadroom)) + '</span></div>'
        + '<div class="hub-kpi"><span class="k-label">소득 기준 한도</span><span class="k-value">' + man(propLimit || 0) + '</span><span class="k-sub">' + (r.propBand === 'over' ? '재산 초과로 한도 없음' : (r.propBand === 'mid' ? '재산 5.4억 초과 구간 적용' : '재산 5.4억 이하 구간 적용')) + '</span></div>';
    }
  }

  function init() {
    ['in-biz-reg', 'in-biz-income', 'in-financial', 'in-other', 'in-property'].forEach(function (id) {
      var el = $(id);
      if (el) { el.addEventListener('input', render); el.addEventListener('change', render); }
    });
    var rental = $('chk-rental');
    if (rental) rental.addEventListener('change', render);

    var btn = $('btn-property-calc');
    if (btn) btn.addEventListener('click', function () {
      var official = Math.max(0, val('in-official', 0));
      var share = Math.max(0, val('in-share', 100));
      var ratio = Math.max(0, val('in-ratio', 45));
      var taxBase = official * (share / 100) * (ratio / 100);
      var target = $('in-property');
      if (target) target.value = Math.round(taxBase);
      render();
    });

    var presets = document.querySelectorAll('[data-nhis-preset]');
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener('click', function (ev) {
        var b = ev.currentTarget;
        var p = b.getAttribute('data-nhis-preset');
        var set = function (id, v) { var el = $(id); if (el) el.value = v; };
        if (p === 'safe') {
          set('in-biz-reg', 'no'); set('in-biz-income', 0); set('in-financial', 800); set('in-other', 600); set('in-property', 14175);
          if ($('chk-rental')) $('chk-rental').checked = false;
        } else if (p === 'biz') {
          set('in-biz-reg', 'yes'); set('in-biz-income', 50); set('in-financial', 200); set('in-other', 0); set('in-property', 14175);
          if ($('chk-rental')) $('chk-rental').checked = false;
        } else if (p === 'mid') {
          set('in-biz-reg', 'no'); set('in-biz-income', 0); set('in-financial', 400); set('in-other', 900); set('in-property', 62000);
          if ($('chk-rental')) $('chk-rental').checked = false;
        } else if (p === 'over') {
          set('in-biz-reg', 'no'); set('in-biz-income', 0); set('in-financial', 400); set('in-other', 800); set('in-property', 95000);
          if ($('chk-rental')) $('chk-rental').checked = false;
        }
        for (var j = 0; j < presets.length; j++) presets[j].setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-pressed', 'true');
        render();
      });
    }
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
