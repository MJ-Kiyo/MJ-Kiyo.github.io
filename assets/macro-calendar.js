/* FOMC · PCE · 옵션 만기 매크로 캘린더 — 실시간 카운트다운
   일정은 2027-01-02 브리핑과 미국 공식 일정(동부시간 → 한국시간 환산) 기준.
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
      id: 'cuba-dec28', at: '2026-12-28T16:00:00+09:00', cat: 'geopolitics', imp: 'high',
      ko: { title: '미국, 쿠바 아바나 항 군사시설·해군 조선소 정밀 타격', desc: '12월 28일 미 동부시간 오전(한국시간 16시 무렵) 트럼프 대통령이 쿠바의 공격용 드론·미사일 프로그램을 겨냥한 정밀 타격을 발표했습니다. 미 남부사령부가 F-35로 아바나 항 군사시설과 해군 조선소를 타격했고 쿠바에서 1명이 다쳤으며 쿠바는 반박했습니다. 같은 날 뉴욕은 다우 50,481.92(−0.11%)·S&amp;P 500 7,418.97(−0.16%, 200일선 7,395 위)·나스닥 25,090.63(−0.38%)·SOX +0.84%(장중 −1.7%에서 반등)로 마감했고 VIX 15.44, 10년물 5.04%, 달러인덱스 106.43, WTI 79.89달러, 금 3,604.80달러였습니다.' },
      en: { title: 'US precision strike on Cuba: Havana port military facility and naval shipyard', desc: 'On the morning of Dec 28 (US Eastern), President Trump announced a precision strike to eliminate Cuba\'s offensive drone and missile programme. US Southern Command used F-35s to hit a military facility and naval shipyard at the Port of Havana; one person was injured and Cuba rejected the account. The same day the Dow closed at 50,481.92 (−0.11%), the S&amp;P 500 at 7,418.97 (−0.16%, above its 200-day at 7,395), the Nasdaq at 25,090.63 (−0.38%) and SOX +0.84% after a −1.7% start, with the VIX at 15.44, the 10-year at 5.04%, DXY 106.43, WTI $79.89 and gold $3,604.80.' }
    },
    {
      id: 'reopen', at: '2026-12-28T09:00:00+09:00', cat: 'market', imp: 'high',
      ko: { title: '미·한 증시 재개 · 코스피 배당기준일 (완료)', desc: '결과: 12월 28일 코스피 5,139.09(−2.05%, 개인 −2조 1,699억·기관 +1조 7,003억·외국인 +5,692억), 코스닥 737.70(+0.06%), 삼성전자 178,700원(−2.72%), SK하이닉스 1,134,000원(−3.74%), 원·달러 1,335.8원. 뉴욕은 다우 50,481.92(−0.11%)·S&amp;P 500 7,418.97(−0.16%)·나스닥 25,090.63(−0.38%).' },
      en: { title: 'US and Korean markets reopen · KOSPI dividend record date (done)', desc: 'Result: on Dec 28 KOSPI closed at 5,139.09 (−2.05%; individuals −2.17tn won, institutions +1.70tn, foreigners +569.2bn), KOSDAQ at 737.70 (+0.06%), Samsung Electronics at 178,700 won (−2.72%), SK hynix at 1,134,000 won (−3.74%) and USD/KRW at 1,335.8. In New York the Dow fell 0.11% to 50,481.92, the S&amp;P 500 0.16% to 7,418.97 and the Nasdaq 0.38% to 25,090.63.' }
    },
    {
      id: 'data-dec28', at: '2026-12-28T22:30:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 11월 상품수지·소매·도매재고 · 12월 댈러스 연은 제조업지수 (발표 완료)', desc: '결과: 11월 상품수지 적자 1,627억 달러로 역대 최대(예상 1,456억~1,458억 달러), 수입 3,736억 달러 사상 최대·수출 2,109억 달러(−3.0%), AI 자본재 수입 1,815억 달러(+76.9% y/y·상품수입의 48.6%). 도매재고 +0.2%, 소매재고 −0.1%. 댈러스 연은 제조업지수 20.2(예상 7.5). 2년물 690억 달러·5년물 700억 달러 국채 입찰은 부진했다는 평가.' },
      en: { title: 'US November goods trade balance, retail and wholesale inventories & December Dallas Fed (released)', desc: 'Result: the November goods trade deficit hit a record $162.7 billion (vs $145.6–145.8 billion expected) as imports rose to a record $373.6 billion and exports fell 3.0% to $210.9 billion; capital-goods imports were a record $181.5 billion (+76.9% y/y, 48.6% of goods imports). Wholesale inventories +0.2%, retail −0.1%, Dallas Fed 20.2 (vs 7.5 expected). The $69 billion 2-year and $70 billion 5-year auctions were described as weak.' }
    },
    {
      id: 'exdiv', at: '2026-12-29T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '코스피 배당락일 (완료)', desc: '결과: 12월 29일 코스피 5,238.44(+1.93%, 개인 +5,248억 순매수·외국인 −4,195억·기관 −918억), 코스닥 761.80(+3.27%), 원·달러 1,330.3원(−5.5원), 삼성전자 181,100원(+1.34%), SK하이닉스 1,157,000원(+2.03%). 이론 배당락 45~60포인트를 뛰어넘어 반등했습니다. 12월 30일 15:30 한국 폐장, 31일 휴장, 1월 4일 10:00 개장.' },
      en: { title: 'KOSPI ex-dividend date (done)', desc: 'Result: on Dec 29 KOSPI rose 1.93% to 5,238.44 (individuals +524.8bn won, foreigners −419.5bn, institutions −91.8bn), KOSDAQ jumped 3.27% to 761.80, USD/KRW fell 5.5 won to 1,330.3, Samsung Electronics added 1.34% to 181,100 won and SK hynix 2.03% to 1,157,000 won — a rebound that shrugged off the 45–60 point theoretical drag. Korea closes 2026 at 15:30 KST on Dec 30, is shut Dec 31 and reopens Jan 4 at 10:00.' }
    },
    {
      id: 'case-shiller', at: '2026-12-29T23:00:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 10월 케이스-쉴러·FHFA 주택가격 (발표 완료)', desc: '결과: 케이스-쉴러 전국 +1.9% y/y(전월 +2.1%), 20개 도시 +2.4%(전월 +2.6%), 10개 도시 +3.4%. 계절 조정 전월 대비 전국 +0.1%, 조정 전 −0.4%. 시카고 +6.5%·뉴욕 +5.3%·마이애미 +4.7%, 시애틀 −2.8%. 실질 기준 17개월 연속 하락, 10월 말 30년 모기지 7.2%. FHFA는 전월 대비 −0.6%, 전년 대비 +1.5%(9월 +0.1%로 상향).' },
      en: { title: 'US October Case-Shiller and FHFA house prices (released)', desc: 'Result: Case-Shiller national +1.9% y/y (prior +2.1%), 20-city +2.4% (prior +2.6%), 10-city +3.4%; s.a. +0.1% m/m, n.s.a. −0.4%. Chicago +6.5%, New York +5.3%, Miami +4.7%, Seattle −2.8%. Real prices fell for a 17th straight month; 30-year mortgages at 7.2% at end-October. FHFA fell 0.6% m/m and rose 1.5% y/y (September revised up to +0.1%).' }
    },

    {
      id: 'auction-7y', at: '2026-12-30T03:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '미 7년물 440억 달러 국채 입찰 (발표 완료)', desc: '결과: 낙찰 금리 4.985%(직전 4.708%, +27.7bp), 응찰 배수 2.30배(직전 2.43배, 2021년 12월 이후 최저). 간접 입찰 50.53%(직전 58.20%), 기본 딜러 15.46%(직전 8.61%), 쿠폰 4.875%, 테일 1.5bp. 부진한 입찰에 10년물 5.064%(장중 5.105%, 12월 4일 이후 최고)·30년물 5.461%로 상승.' },
      en: { title: 'US $44 billion 7-year note auction (done)', desc: 'Result: cleared at 4.985% (prior 4.708%, +27.7bp) with a 2.30 bid-to-cover (prior 2.43, weakest since December 2021). Indirect bidders 50.53% (prior 58.20%), primary dealers 15.46% (prior 8.61%), coupon 4.875%, tail 1.5bp. The weak auction helped push the 10-year to 5.064% (5.105% intraday, highest since Dec 4) and the 30-year to 5.461%.' }
    },
        {
      id: 'chicago-pmi', at: '2026-12-30T23:45:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 12월 시카고 PMI (발표 완료)', desc: '결과: 53.9로 예상(56.2~56.6)과 전월(57.4)을 밑돌며 8월 이후 최저. 그래도 4개월 연속 50 위를 지켰습니다. 생산 −13.1포인트(8월 이후 첫 위축), 지불가격 −11.0포인트(3월 이후 최저), 수주잔고 +10.0포인트(2021년 8월 이후 최고).' },
      en: { title: 'US December Chicago PMI (released)', desc: 'Result: 53.9 versus 56.2–56.6 expected and 57.4 prior, the lowest since August but a fourth month above 50. Production fell 13.1 points into contraction for the first time since August, prices paid dropped 11.0 points to the lowest since March, and order backlogs rose 10.0 points to the highest since August 2021.' }
    },
        {
      id: 'kr-close', at: '2026-12-30T15:30:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '2026년 한국 증시 마지막 거래일 (폐장)', desc: '결과: 코스피 5,177.80(−1.16%)·코스닥 779.11(+2.27%), 원·달러 1,333.0원(+2.7원). 코스피 연간 +22.9%(상반기 +101.1%·하반기 −38.9%), 코스닥 연간 −15.8%. 폐장일 외국인 −2,460억·기관 −9,193억·개인 +1조 1,404억. 12월 31일 휴장, 1월 4일 10:00 개장.' },
      en: { title: 'Final Korean trading day of 2026 (closed)', desc: 'Result: KOSPI 5,177.80 (−1.16%) and KOSDAQ 779.11 (+2.27%); USD/KRW 1,333.0 (+2.7 won). KOSPI gained 22.9% in 2026 (+101.1% in H1, −38.9% in H2); KOSDAQ fell 15.8%. On the day foreigners sold a net 246.0 billion won, institutions 919.3 billion and individuals bought 1.1404 trillion won. Dec 31 is a holiday; Jan 4 opens at 10:00.' }
    },
    {
      id: 'kr-holiday', at: '2026-12-31T09:00:00+09:00', cat: 'market', imp: 'low',
      ko: { title: '한국 증시 연말 휴장 · 2027년 첫 장은 1월 4일 10시', desc: '12월 31일은 휴장이며 결제일도 아닙니다. 2027년 첫 거래일인 1월 4일(월)은 개장식 때문에 정규장이 오전 10시에 열립니다(1시간 순연).' },
      en: { title: 'Korean market year-end holiday · first 2027 session Jan 4 at 10:00', desc: 'Dec 31 is a market holiday and not a settlement day. On Jan 4, the first session of 2027, the regular market opens at 10:00 due to the opening ceremony.' }
    },
        {
      id: 'fomc-minutes', at: '2026-12-31T04:00:00+09:00', cat: 'fomc', imp: 'high',
      ko: { title: '12월 8~9일 FOMC 의사록 (공개 완료)', desc: '결과: 25bp 인상(4.00~4.25%)은 12-0. \"a couple\"이 50bp 인상 장점도 봤으나 25bp로 결정, \"almost all\"이 추가 인상이 적절할 가능성이 크다고 판단, \"most\"는 물가 진전이 정체됐다고 평가, \"several\"은 중립금리를 상향. 데스크는 준비금관리매입을 다음 기간 100억 달러로 재개. 발표 뒤 2년물 4.845%(−약 2bp)·10년물 5.064%(보합)·30년물 5.479%, 1월 25bp 인상 확률 85%.' },
      en: { title: 'FOMC minutes for Dec 8–9 (released)', desc: 'Result: the 25bp hike to 4.00–4.25% was approved 12-0. A couple saw some merit in 50bp but went with 25bp; almost all judged further increases likely appropriate; most said progress on inflation had stalled; several raised neutral rate estimates. The desk returns to $10 billion of reserve management purchases. After the release: 2-year 4.845% (−~2bp), 10-year 5.064% (unchanged), 30-year 5.479%, January hike odds 85%.' }
    },
        {
      id: 'china-pmi', at: '2026-12-31T10:30:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '중국 12월 제조업·비제조업 PMI (발표 완료)', desc: '결과: 제조업 49.5(전월 49.4, 로이터 예상 49.5 부합)로 3개월 연속 위축. 생산 51.2(3개월 최고), 신규 주문 49.3, 신규 수출 주문 48.5. 비제조업 50.0(전월 49.7), 합성 50.4. 대형 50.8·중형 48.1·소형 47.0, 장비제조 50.2·첨단기술 50.4. 구입가격 47.1·출하가격 45.2. 레이팅독 12월 PMI는 1월 4일 10:45 KST 발표(11월 51.6).' },
      en: { title: 'China December manufacturing and non-manufacturing PMI (released)', desc: 'Result: manufacturing 49.5 (from 49.4, matching the 49.5 Reuters median), a third month below 50. Production 51.2 (three-month high), new orders 49.3, new export orders 48.5; non-manufacturing 50.0 (from 49.7), composite 50.4. Large firms 50.8, medium 48.1, small 47.0; equipment 50.2, high-tech 50.4. Input prices 47.1, output prices 45.2. The private RatingDog December PMI is due Jan 4, 10:45 KST (November 51.6).' }
    },
        {
      id: 'claims-dec31', at: '2026-12-31T22:30:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 주간 신규 실업수당 청구 (발표 완료)', desc: '결과: 12월 26일까지 한 주 계절 조정 18만 8,000명(전주 18만 1,000명에서 18만 2,000명으로 상향, 예상 19만 명). 4주 평균 18만 6,250명, 계속 청구(12월 19일까지) 163만 7,000명으로 2023년 2월 이후 최저. 다만 17~18개 주 실업보험 포털 사이버 공격으로 수치가 왜곡됐을 수 있습니다.' },
      en: { title: 'US weekly jobless claims (released)', desc: 'Result: 188,000 for the week ended Dec 26 (prior revised up from 181,000 to 182,000; 190,000 expected). Four-week average 186,250; continuing claims 1.637 million, the lowest since February 2023. Cyberattacks on unemployment portals in about 17–18 states may have distorted the figures.' }
    },
        {
      id: 'us-close-2026', at: '2027-01-01T06:00:00+09:00', cat: 'market', imp: 'medium',
      ko: { title: '미국 증시 2026년 마지막 장 마감 (4일 연속 하락)', desc: '결과: 다우 49,520.78(−441.73, −0.88%)·S&amp;P 500 7,265.61(−0.90%)·나스닥 24,493.17(−0.96%) 4거래일 연속 하락, SOX 9,339.92(−1.60%), VIX 17.69. 10년물 5.20%(+14.4bp), 2년물 4.98%, 달러인덱스 107.46. 이란 추가 타격 검토 보도로 WTI 80.87달러(+5.91%)·브렌트 90.33달러(+7.0%). 2026년 연간 S&amp;P 500 +6.14%·나스닥 +5.38%·다우 +3.03%·SOX +31.86%.' },
      en: { title: 'US stocks close 2026 (fourth straight loss)', desc: 'Result: Dow 49,520.78 (−441.73, −0.88%), S&amp;P 500 7,265.61 (−0.90%) and Nasdaq 24,493.17 (−0.96%) fell a fourth straight session; SOX 9,339.92 (−1.60%), VIX 17.69. 10-year 5.20% (+14.4bp), 2-year 4.98%, dollar index 107.46. Reports of fresh Iran strikes lifted WTI to $80.87 (+5.91%) and Brent to $90.33 (+7.0%). For 2026: S&amp;P 500 +6.14%, Nasdaq +5.38%, Dow +3.03%, SOX +31.86%.' }
    },
    {
      id: 'chipbill', at: '2027-01-01T09:00:00+09:00', cat: 'geopolitics', imp: 'medium',
      ko: { title: '뉴욕증시 신정 휴장 · 칩 수출통제법(ECMA)·구리 15% 관세 발효', desc: '현지 1월 1일 발효. 트럼프 대통령이 서명도 거부권도 쓰지 않아 수출통제현대화법이 1월 1일 자동으로 법이 됐고, 정제 구리 15% 관세도 같은 날 0시 1분(동부시간)부터 부과됩니다. 중국은 보복을 경고했으나 구체적 조치를 내놓지 않았습니다. 1월 1일 뉴욕·서울 증시는 휴장이었고, 24시간 열린 크립토에서 비트코인이 이란 공습설 보도에 4만 7,764달러(−3.52%)까지 밀렸습니다.' },
      en: { title: 'NYSE closed for New Year · ECMA and the 15% copper tariff take effect', desc: 'Effective Jan 1 US time. Trump neither signed nor vetoed the Export Controls Modernization Act, so it became law on Jan 1; the 15% refined copper tariff also applied from 00:01 ET. China has warned of countermeasures but announced no specific step. US and Korean equities were closed on Jan 1, and the only open market, crypto, slid as bitcoin fell to $47,764 (−3.52%) on Iran strike reports.' }
    },
    {
      id: 'kr-reopen', at: '2027-01-04T10:00:00+09:00', cat: 'market', imp: 'high',
      ko: { title: '한국 증시 2027년 첫 거래일 (10:00 개장)', desc: '개장식 때문에 정규장이 평소보다 1시간 늦게 열립니다. 12월 30일 폐장 코스피 5,177.80·코스닥 779.11, 서울외환시장은 12월 31일 1,325.9원에 마감했습니다. 1월 1일 밤 이란 공습설 보도에 비트코인이 4만 7,764달러(−3.52%)로 밀린 만큼 주말 헤드라인과 유가·달러 흐름이 먼저 반영됩니다. 같은 날 10:45 중국 12월 레이팅독 PMI, 1월 3일에는 이란 주최 역내 외무장관 회의가 예정돼 있습니다.' },
      en: { title: "Korea's first 2027 session (opens 10:00 KST)", desc: "The regular market opens an hour late for the opening ceremony. Last closes: KOSPI 5,177.80 and KOSDAQ 779.11 on Dec 30; the Seoul FX market finished 2026 at 1,325.9 won on Dec 31. Bitcoin slid to $47,764 (−3.52%) on Iran strike reports over the holiday, so weekend headlines, oil and the dollar will be priced first. RatingDog's December China PMI follows at 10:45 KST; Iran hosts regional foreign ministers on Jan 3." }
    },
    {
      id: 'ratingdog', at: '2027-01-04T10:45:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '중국 12월 레이팅독 제조업 PMI', desc: '민간 조사(구 차이신 PMI). 11월 51.6, 로이터 설문 예상은 51.1 전후였습니다.' },
      en: { title: 'RatingDog China December manufacturing PMI', desc: 'The private survey (formerly Caixin PMI). November 51.6; the Reuters poll had pointed to around 51.1.' }
    },
    {
      id: 'us-reopen-2027', at: '2027-01-04T23:30:00+09:00', cat: 'market', imp: 'medium',
      ko: { title: '미국 증시 2027년 첫 거래일', desc: '12월 31일 종가(다우 49,520.78·S&amp;P 500 7,265.61·나스닥 24,493.17)에서 출발합니다. CME 선물은 8:00 KST에 먼저 열리고, 1월 1일 휴장 사이 이란 공습설 보도로 비트코인이 3.5% 빠지고 유가가 이어서 올랐다는 점이 첫 반응에 반영됩니다.' },
      en: { title: 'US markets reopen for 2027', desc: 'Starts from the Dec 31 closes (Dow 49,520.78, S&amp;P 500 7,265.61, Nasdaq 24,493.17) after the Jan 1 holiday. CME futures reopen earlier at 08:00 KST, with Iran strike reports over the holiday having pushed bitcoin down 3.5% while oil kept rising.' }
    },
    {
      id: 'jolts', at: '2027-01-06T00:00:00+09:00', cat: 'data', imp: 'low',
      ko: { title: '미 11월 JOLTS 구인·이직 보고서', desc: '현지 1월 5일 10:00 ET(한국시간 1월 6일 00:00) 발표. 구인 수와 자발적 이직률로 노동시장 냉각 정도를 봅니다.' },
      en: { title: 'US November JOLTS job openings', desc: '10:00 am ET on Jan 5 (00:00 KST Jan 6). Openings and quits gauge how far the labor market has cooled.' }
    },
    {
      id: 'jobs-jan8', at: '2027-01-08T22:30:00+09:00', cat: 'data', imp: 'high',
      ko: { title: '미 12월 고용보고서 (현지 1월 8일 08:30 ET)', desc: '11월 실업률 4.0%, 6개월 평균 비농업 고용 약 +6만 명. 1월 FOMC 전 마지막 고용 지표입니다.' },
      en: { title: 'US December jobs report (8:30 am ET Jan 8)', desc: 'November unemployment was 4.0% with six-month average payroll growth of about +60,000. The last payrolls print before the January FOMC.' }
    },
    {
      id: 'cpi-jan13', at: '2027-01-13T22:30:00+09:00', cat: 'inflation', imp: 'high',
      ko: { title: '미 12월 소비자물가(CPI) (현지 1월 13일 08:30 ET)', desc: '11월 근원 PCE 3.4%·헤드라인 PCE 3.8%. 관세와 유가 급등의 소비자물가 전가 여부가 관건입니다.' },
      en: { title: 'US December CPI (8:30 am ET Jan 13)', desc: 'November core PCE was 3.4% and headline PCE 3.8%. The question is how much of the tariffs and the oil spike is passing through to consumer prices.' }
    },
    {
      id: 'ppi-jan14', at: '2027-01-14T22:30:00+09:00', cat: 'inflation', imp: 'low',
      ko: { title: '미 12월 생산자물가(PPI)', desc: '현지 1월 14일 08:30 ET. 구리 관세와 에너지 가격의 생산 단계 전가를 봅니다.' },
      en: { title: 'US December PPI', desc: '8:30 am ET Jan 14; looks at tariff and energy pass-through at the producer level.' }
    },
    {
      id: 'q4gdp-pce', at: '2027-01-28T22:30:00+09:00', cat: 'data', imp: 'medium',
      ko: { title: '미 4분기 GDP 속보치 · 12월 PCE 물가', desc: 'FOMC 다음 날인 현지 1월 28일 08:30 ET 발표. JP모건은 4분기 성장률을 2%로 추정했습니다(3분기 4.3%).' },
      en: { title: 'US Q4 GDP advance estimate · December PCE', desc: '8:30 am ET Jan 28, the day after the FOMC. JPMorgan estimates Q4 growth at 2% after 4.3% in Q3.' }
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
      ko: { title: 'FOMC 기준금리 결정 — 현지 1월 27일 14:00 ET', desc: '한국시간 1월 28일 04:00 발표, 04:30 기자회견. 현재 기준금리 4.00~4.25%(12월 9일 25bp 인상), 점도표는 2027년 두 차례 추가 인상을 시사. 선물시장은 25bp 인상 확률을 87~88%로 봅니다(CME 페드워치 12월 31일 종가, Kalshi·폴리마켓은 89~91%). 3월 회의까지 추가 인상 확률은 71~74%입니다.' },
      en: { title: 'FOMC rate decision — Jan 27, 2:00 pm ET', desc: 'Statement 04:00 KST Jan 28, press conference 04:30. Current target 4.00–4.25% after the Dec 9 hike; the dot plot points to two more hikes in 2027 and futures price an 87–88% chance of a 25bp move (CME FedWatch, Dec 31 closes; Kalshi and Polymarket 89–91%), with 71–74% for a further hike by March.' }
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
