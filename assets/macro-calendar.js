/* FOMC · PCE · 옵션 만기 매크로 캘린더 — 실시간 카운트다운
   일정은 2026-12-25 브리핑과 미국 공식 일정(동부시간 → 한국시간 환산) 기준.
   새 일정이 확정되면 아래 EVENTS 배열에 추가하면 두 언어 페이지에 함께 반영됩니다. */
(function () {
  'use strict';

  var LANG = (document.documentElement.lang || 'ko').toLowerCase().indexOf('en') === 0 ? 'en' : 'ko';
  var I = window.MACRO_I18N || {};
  function T(k, fb) { return (I[k] !== undefined ? I[k] : fb); }

  var EVENTS = [
    {
      id: 'confidence', at: '2026-12-22T23:00:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '미 12월 소비자신뢰지수 · 리치먼드 연은 제조업지수', desc: '컨퍼런스보드 소비자신뢰지수(11월 103.3)와 1년 기대인플레이션(5.7%), 리치먼드 연은 지수. 크리스마스 전 마지막 소비 심리 지표입니다.' },
      en: { title: 'US December consumer confidence & Richmond Fed', desc: 'Conference Board consumer confidence (103.3 in November), 1-year inflation expectations (5.7%) and the Richmond Fed manufacturing index.' }
    },
    {
      id: 'geopolitics', at: '2026-12-23T07:00:00+09:00', cat: 'geopolitics', imp: 'medium',
      ko: { title: '트럼프–아이젠코트 첫 대면 회담 (마러라고)', desc: '12월 22일 17시(동부시간, 한국시간 23일 07시) 플로리다 마러라고. 이란 핵·호르무즈 해협이 최우선 의제로, 유가와 달러에 직접 영향을 줄 수 있습니다.' },
      en: { title: 'Trump–Eisenkot first face-to-face meeting (Mar-a-Lago)', desc: '5:00 pm ET on Dec 22 (07:00 KST Dec 23). Iran and the Strait of Hormuz top the agenda, a direct input for crude and the dollar.' }
    },
    {
      id: 'pce', at: '2026-12-23T22:30:00+09:00', cat: 'inflation', imp: 'high',
      ko: { title: '미 11월 PCE 물가 · 3분기 GDP 확정치 · 내구재 주문 (발표 완료)', desc: '결과: 근원 PCE +0.2% m/m·+3.4% y/y(2023년 11월 이후 최고), 헤드라인 +0.1%·+3.8%(예상 3.7% 상회). 3분기 GDP 확정치 +4.3% 유지, 내구재 주문 −1.6%(예상 −0.6~−0.8% 하회). 1월 27일 FOMC 25bp 인상 확률은 86%로 올랐고 10년물 5.02%·비트코인 −2.4%로 반응했습니다.' },
      en: { title: 'US November PCE, final Q3 GDP and durable goods (released)', desc: 'Result: core PCE +0.2% m/m and +3.4% y/y (highest since Nov 2023), headline +0.1% m/m and +3.8% y/y (vs 3.7% expected). Final Q3 GDP held at +4.3%; durable goods fell 1.6% (vs −0.6 to −0.8% expected). January hike odds rose to 86%, the 10-year hit 5.02% and bitcoin fell 2.4%.' }
    },
    {
      id: 'newhome', at: '2026-12-24T00:00:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 11월 신규 주택판매 (발표 완료)', desc: '결과: 56만 2,000채로 −11.1%, 2022년 9월 이후 최저(예상 65만 채). 고금리가 주택 수요를 눌렀습니다.' },
      en: { title: 'US November new home sales (released)', desc: 'Result: 562,000, down 11.1%, the lowest since Sep 2022 (650,000 expected). High rates are weighing on housing demand.' }
    },
    {
      id: 'eia', at: '2026-12-24T00:30:00+09:00', cat: 'energy', imp: 'low',
      ko: { title: 'EIA 원유 재고 (발표 완료)', desc: '결과: 원유 재고 +82만 8,000배럴(예상 −76만 4,000배럴)으로 예상 밖 증가. 유가는 WTI $81.29(−3.62%)·브렌트 $90.65(−3.46%)로 5일 상승을 마감했습니다.' },
      en: { title: 'EIA crude oil inventories (released)', desc: 'Result: crude stocks rose 828,000 barrels (vs a 764,000-barrel draw expected). WTI settled at $81.29 (−3.62%) and Brent at $90.65 (−3.46%), ending a five-day streak.' }
    },
    {
      id: 'claims', at: '2026-12-24T22:30:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '미 주간 실업수당 청구 (발표 완료)', desc: '결과: 12월 19일까지 한 주 신규 청구 18만 1,000명(전주와 같은 수준, 예상 19만 명). 4주 평균 18만 4,500명으로 1969년 6월 이후 최저, 연속 청구 165만 2,000명(−1만 9,000명, 2023년 2월 이후 최저)입니다. 다만 17개 주 이상 실업보험 포털이 사이버 공격을 받아 수치가 왜곡됐을 수 있습니다.' },
      en: { title: 'US weekly jobless claims (released)', desc: 'Result: initial claims for the week ended Dec 19 held at 181,000 (vs 190,000 expected), with a four-week average of 184,500, the lowest since June 1969, and continuing claims of 1.652 million (−19,000, lowest since Feb 2023). Cyberattacks on unemployment systems in at least 17 states may have distorted the data.' }
    },
    {
      id: 'earlyclose', at: '2026-12-25T03:00:00+09:00', cat: 'market', imp: 'medium',
      ko: { title: '뉴욕증시 조기 폐장 (13:00 ET) (완료)', desc: '완료: 12월 24일 다우 50,539.15(+0.86%), S&amp;P 500 7,430.93(+0.71%), 나스닥 25,187.15(+0.63%), SOX 9,743.25(−0.90%). 12월 25일은 미국과 한국 증시가 모두 휴장입니다.' },
      en: { title: 'NYSE early close (1:00 pm ET) (done)', desc: 'Done: on Dec 24 the Dow closed at 50,539.15 (+0.86%), the S&amp;P 500 at 7,430.93 (+0.71%), the Nasdaq at 25,187.15 (+0.63%) and SOX at 9,743.25 (−0.90%). US and Korean markets are closed on Dec 25.' }
    },
    {
      id: 'deribit', at: '2026-12-25T17:00:00+09:00', cat: 'crypto', imp: 'high',
      ko: { title: '데리비트 비트코인 옵션 만기 (08:00 UTC)', desc: '약 100억 달러(전체 BTC 옵션 미결제약정의 39.3~39.6%), 콜 12만 6,956 BTC·풋 7만 5,333 BTC로 풋·콜 0.59, 최대 통증 6만 달러(현재가보다 21.5% 높음). 최대 미결제약정도 6만 달러 행사가(5억 2,000만 달러)에 몰려 있습니다. 옵션 가격이 반영한 68% 범위는 4만 8,327~5만 489달러, 90% 범위는 4만 7,641~5만 1,216달러입니다. 이더리움 옵션 약 13억 달러도 같은 시각 만기됩니다.' },
      en: { title: 'Deribit bitcoin options expiry (08:00 UTC)', desc: 'About $10 billion, 39.3–39.6% of BTC options open interest: 126,956 BTC of calls vs 75,333 BTC of puts, put/call 0.59, max pain $60,000 (21.5% above spot). The largest open interest sits at the $60,000 strike ($520 million). Option prices imply a 68% range of $48,327–$50,489 and a 90% range of $47,641–$51,216. About $1.3 billion in ether options expires too.' }
    },
    {
      id: 'reopen', at: '2026-12-28T09:00:00+09:00', cat: 'market', imp: 'medium',
      ko: { title: '미·한 증시 재개 · 코스피 배당기준일', desc: '산타클로스 랠리 둘째 주가 시작됩니다. 12월 28일(월) 미국과 한국 증시가 정상 개장하고 코스피 배당기준일이기도 합니다. 미 연준 H.4.1 발표도 이날 나옵니다.' },
      en: { title: 'US and Korean markets reopen · KOSPI dividend record date', desc: 'The second week of the Santa Claus rally window opens. US and Korean markets trade normally on Monday, Dec 28, which is also the KOSPI dividend record date. The Fed H.4.1 balance sheet is due the same day.' }
    },
    {
      id: 'exdiv', at: '2026-12-29T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '코스피 배당락일', desc: '연말 배당 매수와 미래대응기금 기대가 빠지는 1월 초가 첫 번째 변수입니다.' },
      en: { title: 'KOSPI ex-dividend date', desc: 'Early January, when year-end dividend buying and Future Response Fund expectations fade, is the first variable to watch.' }
    },
    {
      id: 'santa', at: '2027-01-05T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '산타클로스 랠리 구간 종료', desc: '12월 마지막 5거래일과 1월 첫 2거래일(1월 5일까지) 구간이 끝납니다.' },
      en: { title: 'Santa Claus rally window ends', desc: 'The last five trading days of December and the first two of January end with the Jan 5 session.' }
    },
    {
      id: 'genius', at: '2027-01-18T00:00:00+09:00', cat: 'crypto', imp: 'medium',
      ko: { title: 'GENIUS Act 스테이블코인 규제 시행', desc: '미 재무부 최종 규칙이 시행됩니다. 발행사에 주(州) 규제 선택권을 열어 둔 구조입니다.' },
      en: { title: 'GENIUS Act stablecoin rules take effect', desc: 'The Treasury final rule takes effect, with a state-regulator option for issuers.' }
    },
    {
      id: 'fomc', at: '2027-01-28T04:00:00+09:00', cat: 'fomc', imp: 'high',
      ko: { title: 'FOMC 기준금리 결정 — 현지 1월 27일 14:00 ET', desc: '한국시간 1월 28일 04:00 발표, 04:30 기자회견. 현재 기준금리 4.00~4.25%(12월 9일 25bp 인상), 점도표는 2027년 두 차례 추가 인상을 시사. 선물시장은 25bp 인상 확률을 약 86%, 3월까지 누적 인상 확률을 96.5%로 봅니다.' },
      en: { title: 'FOMC rate decision — Jan 27, 2:00 pm ET', desc: 'Statement 04:00 KST Jan 28, press conference 04:30. Current target 4.00–4.25% after the Dec 9 hike; the dot plot points to two more hikes in 2027 and futures price about an 86% chance of a 25bp move and 96.5% cumulatively by March (roughly 4.76% by September).' }
    },
    {
      id: 'fomc-mar', at: '2027-03-18T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 3월 FOMC (잠정 일정)', desc: '연준이 공개한 2027년 회의 일정(3월 16~17일) 기준. 한국시간 3월 18일 04:00 발표 예정입니다.' },
      en: { title: 'March 2027 FOMC (tentative schedule)', desc: 'Based on the Fed\'s published 2027 calendar (Mar 16–17); statement expected 04:00 KST on Mar 18.' }
    },
    {
      id: 'fomc-apr', at: '2027-04-29T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 4월 FOMC (잠정 일정)', desc: '4월 27~28일 회의. 한국시간 4월 29일 04:00 발표 예정입니다.' },
      en: { title: 'April 2027 FOMC (tentative schedule)', desc: 'Apr 27–28 meeting; statement expected 04:00 KST on Apr 29.' }
    },
    {
      id: 'fomc-jun', at: '2027-06-17T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 6월 FOMC (잠정 일정)', desc: '6월 15~16일 회의. 점도표(SEP)가 함께 나오는 회의입니다.' },
      en: { title: 'June 2027 FOMC (tentative schedule)', desc: 'Jun 15–16 meeting, with the Summary of Economic Projections.' }
    },
    {
      id: 'fomc-jul', at: '2027-07-29T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 7월 FOMC (잠정 일정)', desc: '7월 27~28일 회의. 한국시간 7월 29일 04:00 발표 예정입니다.' },
      en: { title: 'July 2027 FOMC (tentative schedule)', desc: 'Jul 27–28 meeting; statement expected 04:00 KST on Jul 29.' }
    },
    {
      id: 'fomc-sep', at: '2027-09-16T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 9월 FOMC (잠정 일정)', desc: '9월 14~15일 회의. 점도표(SEP) 발표 회의입니다.' },
      en: { title: 'September 2027 FOMC (tentative schedule)', desc: 'Sep 14–15 meeting, with the Summary of Economic Projections.' }
    },
    {
      id: 'fomc-oct', at: '2027-10-28T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 10월 FOMC (잠정 일정)', desc: '10월 26~27일 회의. 한국시간 10월 28일 04:00 발표 예정입니다.' },
      en: { title: 'October 2027 FOMC (tentative schedule)', desc: 'Oct 26–27 meeting; statement expected 04:00 KST on Oct 28.' }
    },
    {
      id: 'fomc-dec', at: '2027-12-09T04:00:00+09:00', cat: 'fomc', imp: 'medium', tentative: true,
      ko: { title: '2027년 12월 FOMC (잠정 일정)', desc: '12월 7~8일 회의. 점도표(SEP) 발표 회의입니다.' },
      en: { title: 'December 2027 FOMC (tentative schedule)', desc: 'Dec 7–8 meeting, with the Summary of Economic Projections.' }
    }
  ];

  var CAT_LABEL = {
    ko: { inflation: '물가', fomc: '연준', crypto: '가상자산', data: '지표', market: '시장', energy: '에너지', geopolitics: '지정학' },
    en: { inflation: 'Inflation', fomc: 'Fed', crypto: 'Crypto', data: 'Data', market: 'Markets', energy: 'Energy', geopolitics: 'Geopolitics' }
  };
  var IMP_LABEL = {
    ko: { high: '최대 변수', medium: '중간', low: '참고' },
    en: { high: 'High impact', medium: 'Medium', low: 'Low' }
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(d) {
    var opt = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' };
    try {
      var parts = new Intl.DateTimeFormat(LANG === 'ko' ? 'ko-KR' : 'en-GB', opt).format(d);
      return parts + ' ' + T('kst', 'KST');
    } catch (e) {
      return d.toISOString();
    }
  }
  function fmtTime(d) {
    var opt = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Seoul' };
    try { return new Intl.DateTimeFormat(LANG === 'ko' ? 'ko-KR' : 'en-GB', opt).format(d); } catch (e) { return ''; }
  }

  function diffParts(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    return { d: d, h: h, m: m, s: s };
  }
  function clockText(ms) {
    var p = diffParts(ms);
    if (LANG === 'ko') return p.d + '일 ' + pad(p.h) + ':' + pad(p.m) + ':' + pad(p.s);
    return p.d + 'd ' + pad(p.h) + ':' + pad(p.m) + ':' + pad(p.s);
  }

  function build() {
    var wrap = document.getElementById('cd-list');
    if (!wrap) return;
    var now = new Date().getTime();
    var nextId = null;
    for (var i = 0; i < EVENTS.length; i++) {
      var t = new Date(EVENTS[i].at).getTime();
      if (t > now) { nextId = EVENTS[i].id; break; }
    }

    var html = '';
    for (var j = 0; j < EVENTS.length; j++) {
      var ev = EVENTS[j];
      var at = new Date(ev.at);
      var copy = ev[LANG] || ev.ko;
      var past = at.getTime() <= now;
      html += '<article class="cd-card' + (ev.id === nextId ? ' is-next' : '') + (past ? ' is-past' : '') + '" data-cd="' + ev.id + '" data-at="' + ev.at + '">'
        + '<div class="cd-top"><span class="cd-cat">' + (CAT_LABEL[LANG][ev.cat] || ev.cat) + (ev.tentative ? ' · ' + T('tentative', '잠정') : '') + '</span>'
        + '<span class="cd-imp" data-imp="' + ev.imp + '">' + (IMP_LABEL[LANG][ev.imp] || ev.imp) + '</span></div>'
        + '<p class="cd-time"><time datetime="' + ev.at + '">' + fmt(at) + '</time></p>'
        + '<h3 class="cd-title">' + copy.title + '</h3>'
        + '<p class="cd-desc">' + copy.desc + '</p>'
        + '<p class="cd-clock" data-clock="' + ev.id + '"></p>'
        + '</article>';
    }
    wrap.innerHTML = html;
    tick();
  }

  function tick() {
    var now = new Date().getTime();
    var cards = document.querySelectorAll('[data-cd]');
    for (var i = 0; i < cards.length; i++) {
      var el = cards[i];
      var at = new Date(el.getAttribute('data-at')).getTime();
      var clock = el.querySelector('[data-clock]');
      if (!clock) continue;
      var ms = at - now;
      if (ms > 0) {
        clock.innerHTML = '<span>' + clockText(ms) + '</span><span class="cd-state">' + (el.classList.contains('is-next') ? T('nextUp', '다음 일정') : T('until', '남은 시간')) + '</span>';
      } else {
        el.classList.add('is-past');
        clock.innerHTML = '<span>' + T('passed', '종료') + '</span><span class="cd-state">' + T('ago', '경과') + ' ' + clockText(now - at) + '</span>';
      }
    }
    var stamp = document.getElementById('cd-now');
    if (stamp) {
      var d = new Date();
      stamp.textContent = T('nowLabel', '현재 시각') + ': ' + d.toLocaleTimeString(LANG === 'ko' ? 'ko-KR' : 'en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'Asia/Seoul' }) + ' ' + T('kst', 'KST');
    }
  }

  function init() {
    build();
    setInterval(tick, 1000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
