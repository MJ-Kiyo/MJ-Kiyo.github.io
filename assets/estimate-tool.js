/* 견적서·인보이스 생성기 — 계산·저장·인쇄 로직
   서버 없이 브라우저에서만 동작합니다. 모든 입력은 localStorage에만 저장됩니다.
   페이지는 <script>window.ESTIMATE_I18N = { lang: 'ko' | 'en', preset: 'roofing' }</script> 로 언어와
   업종 롱테일 페이지의 기본 프리셋(선택)을 알려 줍니다. */

(function () {
  'use strict';

  var CFG = window.ESTIMATE_I18N || { lang: 'ko' };
  var LANG = CFG.lang === 'en' ? 'en' : 'ko';

  /* ── 통화 ─────────────────────────────────────────── */

  var CURR = {
    KRW: { locale: 'ko-KR', digits: 0, label: 'KRW ₩' },
    USD: { locale: 'en-US', digits: 2, label: 'USD $' },
    EUR: { locale: 'de-DE', digits: 2, label: 'EUR €' },
    GBP: { locale: 'en-GB', digits: 2, label: 'GBP £' }
  };

  /* ── 문서 종류별 표기 ─────────────────────────────── */

  var DOCS = {
    ko: {
      estimate: { sheet: '견적서', number: '견적번호', date: '견적일', due: '유효기간', amount: '견적 금액', total: '합계', deposit: '계약금(예정)', balance: '잔액(예정)', prefix: 'EST' },
      invoice: { sheet: '인보이스', number: '청구번호', date: '발행일', due: '결제기한', amount: '미수금', total: '합계', deposit: '입금액', balance: '미수금', prefix: 'INV' },
      receipt: { sheet: '영수증', number: '영수증번호', date: '결제일', due: '', amount: '결제 금액', total: '결제 금액', deposit: '입금액', balance: '잔액', prefix: 'RCP' }
    },
    en: {
      estimate: { sheet: 'Estimate', number: 'Estimate no.', date: 'Date', due: 'Valid until', amount: 'Estimate total', total: 'Total', deposit: 'Deposit', balance: 'Balance due', prefix: 'EST' },
      invoice: { sheet: 'Invoice', number: 'Invoice no.', date: 'Issue date', due: 'Due date', amount: 'Balance due', total: 'Total', deposit: 'Paid to date', balance: 'Balance due', prefix: 'INV' },
      receipt: { sheet: 'Receipt', number: 'Receipt no.', date: 'Payment date', due: '', amount: 'Amount paid', total: 'Amount paid', deposit: 'Received', balance: 'Balance', prefix: 'RCP' }
    }
  };

  /* ── 고정 문구 ────────────────────────────────────── */

  var TXT = {
    ko: {
      subtotal: '소계', discount: '할인', net: '공급가액', tax: '부가세', paid: '결제 완료',
      billTo: '수신', regno: '사업자등록번호', method: '결제수단',
      notes: '비고', pay: '결제 안내', terms: '거래 조건',
      issuer: '발행자 서명·직인', clientSign: '고객 확인 서명',
      itemNo: '번호', itemDesc: '품목', itemQty: '수량', itemUnit: '단위', itemPrice: '단가', itemAmount: '금액',
      qty: '수량', unit: '단위', price: '단가', amount: '금액', remove: '이 항목 삭제',
      emptyItem: '품목을 추가해 주세요.', emptyItems: '항목이 비어 있습니다.',
      bizFallback: '내 업체명', clientFallback: '고객명', itemPlaceholder: '예: 아스팔트 싱글 교체(자재 포함)',
      presetApplied: '예시 품목을 넣었습니다. 단가는 예시이니 실제 금액으로 바꿔 주세요.', undo: '되돌리기', undone: '이전 품목으로 되돌렸습니다.',
      saved: '문서를 저장했습니다. 최근 8개까지 이 브라우저에 보관됩니다.', loaded: '저장한 문서를 불러왔습니다.', deleted: '저장한 문서를 지웠습니다.',
      noDocs: '저장한 문서가 없습니다.', noDocsPick: '불러올 문서를 고르세요.',
      confirmNew: '작성 중인 내용을 지우고 새 문서를 시작할까요? 업체 정보는 그대로 둡니다.', newDone: '새 문서를 시작했습니다.',
      currencyNotice: '통화 표기만 바꿨습니다. 금액 숫자는 그대로이니 단가를 다시 확인하세요.',
      saveEmpty: '고객명이나 품목을 하나 이상 넣은 뒤 저장하세요.',
      draftNote: '작성 중인 내용은 이 브라우저에 자동 저장됩니다.',
      dateFmt: { year: 'numeric', month: '2-digit', day: '2-digit' }
    },
    en: {
      subtotal: 'Subtotal', discount: 'Discount', net: 'Taxable amount', tax: 'Tax', paid: 'Paid in full',
      billTo: 'Bill to', regno: 'Tax ID', method: 'Payment method',
      notes: 'Notes', pay: 'Payment details', terms: 'Terms',
      issuer: 'Issued by (signature)', clientSign: 'Accepted by (signature)',
      itemNo: 'No.', itemDesc: 'Description', itemQty: 'Qty', itemUnit: 'Unit', itemPrice: 'Unit price', itemAmount: 'Amount',
      qty: 'Qty', unit: 'Unit', price: 'Unit price', amount: 'Amount', remove: 'Remove this line',
      emptyItem: 'Add your first line item.', emptyItems: 'No line items yet.',
      bizFallback: 'Your business', clientFallback: 'Client name', itemPlaceholder: 'e.g. Asphalt shingle replacement (materials included)',
      presetApplied: 'Sample line items added. Replace the sample prices with your own.', undo: 'Undo', undone: 'Previous line items restored.',
      saved: 'Document saved. The last 8 are kept in this browser.', loaded: 'Saved document loaded.', deleted: 'Saved document deleted.',
      noDocs: 'No saved documents yet.', noDocsPick: 'Pick a document to load.',
      confirmNew: 'Clear what you have entered and start a new document? Your business details stay.', newDone: 'New document started.',
      currencyNotice: 'Currency display changed. The numbers are unchanged, so re-check your prices.',
      saveEmpty: 'Add a client name or at least one line item before saving.',
      draftNote: 'What you type is saved in this browser automatically.',
      dateFmt: { year: 'numeric', month: 'short', day: 'numeric' }
    }
  };

  var T = TXT[LANG];
  var D = DOCS[LANG];

  /* ── 업종 프리셋 8종 ──────────────────────────────── */

  var PRESETS = [
    {
      id: 'roofing',
      label: { ko: '지붕', en: 'Roofing' },
      ko: { tax: 10, notes: '자재비 포함. 우천 시 일정이 조정될 수 있습니다. 폐기물 처리비 포함.', terms: '계약금 30% 입금 후 착공, 잔금은 준공 검수 후 7일 이내. 누수 보증 5년(자재·시공).',
        items: [
          { desc: '아스팔트 싱글 교체(자재 포함)', qty: 120, unit: '㎡', price: 38000 },
          { desc: '기존 지붕 철거·폐기물 처리', qty: 120, unit: '㎡', price: 12000 },
          { desc: '방수 시트(언더레이먼트) 시공', qty: 120, unit: '㎡', price: 8000 },
          { desc: '용마루 환기구 설치', qty: 4, unit: '개', price: 150000 },
          { desc: '관통부 플래싱 보수', qty: 3, unit: '곳', price: 90000 },
          { desc: '현장 조사·실측', qty: 1, unit: '회', price: 0 }
        ] },
      en: { tax: 0, notes: 'Materials included. Schedule may move for rain. Disposal included.', terms: '30% deposit to schedule; balance within 7 days of final inspection. 5-year workmanship guarantee on leaks.',
        items: [
          { desc: 'Asphalt shingle replacement (materials included)', qty: 24, unit: 'sq', price: 420 },
          { desc: 'Tear-off and disposal of existing roof', qty: 24, unit: 'sq', price: 110 },
          { desc: 'Synthetic underlayment install', qty: 24, unit: 'sq', price: 55 },
          { desc: 'Ridge vent installation', qty: 6, unit: 'ea', price: 95 },
          { desc: 'Flashing repair at penetrations', qty: 3, unit: 'spot', price: 180 },
          { desc: 'On-site inspection and measurement', qty: 1, unit: 'visit', price: 0 }
        ] }
    },
    {
      id: 'hvac',
      label: { ko: '냉난방', en: 'HVAC' },
      ko: { tax: 10, notes: '설치비·기존 기기 수거 포함. 배관 5m 초과분은 별도 견적입니다.', terms: '계약금 40%, 설치 완료 후 잔금. 기기 보증 1년, 제조사 보증 별도.',
        items: [
          { desc: '실외기 교체(18평형, 설치 포함)', qty: 1, unit: '대', price: 2800000 },
          { desc: '실내기 교체', qty: 2, unit: '대', price: 750000 },
          { desc: '냉매 충전(R-32)', qty: 3, unit: 'kg', price: 45000 },
          { desc: '덕트 청소', qty: 4, unit: '구간', price: 120000 },
          { desc: '스마트 온도조절기 설치', qty: 1, unit: '개', price: 180000 },
          { desc: '정기 점검(연 2회)', qty: 2, unit: '회', price: 80000 }
        ] },
      en: { tax: 0, notes: 'Install and haul-away included. Line sets beyond 25 ft are quoted separately.', terms: '40% deposit; balance on completion. 1-year labour warranty; manufacturer warranty separate.',
        items: [
          { desc: '3-ton condenser replacement (install included)', qty: 1, unit: 'unit', price: 3800 },
          { desc: 'Air handler replacement', qty: 1, unit: 'unit', price: 2100 },
          { desc: 'Refrigerant charge (R-410A)', qty: 6, unit: 'lb', price: 65 },
          { desc: 'Duct cleaning', qty: 4, unit: 'run', price: 180 },
          { desc: 'Smart thermostat install', qty: 1, unit: 'ea', price: 320 },
          { desc: 'Seasonal maintenance visit', qty: 2, unit: 'visit', price: 140 }
        ] }
    },
    {
      id: 'plumbing',
      label: { ko: '배관', en: 'Plumbing' },
      ko: { tax: 10, notes: '방문 진단 결과에 따라 견적이 달라질 수 있습니다. 자재는 별도 표기했습니다.', terms: '작업 완료 후 결제. 자재비는 실비로 정산.',
        items: [
          { desc: '누수 탐지·응급 출동', qty: 1, unit: '건', price: 180000 },
          { desc: '온수기 교체(200L, 자재 포함)', qty: 1, unit: '대', price: 1200000 },
          { desc: '배수관 개통(스네이크)', qty: 2, unit: '곳', price: 150000 },
          { desc: '수전·밸브 교체', qty: 3, unit: '개', price: 90000 },
          { desc: '변기 교체(설치 포함)', qty: 1, unit: '대', price: 320000 },
          { desc: '추가 작업(시간제)', qty: 2, unit: '시간', price: 60000 }
        ] },
      en: { tax: 0, notes: 'Final price may change with what the visit finds. Materials are listed separately.', terms: 'Payment due on completion. Materials billed at cost.',
        items: [
          { desc: 'Leak detection and emergency call-out', qty: 1, unit: 'visit', price: 250 },
          { desc: '50-gal water heater replacement (parts included)', qty: 1, unit: 'unit', price: 1650 },
          { desc: 'Drain snaking', qty: 2, unit: 'spot', price: 220 },
          { desc: 'Faucet and valve replacement', qty: 3, unit: 'ea', price: 145 },
          { desc: 'Toilet replacement (install included)', qty: 1, unit: 'unit', price: 480 },
          { desc: 'Additional labour', qty: 2, unit: 'hour', price: 95 }
        ] }
    },
    {
      id: 'painting',
      label: { ko: '도장', en: 'Painting' },
      ko: { tax: 10, notes: '도장 전 가구 보양 포함. 공사 기간 중 환기가 필요합니다.', terms: '계약금 30%, 준공 후 잔금. 박리·들뜸 1년 보수.',
        items: [
          { desc: '내부 벽·천장 도장(2회)', qty: 120, unit: '㎡', price: 22000 },
          { desc: '퍼티·균열 보수', qty: 40, unit: '㎡', price: 15000 },
          { desc: '문·문틀 도장', qty: 9, unit: '개', price: 70000 },
          { desc: '외벽 도장', qty: 80, unit: '㎡', price: 28000 },
          { desc: '마스킹·가구 보양', qty: 1, unit: '식', price: 250000 },
          { desc: '프리미엄 페인트 자재', qty: 6, unit: '통', price: 80000 }
        ] },
      en: { tax: 0, notes: 'Masking and furniture protection included. Rooms need ventilation during the work.', terms: '30% deposit; balance on completion. 1-year warranty on peeling and blistering.',
        items: [
          { desc: 'Interior walls and ceilings, two coats', qty: 1850, unit: 'sq ft', price: 2.6 },
          { desc: 'Patching and crack repair', qty: 320, unit: 'sq ft', price: 3.2 },
          { desc: 'Doors and trim', qty: 9, unit: 'ea', price: 110 },
          { desc: 'Exterior repaint', qty: 1200, unit: 'sq ft', price: 3.4 },
          { desc: 'Masking and furniture protection', qty: 1, unit: 'job', price: 380 },
          { desc: 'Premium paint (materials)', qty: 6, unit: 'gal', price: 68 }
        ] }
    },
    {
      id: 'electrical',
      label: { ko: '전기', en: 'Electrical' },
      ko: { tax: 10, notes: '한국전기설비규정(KEC)에 맞춰 시공합니다. 사용 전 점검 신청은 별도입니다.', terms: '계약금 50%, 검사 완료 후 잔금.',
        items: [
          { desc: '분전반 교체(차단기 포함)', qty: 1, unit: '식', price: 1800000 },
          { desc: '콘센트·스위치 추가', qty: 8, unit: '개', price: 45000 },
          { desc: 'LED 조명 설치', qty: 12, unit: '개', price: 60000 },
          { desc: '전용 회로 신설', qty: 2, unit: '회로', price: 180000 },
          { desc: '누전 차단기 교체', qty: 4, unit: '개', price: 55000 },
          { desc: '출장·점검', qty: 1, unit: '건', price: 60000 }
        ] },
      en: { tax: 0, notes: 'Wiring follows local electrical code. Permit fees, where required, are separate.', terms: '50% deposit; balance once inspection passes.',
        items: [
          { desc: '200A panel upgrade', qty: 1, unit: 'job', price: 2450 },
          { desc: 'Outlets and switches added', qty: 8, unit: 'ea', price: 165 },
          { desc: 'LED fixture install', qty: 12, unit: 'ea', price: 145 },
          { desc: 'Dedicated circuit', qty: 2, unit: 'circuit', price: 420 },
          { desc: 'GFCI breaker replacement', qty: 4, unit: 'ea', price: 110 },
          { desc: 'Service call and inspection', qty: 1, unit: 'visit', price: 95 }
        ] }
    },
    {
      id: 'landscaping',
      label: { ko: '조경', en: 'Landscaping' },
      ko: { tax: 10, notes: '식재 후 2주 관리 포함. 하자 보증 6개월.', terms: '계약금 40%, 준공 후 잔금. 관수 설비는 별도 견적.',
        items: [
          { desc: '잔디 롤 식재', qty: 120, unit: '㎡', price: 18000 },
          { desc: '관목 식재', qty: 14, unit: '주', price: 45000 },
          { desc: '정원 경계석 설치', qty: 60, unit: 'm', price: 25000 },
          { desc: '자동 관수 설치', qty: 4, unit: '구역', price: 350000 },
          { desc: '정기 관리(월)', qty: 1, unit: '월', price: 250000 },
          { desc: '폐기물 반출·전지', qty: 1, unit: '식', price: 300000 }
        ] },
      en: { tax: 0, notes: 'Two weeks of after-planting care included. 6-month plant guarantee.', terms: '40% deposit; balance on completion.',
        items: [
          { desc: 'Sod installation', qty: 1200, unit: 'sq ft', price: 2.1 },
          { desc: 'Shrub planting', qty: 14, unit: 'plant', price: 85 },
          { desc: 'Bed edging', qty: 180, unit: 'ft', price: 14 },
          { desc: 'Irrigation system', qty: 4, unit: 'zone', price: 850 },
          { desc: 'Monthly maintenance', qty: 1, unit: 'mo', price: 320 },
          { desc: 'Cleanup and haul-away', qty: 1, unit: 'job', price: 480 }
        ] }
    },
    {
      id: 'cleaning',
      label: { ko: '청소', en: 'Cleaning' },
      ko: { tax: 10, notes: '청소 범위는 위 목록 기준입니다. 과도한 오염은 추가 비용이 발생할 수 있습니다.', terms: '작업 완료 당일 결제. 소모품 포함.',
        items: [
          { desc: '기본 청소(3시간)', qty: 1, unit: '건', price: 180000 },
          { desc: '입주·이사 청소', qty: 100, unit: '㎡', price: 12000 },
          { desc: '창문 청소', qty: 14, unit: '장', price: 15000 },
          { desc: '카펫 스팀 청소', qty: 60, unit: '㎡', price: 8000 },
          { desc: '냉장고·오븐 내부', qty: 2, unit: '개', price: 45000 },
          { desc: '소독(방역)', qty: 1, unit: '식', price: 150000 }
        ] },
      en: { tax: 0, notes: 'Scope is limited to the list above. Heavy build-up may add cost.', terms: 'Payment on the day of service. Supplies included.',
        items: [
          { desc: 'Standard clean (3 hours)', qty: 1, unit: 'job', price: 220 },
          { desc: 'Move-in / move-out clean', qty: 1100, unit: 'sq ft', price: 0.32 },
          { desc: 'Window cleaning', qty: 14, unit: 'pane', price: 12 },
          { desc: 'Carpet steam cleaning', qty: 680, unit: 'sq ft', price: 0.55 },
          { desc: 'Fridge and oven interior', qty: 2, unit: 'ea', price: 55 },
          { desc: 'Disinfection', qty: 1, unit: 'job', price: 180 }
        ] }
    },
    {
      id: 'handyman',
      label: { ko: '핸디맨', en: 'Handyman' },
      ko: { tax: 10, notes: '자재는 실비로 별도 청구합니다. 작업 범위는 이 견적서 기준입니다.', terms: '작업 완료 후 결제. 30일 내 하자 보수.',
        items: [
          { desc: '시간제 작업', qty: 6, unit: '시간', price: 45000 },
          { desc: '가구 조립', qty: 3, unit: '개', price: 50000 },
          { desc: '선반·액자 설치', qty: 5, unit: '개', price: 35000 },
          { desc: '문손잡이·경첩 교체', qty: 4, unit: '개', price: 30000 },
          { desc: '자재비(실비)', qty: 1, unit: '건', price: 80000 },
          { desc: '출장비', qty: 1, unit: '건', price: 30000 }
        ] },
      en: { tax: 0, notes: 'Materials are billed at cost. Scope follows this estimate.', terms: 'Payment on completion. 30-day callback on workmanship.',
        items: [
          { desc: 'Hourly labour', qty: 6, unit: 'hour', price: 75 },
          { desc: 'Furniture assembly', qty: 3, unit: 'ea', price: 65 },
          { desc: 'Shelf and frame installation', qty: 5, unit: 'ea', price: 55 },
          { desc: 'Door hardware replacement', qty: 4, unit: 'ea', price: 45 },
          { desc: 'Materials at cost', qty: 1, unit: 'job', price: 120 },
          { desc: 'Trip charge', qty: 1, unit: 'visit', price: 40 }
        ] }
    }
  ];

  /* ── 저장 키 ──────────────────────────────────────── */

  var KEY_DRAFT = 'wcdEstimate.draft.v1';
  var KEY_BIZ = 'wcdEstimate.biz.v1';
  var KEY_DOCS = 'wcdEstimate.docs.v1';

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

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function addDays(iso, days) {
    var p = String(iso || todayISO()).split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) d = new Date();
    d.setDate(d.getDate() + days);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    if (p.length !== 3) return iso;
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return iso;
    try {
      return new Intl.DateTimeFormat(LANG === 'ko' ? 'ko-KR' : 'en-US', T.dateFmt).format(d);
    } catch (e) { return iso; }
  }

  function fmtMoney(v) {
    var c = CURR[state.currency] || CURR.USD;
    var n = v || 0;
    try {
      return new Intl.NumberFormat(c.locale, {
        style: 'currency', currency: state.currency,
        minimumFractionDigits: c.digits, maximumFractionDigits: c.digits
      }).format(n);
    } catch (e) {
      return state.currency + ' ' + (Math.round(n * 100) / 100);
    }
  }

  function roundMoney(v) {
    return state.currency === 'KRW' ? Math.round(v) : Math.round(v * 100) / 100;
  }

  function makeNumber(type, iso) {
    var prefix = D[type] ? D[type].prefix : 'EST';
    return prefix + '-' + String(iso || todayISO()).replace(/-/g, '') + '-01';
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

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

  function drop(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* 저장소를 못 쓰는 브라우저 */ }
  }

  /* ── 상태 ─────────────────────────────────────────── */

  function emptyBiz() {
    return { name: '', person: '', phone: '', email: '', address: '', regno: '', pay: '' };
  }
  function emptyClient() {
    return { name: '', person: '', phone: '', email: '', address: '' };
  }

  function defaultState() {
    var iso = todayISO();
    return {
      doc: 'estimate',
      currency: LANG === 'ko' ? 'KRW' : 'USD',
      number: makeNumber('estimate', iso),
      issueDate: iso,
      dueDate: addDays(iso, 14),
      payMethod: '',
      biz: emptyBiz(),
      client: emptyClient(),
      items: [{ desc: '', qty: 1, unit: '', price: 0 }],
      discountType: 'pct',
      discountValue: 0,
      taxRate: LANG === 'ko' ? 10 : 0,
      deposit: 0,
      notes: '',
      terms: ''
    };
  }

  var state = defaultState();
  var savedDocs = read(KEY_DOCS, []);
  if (!Array.isArray(savedDocs)) savedDocs = [];
  var activePreset = '';
  var lastSnapshot = null;
  var draftTimer = null;

  function normalize(s) {
    var d = defaultState();
    if (!s || typeof s !== 'object') return d;
    d.doc = (s.doc === 'invoice' || s.doc === 'receipt') ? s.doc : 'estimate';
    d.currency = CURR[s.currency] ? s.currency : d.currency;
    d.number = typeof s.number === 'string' ? s.number : d.number;
    d.issueDate = s.issueDate || d.issueDate;
    d.dueDate = s.dueDate || d.dueDate;
    d.payMethod = typeof s.payMethod === 'string' ? s.payMethod : '';
    ['name', 'person', 'phone', 'email', 'address', 'regno', 'pay'].forEach(function (k) {
      if (s.biz && typeof s.biz[k] === 'string') d.biz[k] = s.biz[k];
    });
    ['name', 'person', 'phone', 'email', 'address'].forEach(function (k) {
      if (s.client && typeof s.client[k] === 'string') d.client[k] = s.client[k];
    });
    d.items = Array.isArray(s.items) && s.items.length
      ? s.items.map(function (it) {
          return {
            desc: typeof it.desc === 'string' ? it.desc : '',
            qty: num(it.qty),
            unit: typeof it.unit === 'string' ? it.unit : '',
            price: num(it.price)
          };
        })
      : [{ desc: '', qty: 1, unit: '', price: 0 }];
    d.discountType = s.discountType === 'flat' ? 'flat' : 'pct';
    d.discountValue = num(s.discountValue);
    d.taxRate = num(s.taxRate);
    d.deposit = num(s.deposit);
    d.notes = typeof s.notes === 'string' ? s.notes : '';
    d.terms = typeof s.terms === 'string' ? s.terms : '';
    return d;
  }

  /* ── 계산 ─────────────────────────────────────────── */

  function compute() {
    var subtotal = 0;
    state.items.forEach(function (it) {
      subtotal += num(it.qty) * num(it.price);
    });
    subtotal = roundMoney(subtotal);

    var rawDiscount = state.discountType === 'pct'
      ? subtotal * clamp(num(state.discountValue), 0, 100) / 100
      : clamp(num(state.discountValue), 0, subtotal);
    var discount = roundMoney(rawDiscount);
    var net = roundMoney(subtotal - discount);
    var tax = roundMoney(net * clamp(num(state.taxRate), 0, 100) / 100);
    var total = roundMoney(net + tax);
    var deposit = roundMoney(clamp(num(state.deposit), 0, total));
    var balance = roundMoney(total - deposit);

    return {
      subtotal: subtotal, discount: discount, net: net,
      tax: tax, total: total, deposit: deposit, balance: balance
    };
  }

  /* ── 화면 요소 ────────────────────────────────────── */

  var itemsEl, totalsEl, sheetEl, msgEl;

  function docInfo() { return D[state.doc] || D.estimate; }

  function setMsg(text, undoFn) {
    if (!msgEl) return;
    msgEl.textContent = '';
    if (!text) return;
    msgEl.appendChild(document.createTextNode(text));
    if (undoFn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = T.undo;
      b.addEventListener('click', function () { undoFn(); });
      msgEl.appendChild(b);
    }
  }

  /* ── 폼 → 상태 연결 ───────────────────────────────── */

  var FIELDS = [
    ['biz-name', 'biz', 'name'], ['biz-person', 'biz', 'person'], ['biz-phone', 'biz', 'phone'],
    ['biz-email', 'biz', 'email'], ['biz-address', 'biz', 'address'], ['biz-regno', 'biz', 'regno'],
    ['biz-pay', 'biz', 'pay'],
    ['client-name', 'client', 'name'], ['client-person', 'client', 'person'],
    ['client-phone', 'client', 'phone'], ['client-email', 'client', 'email'],
    ['client-address', 'client', 'address'],
    ['doc-number', '', 'number'], ['doc-date', '', 'issueDate'], ['doc-due', '', 'dueDate'],
    ['doc-paymethod', '', 'payMethod'],
    ['notes', '', 'notes'], ['terms', '', 'terms']
  ];

  function bindFields() {
    FIELDS.forEach(function (f) {
      var el = document.getElementById(f[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        if (f[1]) state[f[1]][f[2]] = el.value;
        else state[f[2]] = el.value;
        if (f[1] === 'biz') write(KEY_BIZ, state.biz);
        renderSheet();
        scheduleDraft();
      });
    });

    var discType = document.getElementById('discount-type');
    if (discType) discType.addEventListener('change', function () {
      state.discountType = discType.value === 'flat' ? 'flat' : 'pct';
      updateTotals(); renderSheet(); scheduleDraft();
    });

    [['discount-value', 'discountValue'], ['tax-rate', 'taxRate'], ['deposit', 'deposit']].forEach(function (p) {
      var el = document.getElementById(p[0]);
      if (!el) return;
      el.addEventListener('input', function () {
        state[p[1]] = num(el.value);
        updateTotals(); renderSheet(); scheduleDraft();
      });
    });

    var cur = document.getElementById('currency');
    if (cur) cur.addEventListener('change', function () {
      state.currency = CURR[cur.value] ? cur.value : 'USD';
      updateTotals(); renderSheet(); scheduleDraft();
      setMsg(T.currencyNotice);
    });
  }

  function syncForm() {
    FIELDS.forEach(function (f) {
      var el = document.getElementById(f[0]);
      if (!el) return;
      el.value = f[1] ? (state[f[1]][f[2]] || '') : (state[f[2]] || '');
    });
    var discType = document.getElementById('discount-type');
    if (discType) discType.value = state.discountType;
    var dv = document.getElementById('discount-value');
    if (dv) dv.value = state.discountValue || '';
    var tr = document.getElementById('tax-rate');
    if (tr) tr.value = state.taxRate || (state.taxRate === 0 ? 0 : '');
    var dep = document.getElementById('deposit');
    if (dep) dep.value = state.deposit || '';
    var cur = document.getElementById('currency');
    if (cur) cur.value = state.currency;
  }

  /* ── 문서 종류 · 라벨 ─────────────────────────────── */

  function updateDocUI() {
    var info = docInfo();
    $$('[data-doc]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-doc') === state.doc ? 'true' : 'false');
    });
    var metaMap = { number: info.number, date: info.date, due: info.due };
    $$('[data-meta-label]').forEach(function (el) {
      var k = el.getAttribute('data-meta-label');
      el.textContent = metaMap[k] || '';
    });
    $$('[data-doc-field]').forEach(function (el) {
      var k = el.getAttribute('data-doc-field');
      var show = k === 'due' ? state.doc !== 'receipt'
        : k === 'payMethod' ? state.doc === 'receipt'
        : k === 'deposit' ? state.doc !== 'receipt'
        : true;
      el.hidden = !show;
    });
    var dueLabel = $('[data-meta-label="due"]');
    if (dueLabel) dueLabel.hidden = state.doc === 'receipt';
  }

  /* ── 품목 편집 ────────────────────────────────────── */

  function itemRowHTML(it, i) {
    return '' +
      '<div class="t-item" data-i="' + i + '">' +
        '<div class="t-item-top">' +
          '<span class="t-item-num" aria-hidden="true">' + (i + 1) + '</span>' +
          '<input class="t-item-desc" type="text" data-k="desc" value="' + esc(it.desc) + '" ' +
            'placeholder="' + esc(T.itemPlaceholder) + '" aria-label="' + esc(T.itemDesc + ' ' + (i + 1)) + '">' +
          '<button type="button" class="t-item-del" data-act="del" aria-label="' + esc(T.remove + ' ' + (i + 1)) + '">×</button>' +
        '</div>' +
        '<div class="t-item-grid">' +
          '<label>' + esc(T.qty) + '<input type="number" inputmode="decimal" step="any" min="0" data-k="qty" value="' + esc(num(it.qty)) + '" aria-label="' + esc(T.qty + ' ' + (i + 1)) + '"></label>' +
          '<label>' + esc(T.unit) + '<input type="text" data-k="unit" value="' + esc(it.unit) + '" aria-label="' + esc(T.unit + ' ' + (i + 1)) + '"></label>' +
          '<label>' + esc(T.price) + '<input type="number" inputmode="decimal" step="any" min="0" data-k="price" value="' + esc(num(it.price)) + '" aria-label="' + esc(T.price + ' ' + (i + 1)) + '"></label>' +
          '<p class="t-item-amt"><span>' + esc(T.amount) + '</span><b data-amt>' + esc(fmtMoney(num(it.qty) * num(it.price))) + '</b></p>' +
        '</div>' +
      '</div>';
  }

  function renderItems() {
    if (!itemsEl) return;
    itemsEl.innerHTML = state.items.map(itemRowHTML).join('');
    bindItems();
  }

  function bindItems() {
    if (!itemsEl) return;
    $$('.t-item', itemsEl).forEach(function (row) {
      var i = Number(row.getAttribute('data-i'));
      $$('[data-k]', row).forEach(function (input) {
        input.addEventListener('input', function () {
          var k = input.getAttribute('data-k');
          state.items[i][k] = (k === 'qty' || k === 'price') ? num(input.value) : input.value;
          var amtEl = $('[data-amt]', row);
          if (amtEl) amtEl.textContent = fmtMoney(num(state.items[i].qty) * num(state.items[i].price));
          updateTotals();
          renderSheet();
          scheduleDraft();
        });
      });
      var del = $('[data-act="del"]', row);
      if (del) del.addEventListener('click', function () {
        if (state.items.length === 1) {
          state.items = [{ desc: '', qty: 1, unit: '', price: 0 }];
        } else {
          state.items.splice(i, 1);
        }
        renderItems(); updateTotals(); renderSheet(); scheduleDraft();
        setMsg('');
      });
    });
  }

  function addItem() {
    state.items.push({ desc: '', qty: 1, unit: '', price: 0 });
    renderItems(); updateTotals(); renderSheet(); scheduleDraft();
    var rows = $$('.t-item', itemsEl);
    var last = rows[rows.length - 1];
    if (last) {
      var input = $('.t-item-desc', last);
      if (input) input.focus();
    }
  }

  /* ── 합계 패널 ────────────────────────────────────── */

  function totalsRowsHTML(t) {
    var info = docInfo();
    var rows = [];
    rows.push('<div><dt>' + esc(T.subtotal) + '</dt><dd>' + esc(fmtMoney(t.subtotal)) + '</dd></div>');
    if (t.discount > 0) {
      rows.push('<div><dt>' + esc(T.discount) + discountNote() + '</dt><dd>−' + esc(fmtMoney(t.discount)) + '</dd></div>');
    }
    rows.push('<div><dt>' + esc(T.net) + '</dt><dd>' + esc(fmtMoney(t.net)) + '</dd></div>');
    rows.push('<div><dt>' + esc(T.tax) + taxNote() + '</dt><dd>' + esc(fmtMoney(t.tax)) + '</dd></div>');
    rows.push('<div class="is-total"><dt>' + esc(info.total) + '</dt><dd>' + esc(fmtMoney(t.total)) + '</dd></div>');
    if (state.doc !== 'receipt') {
      if (t.deposit > 0) rows.push('<div><dt>' + esc(info.deposit) + '</dt><dd>−' + esc(fmtMoney(t.deposit)) + '</dd></div>');
      rows.push('<div class="is-balance"><dt>' + esc(info.balance) + '</dt><dd>' + esc(fmtMoney(t.balance)) + '</dd></div>');
    }
    return rows.join('');
  }

  function discountNote() {
    if (state.discountType === 'pct') {
      var p = clamp(num(state.discountValue), 0, 100);
      return p ? ' (' + p + '%)' : '';
    }
    return '';
  }

  function taxNote() {
    var r = clamp(num(state.taxRate), 0, 100);
    return r ? ' (' + r + '%)' : '';
  }

  function updateTotals() {
    if (!totalsEl) return;
    totalsEl.innerHTML = totalsRowsHTML(compute());
    $$('.t-item', itemsEl || document).forEach(function (row) {
      var i = Number(row.getAttribute('data-i'));
      var it = state.items[i];
      if (!it) return;
      var amtEl = $('[data-amt]', row);
      if (amtEl) amtEl.textContent = fmtMoney(num(it.qty) * num(it.price));
    });
  }

  /* ── 미리보기 문서 ────────────────────────────────── */

  function sheetHTML() {
    var info = docInfo();
    var t = compute();
    var bizName = state.biz.name || T.bizFallback;
    var clientName = state.client.name || T.clientFallback;

    var bizLines = [];
    if (state.biz.address) bizLines.push(esc(state.biz.address));
    var contact = [state.biz.phone, state.biz.email].filter(Boolean).map(esc).join(' · ');
    if (contact) bizLines.push(contact);
    if (state.biz.regno) bizLines.push(esc(T.regno) + ' ' + esc(state.biz.regno));

    var metaRows = '';
    if (state.number) metaRows += '<div><dt>' + esc(info.number) + '</dt><dd>' + esc(state.number) + '</dd></div>';
    if (state.issueDate) metaRows += '<div><dt>' + esc(info.date) + '</dt><dd>' + esc(fmtDate(state.issueDate)) + '</dd></div>';
    if (state.doc !== 'receipt' && state.dueDate) metaRows += '<div><dt>' + esc(info.due) + '</dt><dd>' + esc(fmtDate(state.dueDate)) + '</dd></div>';
    if (state.doc === 'receipt' && state.payMethod) metaRows += '<div><dt>' + esc(T.method) + '</dt><dd>' + esc(state.payMethod) + '</dd></div>';

    var partyLines = [];
    if (state.client.person) partyLines.push(esc(state.client.person));
    if (state.client.address) partyLines.push(esc(state.client.address));
    var clientContact = [state.client.phone, state.client.email].filter(Boolean).map(esc).join(' · ');
    if (clientContact) partyLines.push(clientContact);

    var rows = '';
    var shown = 0;
    state.items.forEach(function (it, i) {
      var amount = num(it.qty) * num(it.price);
      if (!it.desc && !amount) return;
      shown++;
      rows += '<tr>' +
        '<td>' + (esc(it.desc) || '&nbsp;') + '</td>' +
        '<td class="num">' + esc(fmtQty(it.qty)) + '</td>' +
        '<td class="unit">' + esc(it.unit) + '</td>' +
        '<td class="num">' + esc(fmtMoney(num(it.price))) + '</td>' +
        '<td class="num">' + esc(fmtMoney(amount)) + '</td>' +
      '</tr>';
    });
    if (!shown) {
      rows = '<tr><td colspan="5" style="color:#7a8492;padding:14px 0">' + esc(T.emptyItem) + '</td></tr>';
    }

    var totalRows = '';
    totalRows += '<div><dt>' + esc(T.subtotal) + '</dt><dd>' + esc(fmtMoney(t.subtotal)) + '</dd></div>';
    if (t.discount > 0) totalRows += '<div><dt>' + esc(T.discount) + esc(discountNote()) + '</dt><dd>−' + esc(fmtMoney(t.discount)) + '</dd></div>';
    if (t.discount > 0) totalRows += '<div><dt>' + esc(T.net) + '</dt><dd>' + esc(fmtMoney(t.net)) + '</dd></div>';
    if (t.tax > 0) totalRows += '<div><dt>' + esc(T.tax) + esc(taxNote()) + '</dt><dd>' + esc(fmtMoney(t.tax)) + '</dd></div>';
    totalRows += '<div class="is-total"><dt>' + esc(info.total) + '</dt><dd>' + esc(fmtMoney(t.total)) + '</dd></div>';
    if (state.doc !== 'receipt') {
      if (t.deposit > 0) totalRows += '<div><dt>' + esc(info.deposit) + '</dt><dd>−' + esc(fmtMoney(t.deposit)) + '</dd></div>';
      totalRows += '<div class="is-balance"><dt>' + esc(info.balance) + '</dt><dd>' + esc(fmtMoney(t.balance)) + '</dd></div>';
    }

    var blocks = '';
    if (state.notes) blocks += '<div class="sheet-block"><p class="sheet-label">' + esc(T.notes) + '</p><p>' + esc(state.notes) + '</p></div>';
    if (state.biz.pay) blocks += '<div class="sheet-block"><p class="sheet-label">' + esc(T.pay) + '</p><p>' + esc(state.biz.pay) + '</p></div>';
    if (state.terms) blocks += '<div class="sheet-block"><p class="sheet-label">' + esc(T.terms) + '</p><p>' + esc(state.terms) + '</p></div>';

    var sign = '';
    if (state.doc === 'estimate') {
      sign = '<div class="sheet-sign">' +
        '<div><span>' + esc(T.issuer) + '</span></div>' +
        '<div><span>' + esc(T.clientSign) + '</span></div>' +
      '</div>';
    } else if (state.doc === 'invoice') {
      sign = '<div class="sheet-sign"><div><span>' + esc(T.issuer) + '</span></div></div>';
    } else {
      sign = '<div class="sheet-stamp">' + esc(T.paid) + '</div>' +
        '<div class="sheet-sign"><div><span>' + esc(T.issuer) + '</span></div></div>';
    }

    return '' +
      '<div class="sheet-top">' +
        '<div class="sheet-biz">' +
          '<p class="sheet-biz-name">' + esc(bizName) + '</p>' +
          bizLines.map(function (l) { return '<p class="sheet-biz-meta">' + l + '</p>'; }).join('') +
        '</div>' +
        '<div class="sheet-kind">' +
          '<p class="sheet-kind-name">' + esc(info.sheet) + '</p>' +
          '<dl class="sheet-meta">' + metaRows + '</dl>' +
        '</div>' +
      '</div>' +
      '<div class="sheet-party">' +
        '<div class="sheet-party-main">' +
          '<p class="sheet-label">' + esc(T.billTo) + '</p>' +
          '<p class="sheet-client-name">' + esc(clientName) + '</p>' +
          (partyLines.length ? '<p class="sheet-party-lines">' + partyLines.join('<br>') + '</p>' : '') +
        '</div>' +
        '<div class="sheet-amount">' +
          '<p class="sheet-amount-label">' + esc(info.amount) + '</p>' +
          '<p class="sheet-amount-value">' + esc(fmtMoney(state.doc === 'invoice' ? t.balance : t.total)) + '</p>' +
        '</div>' +
      '</div>' +
      '<table class="sheet-table">' +
        '<thead><tr>' +
          '<th>' + esc(T.itemDesc) + '</th>' +
          '<th class="num">' + esc(T.itemQty) + '</th>' +
          '<th class="unit">' + esc(T.itemUnit) + '</th>' +
          '<th class="num">' + esc(T.itemPrice) + '</th>' +
          '<th class="num">' + esc(T.itemAmount) + '</th>' +
        '</tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
      '</table>' +
      '<div class="sheet-totals"><dl>' + totalRows + '</dl></div>' +
      (blocks ? '<div class="sheet-blocks">' + blocks + '</div>' : '') +
      sign;
  }

  function fmtQty(q) {
    var n = num(q);
    if (!n) return '0';
    return Math.round(n * 1000) / 1000 + '';
  }

  function renderSheet() {
    if (sheetEl) sheetEl.innerHTML = sheetHTML();
    var al = document.getElementById('amount-label');
    if (al) al.textContent = docInfo().amount;
  }

  /* ── 업종 프리셋 ──────────────────────────────────── */

  function renderPresets() {
    var wrap = document.getElementById('presets');
    if (!wrap) return;
    wrap.innerHTML = PRESETS.map(function (p) {
      var main = p.label[LANG];
      var alt = p.label[LANG === 'ko' ? 'en' : 'ko'];
      return '<button type="button" class="t-preset" data-preset="' + p.id + '" aria-pressed="false">' +
        esc(main) + '<span>' + esc(alt) + '</span></button>';
    }).join('');

    $$('[data-preset]', wrap).forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });
  }

  function applyPreset(id) {
    var p = null;
    PRESETS.forEach(function (x) { if (x.id === id) p = x; });
    if (!p) return;
    var data = p[LANG];
    lastSnapshot = clone({
      items: state.items,
      taxRate: state.taxRate,
      notes: state.notes,
      terms: state.terms,
      discountType: state.discountType,
      discountValue: state.discountValue,
      deposit: state.deposit
    });

    state.items = data.items.map(function (it) {
      return { desc: it.desc, qty: it.qty, unit: it.unit, price: it.price };
    });
    state.taxRate = data.tax;
    state.notes = data.notes;
    state.terms = data.terms;
    activePreset = id;

    $$('[data-preset]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-preset') === id ? 'true' : 'false');
    });

    syncForm();
    renderItems();
    updateTotals();
    renderSheet();
    scheduleDraft();
    setMsg(p.label[LANG] + ' — ' + T.presetApplied, function () {
      if (!lastSnapshot) return;
      state.items = lastSnapshot.items;
      state.taxRate = lastSnapshot.taxRate;
      state.notes = lastSnapshot.notes;
      state.terms = lastSnapshot.terms;
      state.discountType = lastSnapshot.discountType;
      state.discountValue = lastSnapshot.discountValue;
      state.deposit = lastSnapshot.deposit;
      lastSnapshot = null;
      activePreset = '';
      $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      syncForm(); renderItems(); updateTotals(); renderSheet(); scheduleDraft();
      setMsg(T.undone);
    });
  }

  /* ── 저장 · 불러오기 ──────────────────────────────── */

  function scheduleDraft() {
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 400);
  }

  function saveDraft() {
    write(KEY_DRAFT, state);
  }

  function renderDocs() {
    var sel = document.getElementById('saved-select');
    var del = document.getElementById('btn-delete');
    if (!sel) return;
    if (!savedDocs.length) {
      sel.innerHTML = '<option value="">' + esc(T.noDocs) + '</option>';
      sel.disabled = true;
      if (del) del.disabled = true;
      return;
    }
    sel.innerHTML = savedDocs.map(function (d, i) {
      return '<option value="' + i + '">' + esc(d.label) + '</option>';
    }).join('');
    sel.disabled = false;
    if (del) del.disabled = false;
  }

  function saveDocument() {
    var t = compute();
    var hasContent = !!state.client.name || state.items.some(function (it) { return !!it.desc; });
    if (!hasContent) { setMsg(T.saveEmpty); return; }
    var label = [
      state.client.name || T.clientFallback,
      state.number || '',
      fmtMoney(t.total)
    ].filter(Boolean).join(' · ');
    savedDocs.unshift({
      id: Date.now(),
      savedAt: new Date().toISOString(),
      label: label,
      state: clone(state)
    });
    if (savedDocs.length > 8) savedDocs = savedDocs.slice(0, 8);
    write(KEY_DOCS, savedDocs);
    renderDocs();
    setMsg(T.saved);
  }

  function loadDocument(idx) {
    var d = savedDocs[idx];
    if (!d) { setMsg(T.noDocsPick); return; }
    state = normalize(d.state);
    activePreset = '';
    $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    syncForm(); updateDocUI(); renderItems(); updateTotals(); renderSheet(); scheduleDraft();
    setMsg(T.loaded);
  }

  function deleteDocument(idx) {
    if (!savedDocs[idx]) return;
    savedDocs.splice(idx, 1);
    write(KEY_DOCS, savedDocs);
    renderDocs();
    setMsg(T.deleted);
  }

  function newDocument() {
    if (typeof window.confirm === 'function' && !window.confirm(T.confirmNew)) return;
    var biz = state.biz;
    state = defaultState();
    var saved = read(KEY_BIZ, null);
    if (saved && typeof saved === 'object') {
      ['name', 'person', 'phone', 'email', 'address', 'regno', 'pay'].forEach(function (k) {
        if (typeof saved[k] === 'string' && saved[k]) state.biz[k] = saved[k];
      });
    } else {
      state.biz = biz;
    }
    activePreset = '';
    lastSnapshot = null;
    $$('[data-preset]').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
    syncForm(); updateDocUI(); renderItems(); updateTotals(); renderSheet(); saveDraft();
    setMsg(T.newDone);
  }

  /* ── 문서 종류 전환 ───────────────────────────────── */

  function setDocType(type) {
    if (!D[type] || type === state.doc) return;
    var oldPrefix = docInfo().prefix;
    state.doc = type;
    if (state.number && state.number.indexOf(oldPrefix + '-') === 0) {
      state.number = state.number.replace(oldPrefix + '-', D[type].prefix + '-');
      var numEl = document.getElementById('doc-number');
      if (numEl) numEl.value = state.number;
    }
    updateDocUI();
    updateTotals();
    renderSheet();
    scheduleDraft();
    setMsg('');
  }

  /* ── 인쇄 ─────────────────────────────────────────── */

  function printDoc() {
    renderSheet();
    var info = docInfo();
    var original = document.title;
    var parts = [info.sheet, state.number, state.client.name].filter(Boolean);
    document.title = parts.join(' — ');
    var restore = function () {
      document.title = original;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    setTimeout(restore, 60000);
  }

  /* ── 업종 롱테일 페이지 기본 프리셋 ─────────────── */

  function stateIsEmpty(s) {
    if (!s) return true;
    var hasItem = Array.isArray(s.items) && s.items.some(function (it) {
      return it && (it.desc || (num(it.qty) * num(it.price)));
    });
    var hasClient = s.client && (s.client.name || s.client.person || s.client.phone || s.client.email || s.client.address);
    return !hasItem && !hasClient && !s.notes && !s.terms;
  }

  function isSampleUntouched(s) {
    if (!s || !Array.isArray(s.items)) return false;
    for (var pi = 0; pi < PRESETS.length; pi++) {
      var data = PRESETS[pi][LANG];
      if (s.items.length !== data.items.length) continue;
      var ok = true;
      for (var i = 0; i < data.items.length; i++) {
        var a = s.items[i], b = data.items[i];
        if (!a || a.desc !== b.desc || num(a.qty) !== num(b.qty) || a.unit !== b.unit || num(a.price) !== num(b.price)) { ok = false; break; }
      }
      if (ok && num(s.taxRate) === num(data.tax) && s.notes === data.notes && s.terms === data.terms) return true;
    }
    return false;
  }

  /* ── 시작 ─────────────────────────────────────────── */

  function init() {
    itemsEl = document.getElementById('items');
    totalsEl = document.getElementById('totals');
    sheetEl = document.getElementById('sheet');
    msgEl = document.getElementById('doc-msg');
    if (!itemsEl || !totalsEl || !sheetEl) return;

    var draft = read(KEY_DRAFT, null);
    var savedBiz = read(KEY_BIZ, null);
    if (draft) {
      state = normalize(draft);
      if (savedBiz && typeof savedBiz === 'object' && !state.biz.name) {
        ['name', 'person', 'phone', 'email', 'address', 'regno', 'pay'].forEach(function (k) {
          if (typeof savedBiz[k] === 'string') state.biz[k] = savedBiz[k];
        });
      }
    } else if (savedBiz && typeof savedBiz === 'object') {
      ['name', 'person', 'phone', 'email', 'address', 'regno', 'pay'].forEach(function (k) {
        if (typeof savedBiz[k] === 'string') state.biz[k] = savedBiz[k];
      });
    }

    bindFields();
    renderPresets();
    renderDocs();
    syncForm();
    updateDocUI();
    renderItems();
    updateTotals();
    renderSheet();

    $$('[data-doc]').forEach(function (btn) {
      btn.addEventListener('click', function () { setDocType(btn.getAttribute('data-doc')); });
    });

    var addBtn = document.getElementById('btn-add-item');
    if (addBtn) addBtn.addEventListener('click', addItem);

    var printBtn = document.getElementById('btn-print');
    if (printBtn) printBtn.addEventListener('click', printDoc);

    var saveBtn = document.getElementById('btn-save');
    if (saveBtn) saveBtn.addEventListener('click', saveDocument);

    var newBtn = document.getElementById('btn-new');
    if (newBtn) newBtn.addEventListener('click', newDocument);

    var sel = document.getElementById('saved-select');
    if (sel) sel.addEventListener('change', function () {
      if (sel.value === '') return;
      loadDocument(Number(sel.value));
    });

    var delBtn = document.getElementById('btn-delete');
    if (delBtn) delBtn.addEventListener('click', function () {
      var s = document.getElementById('saved-select');
      var idx = s && s.value !== '' ? Number(s.value) : 0;
      deleteDocument(idx);
    });

    // 업종 롱테일 페이지(CFG.preset)는 처음 열 때 해당 업종 프리셋을 기본 선택.
    // 사용자가 직접 고친 초안이 있으면 덮어쓰지 않는다.
    var pagePreset = typeof CFG.preset === 'string' ? CFG.preset : '';
    if (pagePreset) {
      var presetExists = PRESETS.some(function (x) { return x.id === pagePreset; });
      if (presetExists && (!draft || stateIsEmpty(state) || isSampleUntouched(state))) {
        applyPreset(pagePreset);
      }
    }

    window.addEventListener('beforeprint', renderSheet);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
