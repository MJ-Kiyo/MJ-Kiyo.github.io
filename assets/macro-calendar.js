/* FOMC · PCE · 옵션 만기 매크로 캘린더 — 실시간 카운트다운
   일정은 2026-12-28 브리핑과 미국 공식 일정(동부시간 → 한국시간 환산) 기준.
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
      ko: { title: '데리비트 비트코인 옵션 만기 (08:00 UTC) (정산 완료)', desc: '결과: 비트코인 정산가 4만 9,697.15달러, 이더리움 1,572.20달러. 약 100억 달러(19만 5,000 BTC 안팎)가 만기됐고, 정산가는 5만 달러 행사가보다 302.85달러 낮아 5만 달러 이상 콜은 모두 무가치가 됐습니다. 맥스 페인(Max Pain) 6만 달러와는 1만 303달러 차이. 5만 달러 풋 4,667 BTC에는 비트코인당 302.85달러(약 140만 달러)가 지급됐습니다.' },
      en: { title: 'Deribit bitcoin options expiry (08:00 UTC) (settled)', desc: 'Result: bitcoin settled at $49,697.15 and ether at $1,572.20. About $10 billion (roughly 195,000 BTC) expired: $302.85 below the $50,000 strike, so every call at or above $50,000 expired worthless, and $10,303 below the $60,000 max pain. 4,667 BTC of $50,000 puts paid $302.85 per bitcoin (about $1.4 million).' }
    },
    {
      id: 'hezbollah', at: '2026-12-27T06:00:00+09:00', cat: 'geopolitics', imp: 'medium',
      ko: { title: '이스라엘, 베이루트 남쪽에서 헤즈볼라 참모총장 빌랄 아부 이사 타격 (지난 사건)', desc: '12월 26일(현지시간) 도하트 알호스 공습. 6월 휴전 이후 베이루트 근교 첫 타격이자 새 아이젠코트 내각 이후 최대입니다. 이후 호르무즈해협에서 유조선 피격이 이어졌고(UKMTO 12월 27일 19:02 GMT 카사브 북동쪽 18해리), 이란은 유조선 4척이 기뢰에 닿았다고 주장했지만 기뢰 피격은 확인되지 않았습니다.' },
      en: { title: 'Israel strikes Hezbollah chief of staff Bilal Abu Issa south of Beirut (past event)', desc: 'Dohat al-Hoss strike on Dec 26 local time — the first near Beirut since the June ceasefire and the largest under PM Eisenkot. Tanker strikes near the Strait of Hormuz followed (UKMTO, 19:02 GMT Dec 27, 18 nm northeast of Khasab); Iran claimed four tankers hit naval mines, but no mine strike has been confirmed.' }
    },
    {
      id: 'hormuz-dec28', at: '2026-12-28T04:02:00+09:00', cat: 'geopolitics', imp: 'medium',
      ko: { title: '호르무즈 유조선 또 피격 · 트럼프 칩 수출통제법 서명 거부', desc: 'UKMTO는 12월 27일 19:02 GMT(한국시간 12월 28일 04:02) 오만 카사브 북동쪽 18해리에서 유조선 1척이 미상 발사체에 맞았다고 밝혔습니다. 같은 날 트럼프 대통령은 수출통제현대화법에 서명하지 않겠다면서 거부권도 쓰지 않겠다고 해 1월 1일 자동 발효가 확정됐습니다. 미국의 이란 직접 대화 제안에는 이란 응답이 없고, 후티는 제다·리야드 발전소 공격을 주장했습니다.' },
      en: { title: 'Another tanker hit near Hormuz · Trump refuses to sign chip export bill', desc: 'UKMTO reported a tanker struck by an unknown projectile at 19:02 GMT on Dec 27 (04:02 KST Dec 28), 18 nm northeast of Khasab, Oman. The same day Trump said he would not sign the Export Controls Modernization Act but would not veto it, so it becomes law on Jan 1. Iran has not replied to the US direct-talks letter, and Houthis claimed attacks on Jeddah and Riyadh power stations.' }
    },
    {
      id: 'reopen', at: '2026-12-28T09:00:00+09:00', cat: 'market', imp: 'high',
      ko: { title: '미·한 증시 재개 · 코스피 배당기준일', desc: '12월 28일(월) 미국과 한국 증시가 재개장하고 코스피 배당기준일입니다. 주말 사이 트럼프 대통령의 칩 수출통제법 서명 거부(1월 1일 자동 발효), 호르무즈 유조선 피격, SK하이닉스 HBM4E 양산·딥시크 화웨이 칩 뉴스가 나왔습니다. 같은 날 미 11월 상품수지·소매·도매재고(8:30 ET), 12월 댈러스 연은 제조업지수, 2년(690억 달러)·5년(700억 달러) 국채 입찰, 연준 H.4.1(한국시간 12월 29일 06:30)이 나오고, 코인(COIN) 주가의 익스플로잇 첫 반응도 나옵니다.' },
      en: { title: 'US and Korean markets reopen · KOSPI dividend record date', desc: 'US and Korean markets reopen on Monday, Dec 28, the KOSPI dividend record date. Over the weekend Trump declined to sign the chip export bill (law Jan 1), a tanker was hit near Hormuz, and SK hynix started HBM4E mass production as DeepSeek turned to Huawei chips. The same day brings the November goods trade balance and retail and wholesale inventories (08:30 ET), the December Dallas Fed index, $69 billion of 2-year and $70 billion of 5-year auctions and the Fed H.4.1 (06:30 KST Dec 29), plus COIN\'s first session to react to the exploit.' }
    },
    {
      id: 'data-dec28', at: '2026-12-28T22:30:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 11월 상품수지 속보치·소매·도매재고 · 12월 댈러스 연은 제조업지수', desc: '현지 12월 28일 08:30 ET. 2년물 690억 달러·5년물 700억 달러 국채 입찰과 연준 H.4.1(한국시간 12월 29일 06:30)도 같은 날 나옵니다.' },
      en: { title: 'US November advance goods trade balance, retail and wholesale inventories & December Dallas Fed', desc: '08:30 ET Dec 28. $69 billion of 2-year and $70 billion of 5-year Treasury auctions and the Fed H.4.1 (06:30 KST Dec 29) follow the same day.' }
    },
    {
      id: 'exdiv', at: '2026-12-29T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '코스피 배당락일', desc: '코스피 배당락일. 이어 미국 10월 케이스-쉴러 주택가격지수(한국시간 12월 30일 00:00)와 7년 국채 입찰이 나옵니다. 12월 컨퍼런스보드 소비자신뢰지수는 이미 12월 22일 92.2로 발표됐습니다.' },
      en: { title: 'KOSPI ex-dividend date', desc: 'KOSPI ex-dividend date. The same US session brings the October Case-Shiller home price index (00:00 KST Dec 30) and a 7-year Treasury auction. The December Conference Board consumer confidence reading was already released on Dec 22 at 92.2.' }
    },
    {
      id: 'data-dec29', at: '2026-12-30T00:00:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 10월 케이스-쉴러 주택가격 · 7년 국채 입찰', desc: '현지 12월 29일 발표. 케이스-쉴러 20개 도시(예상 전년 대비 +2.4%, 직전 +2.6%)와 FHFA 주택가격, 7년물 440억 달러 입찰. 12월 소비자신뢰지수는 12월 22일 92.2로 이미 발표됐습니다.' },
      en: { title: 'US October Case-Shiller & 7-year auction', desc: 'Released Dec 29 (US): October Case-Shiller 20-city (+2.4% y/y expected vs +2.6% prior), FHFA house prices and a $44 billion 7-year auction. December consumer confidence was already released on Dec 22 at 92.2.' }
    },
    {
      id: 'chicago-pmi', at: '2026-12-30T23:45:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 12월 시카고 PMI', desc: '현지 12월 30일 09:45 ET. 11월 57.4에 이어 제조업 체감 지표입니다.' },
      en: { title: 'US December Chicago PMI', desc: '9:45 am ET Dec 30, following November\'s 57.4.' }
    },
    {
      id: 'kr-close', at: '2026-12-30T15:30:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '2026년 한국 증시 마지막 거래일 (연말 폐장)', desc: '코스피·코스닥 2026년 최종 매매거래일로 15:30 장을 마칩니다. 12월 31일은 연말 휴장일이며 결제일에서도 제외됩니다.' },
      en: { title: 'Final Korean trading day of 2026', desc: 'KOSPI and KOSDAQ close the 2026 book at 15:30. Dec 31 is a year-end market holiday and is excluded from settlement.' }
    },
    {
      id: 'kr-holiday', at: '2026-12-31T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '한국 증시 연말 휴장 · 2027년 첫 장은 1월 4일 10시', desc: '12월 31일은 휴장이며 결제일도 아닙니다. 2027년 첫 거래일인 1월 4일(월)은 개장식 때문에 정규장이 오전 10시에 열립니다(1시간 순연).' },
      en: { title: 'Korean market year-end holiday · first 2027 session Jan 4 at 10:00', desc: 'Dec 31 is a market holiday and not a settlement day. On Jan 4, the first session of 2027, the regular market opens at 10:00 due to the opening ceremony.' }
    },
    {
      id: 'fomc-minutes', at: '2026-12-31T04:00:00+09:00', cat: 'fomc', imp: 'high',
      ko: { title: '12월 8~9일 FOMC 의사록 (현지 12월 30일 14:00 ET)', desc: '한국시간 12월 31일 04:00 공개. 1월 27일 25bp 인상 확률이 86%인 가운데, 2027년 인상 경로와 12월 인상 배경에 대한 위원들 발언이 담깁니다.' },
      en: { title: 'FOMC minutes for Dec 8–9 (2:00 pm ET Dec 30)', desc: 'Released 04:00 KST Dec 31. With January hike odds at 86%, the minutes show how far the committee leans toward more hikes in 2027.' }
    },
    {
      id: 'china-pmi', at: '2026-12-31T10:30:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '중국 12월 제조업·비제조업 PMI', desc: '베이징 시간 12월 31일 09:30(한국시간 10:30) 발표. 미국 칩 수출통제법의 1월 1일 발효를 앞둔 중국 경기 지표입니다.' },
      en: { title: 'China December manufacturing and non-manufacturing PMI', desc: 'Released 09:30 Beijing time (10:30 KST) on Dec 31, ahead of the US chip bill taking effect Jan 1.' }
    },
    {
      id: 'claims-dec31', at: '2026-12-31T22:30:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '미 주간 신규 실업수당 청구 (12월 26일까지 한 주)', desc: '예상 18만 5,000명(전주 18만 1,000명).' },
      en: { title: 'US weekly jobless claims (week to Dec 26)', desc: '185,000 expected (181,000 prior).' }
    },
    {
      id: 'chipbill', at: '2027-01-01T09:00:00+09:00', cat: 'geopolitics', imp: 'medium',
      ko: { title: '뉴욕증시 신정 휴장 · 칩 수출통제법, 서명 없이 자동 발효', desc: '현지 1월 1일. 트럼프 대통령이 12월 27일 서명하지 않겠다고 밝혔지만 거부권도 쓰지 않아, 12월 21일 송부된 수출통제현대화법이 일요일을 제외한 10일 뒤인 1월 1일 서명 없이 발효됩니다(상원 만장일치·하원 331-0). 중국은 반제를 경고했고, 삼성전자·SK하이닉스 중국 공장 연간 라이선스는 12월 31일 만료됩니다.' },
      en: { title: 'NYSE closed for New Year · chip export bill becomes law without a signature', desc: 'Jan 1 (US). Trump said on Dec 27 he would not sign the Export Controls Modernization Act but would not veto it, so the bill sent to him on Dec 21 becomes law automatically on Jan 1, ten days excluding Sundays after presentment (Senate unanimous, House 331–0). China has warned of countermeasures; Samsung and SK hynix China licences expire Dec 31.' }
    },
    {
      id: 'santa', at: '2027-01-05T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '산타클로스 랠리 구간 종료', desc: '12월 마지막 5거래일과 1월 첫 2거래일(1월 5일까지) 구간이 끝납니다. 이날 미 12월 ISM 제조업지수도 나옵니다.' },
      en: { title: 'Santa Claus rally window ends', desc: 'The last five trading days of December and the first two of January end with the Jan 5 session, which also brings the December ISM manufacturing index.' }
    },
    {
      id: 'ism', at: '2027-01-06T00:00:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '미 12월 ISM 제조업지수 (현지 1월 5일 10:00 ET)', desc: '산타클로스 랠리 구간이 끝나는 1월 5일(현지) 발표됩니다.' },
      en: { title: 'US December ISM manufacturing (10:00 am ET Jan 5)', desc: 'Released Jan 5 (US), the day the Santa Claus rally window ends.' }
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
