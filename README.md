# 월가 & 코인 데일리 (WallSt & Coin Daily)

미국 증시 · 반도체 · 가상자산 데일리 브리핑 블로그입니다. 한국어판과 영문판(`/en/`)을 함께 운영합니다.
GitHub Pages(브랜치 `main`, 루트)로 배포됩니다.

- 한국어: https://mj-kiyo.github.io/
- English: https://mj-kiyo.github.io/en/
- 호스팅: GitHub Pages (정적, 빌드 과정 없음)

## 파일 구조

```
index.html                                  홈 (오늘의 브리핑 2장 + 카테고리 필터가 붙은 글 목록)
about.html                                  소개 및 편집 원칙
privacy.html                                개인정보처리방침
posts/YYYY-MM-DD-<slug>.html                개별 글 (한국어)
en/index.html                               영문 홈
en/about.html                               영문 소개 및 편집 원칙
en/privacy.html                             영문 개인정보처리방침
en/posts/YYYY-MM-DD-<slug>.html             개별 글 (영문) — 한국어판과 같은 파일명
tools/ai-cost/index.html                    웹툴 01 — AI API 비용 계산기 (한국어)
en/tools/ai-cost/index.html                 웹툴 01 — AI API Cost Calculator (영문)
tools/estimate/index.html                   웹툴 02 — 견적서·인보이스 생성기 (한국어)
en/tools/estimate/index.html                웹툴 02 — Estimate & Invoice Generator (영문)
tools/biz-calc/index.html                   웹툴 03 — 소상공인 세금·서류 묶음 (한국어 전용, 영문판 없음)
tools/freelance-rate/index.html             웹툴 04 — 프리랜서 시급·세금 역산 계산기 (한국어)
en/tools/freelance-rate/index.html          웹툴 04 — Freelance Rate & Tax Calculator (영문)
404.html                                    없는 페이지 안내
style.css                                   공통 스타일 (라이트/다크 자동, 두 언어 공용)
assets/ai-cost-tool.css, ai-cost-tool.js    웹툴 01 전용 스타일·계산 로직 (단가표는 JS 상단 MODELS에 한곳에 모여 있다)
assets/estimate-tool.css, estimate-tool.js  웹툴 02 전용 스타일·계산 로직 (업종 프리셋·문구는 JS 상단 PRESETS·TXT에 모여 있다)
assets/biz-calc-tool.css, biz-calc-tool.js  웹툴 03 전용 스타일·계산 로직 (기준금액·부가가치율은 JS 상단 LIMIT_SIMPLE·LIMIT_EXEMPT·INDUSTRIES에 모여 있다. 문서 서식·인쇄 CSS는 estimate-tool.css를 그대로 쓴다)
assets/freelance-rate-tool.css, .js        웹툴 04 전용 스타일·계산 로직 (미국 SE율·한국 종합소득세 구간은 JS 상단 US_SE_BASE·US_SE_RATE·KR_BRACKETS에 모여 있다)
scripts/ping_indexnow.py                    IndexNow 즉시 색인 제출 유틸 + 루트의 {KEY}.txt(IndexNow 키 파일)
assets/images/                              글 커버·삽화 (16:9) — YYYY-MM-DD-cover.png(월가·코인), YYYY-MM-DD-ai-cover.png(AI 브리핑), logo-512.png은 구조화 데이터 publisher 로고
feed.xml                                    RSS 2.0 피드 (한국어)
en/feed.xml                                 RSS 2.0 피드 (영문)
robots.txt, sitemap.xml                     검색엔진용
.nojekyll                                   Jekyll 처리 생략
```

## 새 글 발행 절차

1. `posts/YYYY-MM-DD-<slug>.html` 파일을 만든다. 기존 글(`posts/2026-12-14-global-market-brief.html`)을 복사해
   제목, `meta description`, `canonical`, `og:*`, JSON-LD, 본문만 바꾸면 된다.
2. `index.html`에서
   - `.card--featured` 블록을 새 글로 교체(가장 최근 글). 하루에 두 편(월가·코인, AI 브리핑)이 올라가므로
     `.featured-duo` 안의 카드 두 장을 각 주제 최신 글로 바꾼다,
   - `.post-list`의 맨 위에 새 글 항목을 추가(`<li data-cat="market">` 또는 `data-cat="ai"`, `.t` 안에 `.tag` 배지),
   - 히어로의 `.eyebrow` 날짜를 오늘 날짜로 바꾼다.
   - 상단 `.snap`(마켓 스냅샷 스트립)의 8개 수치와 `snap-basis` 기준 시각을 새 글 기준으로 갱신한다.
     두 언어판(`index.html`, `en/index.html`)을 같은 값으로 맞춘다.
3. `sitemap.xml`에 새 글 URL(한국어·영문 각각)을 추가하고, `index.html`의 `lastmod`를 갱신한다.
4. `feed.xml` 맨 위에 새 글 `<item>`을 추가하고 채널의 `lastBuildDate`·`pubDate`를 새 글 작성 시각으로 바꾼다.
   항목은 최근 20개까지만 남기고, 20개를 넘으면 맨 아래 항목부터 지운다.
5. 배포 전에 아래 **RSS·구조화 데이터 갱신 체크리스트**를 훑는다.
6. 커밋 후 `main`에 푸시한다. Pages가 1~2분 안에 자동 반영한다.

## 영문판(`/en/`) 발행 절차

영문판은 별도 빌드 없이 같은 파일을 손으로 맞춘다. 한국어 글 하나에 영문 글 하나가 짝을 이룬다.

1. 한국어 글을 먼저 발행하고, 같은 파일명으로 `en/posts/YYYY-MM-DD-<slug>.html`을 만든다.
   파일명을 같게 두면 나중에 언어별 URL을 기계적으로 맞추기 쉽다.
2. 영문 글에는 **한국어 글과 똑같은 수치**만 쓴다. 새 숫자를 만들지 않는다.
   기준 시각(장중/종가, 시간대)을 영문으로 옮겨 적고, 통화는 `won`·`dollar`를 붙여 단위를 분명히 한다.
3. 두 글의 머리말에 서로를 가리키는 `hreflang` 3줄을 넣는다.

   ```html
   <link rel="alternate" hreflang="ko" href="https://mj-kiyo.github.io/posts/2026-12-14-global-market-brief.html">
   <link rel="alternate" hreflang="en" href="https://mj-kiyo.github.io/en/posts/2026-12-14-global-market-brief.html">
   <link rel="alternate" hreflang="x-default" href="https://mj-kiyo.github.io/posts/2026-12-14-global-market-brief.html">
   ```

4. 헤더의 언어 전환 링크를 서로 맞춘다.
   - 한국어 페이지: `<a class="lang" href="./en/" …>EN</a>` (글에서는 `../en/posts/<slug>.html`)
   - 영문 페이지: `<a class="lang" href="../index.html" …>KR</a>` (글에서는 `../../posts/<slug>.html`)
5. `en/index.html`에서도 `.card--featured`, `.post-list`, `.eyebrow`, `.snap`을 한국어판과 같은 순서·값으로 갱신한다.
6. `sitemap.xml`에 영문 URL을 추가하고 `xhtml:link` 대체 링크를 붙인다.
7. 정적 페이지(`about`, `privacy`) 내용을 고칠 때는 한국어판과 영문판을 같은 날 함께 고치고,
   두 페이지 하단의 최종 수정일도 같이 바꾼다.

## RSS·구조화 데이터 갱신 체크리스트 (매일 자동 발행 시)

글 하나를 발행할 때 손대는 파일은 모두 7개다.
`posts/…`, `en/posts/…`, `index.html`, `en/index.html`, `feed.xml`, `en/feed.xml`, `sitemap.xml`.

### 1. 각 글 페이지 `<head>`에 반드시 들어갈 것

| 항목 | 값 / 규칙 |
| --- | --- |
| `<title>` | 글 제목 + 검색어(반도체, 연준 금리, 원달러 환율, 마이크론 실적 등) + `\| 월가 & 코인 데일리` |
| `<meta name="description">` | 120~160자, 핵심 수치·고유명사 포함. 영문판은 같은 내용을 영문으로 |
| `<meta name="keywords">` | 본문에 실제로 나온 용어 6~8개. 없는 종목·지수는 넣지 않는다 |
| `canonical`·`hreflang` 3줄 | 절대 URL. ko / en / x-default |
| RSS 자동 발견 | `<link rel="alternate" type="application/rss+xml" … href="../feed.xml">` (영문 글은 그대로 `../feed.xml` = `/en/feed.xml`) |
| `og:title`·`og:description`·`og:type=article`·`og:url` | og:title은 h1과 같은 문장 |
| `og:image` | `https://mj-kiyo.github.io/assets/images/YYYY-MM-DD-cover.png` (절대 URL) |
| `og:image:width`·`og:image:height` | 실제 PNG 픽셀 값. 현재 커버는 1672×941 |
| `og:image:alt` | 커버 이미지를 설명하는 한 문장 |
| `article:published_time`·`article:section`·`article:tag` | ISO 8601 (+09:00), 태그 3~4개 |
| `twitter:card` | `summary_large_image` (고정) + `twitter:title`·`twitter:description`·`twitter:image`·`twitter:image:alt` |

### 2. JSON-LD (글 페이지)

`NewsArticle` 하나를 둔다. `BlogPosting`도 허용되지만, 구글 뉴스·디스커버 노출에는 `NewsArticle`이 맞다.

- `@id`: 글 URL + `#article`, `mainEntityOfPage.@id`: 글 URL
- `headline`: h1과 같은 문장, `description`: meta description과 같은 문장
- `datePublished`·`dateModified`: `2026-12-14T13:40:00+09:00` 형식. 고치면 dateModified만 올린다
- `inLanguage`: `ko-KR` / `en`
- `image`: `ImageObject`로 URL·width·height를 함께 적는다 (문자열만 적으면 썸네일이 안 잡힌다)
- `publisher`: 같은 페이지 안에 `Organization`을 풀어 쓴다. `logo`는 `/assets/images/logo-512.png`(512×512).
  `@id`는 `https://mj-kiyo.github.io/#publisher`로 홈과 맞춘다
- `isPartOf`: `https://mj-kiyo.github.io/#website` (영문 글도 같은 @id)
- `keywords`·`about`: 본문 용어만

홈(`index.html`, `en/index.html`)은 `@graph`로 `WebSite` + `Organization` + `ItemList`(최근 글 `BlogPosting`)를 둔다.
새 글이 늘면 `ItemList`의 `numberOfItems`와 `itemListElement`도 함께 늘린다.

### 3. 피드(`feed.xml`, `en/feed.xml`)

- 채널: `title`·`link`·`description`(150~200자)·`language`·`lastBuildDate`·`atom:link rel="self"`·`image`
- 항목: `title`(h1), `link`(절대 URL), `guid isPermaLink="true"`, `description`(핵심 수치를 담은 2~3문장),
  `content:encoded`(핵심 요약 HTML + 전문 링크), `category` 3~6개, `pubDate`(RFC 822, `Mon, 14 Dec 2026 13:40:00 +0900`),
  `enclosure`(커버 PNG, `length`는 바이트 수)
- 두 피드는 같은 글을 각자의 언어로만 담는다. 한국어 피드에 영문 제목을 넣지 않는다.
- `lastBuildDate`는 글 발행 시각보다 앞서면 안 된다.

### 4. 배포 전 검증

```bash
python3 -c "import xml.etree.ElementTree as E,sys;[E.parse(f) for f in sys.argv[1:]]" feed.xml en/feed.xml sitemap.xml   # XML 문법
python3 -c "import json,re,sys;[json.loads(b) for f in sys.argv[1:] for b in re.findall(r'<script type=\"application/ld\+json\">(.*?)</script>', open(f).read(), re.S)]" index.html en/index.html posts/*.html en/posts/*.html   # JSON-LD 파싱
curl -s -o /dev/null -w '%{http_code}\n' https://mj-kiyo.github.io/feed.xml
curl -s -o /dev/null -w '%{http_code}\n' https://mj-kiyo.github.io/en/feed.xml
```

배포 후 `feed.xml`, `en/feed.xml`, 홈·영문 홈, 두 글 URL이 모두 200인지 확인한다.
`gh api repos/MJ-Kiyo/MJ-Kiyo.github.io/pages --jq .status`가 `built`인지도 본다 (푸시 직후에는 `building`).

### 5. 최초 1회 제출(다시 하지 않아도 됨)

- 네이버 서치어드바이저 → 사이트 `https://mj-kiyo.github.io/` 등록 → RSS 제출에 `feed.xml`
- 구글 서치콘솔 → `sitemap.xml` 제출 (RSS는 보조)
- Feedly 등 리더에 `https://mj-kiyo.github.io/feed.xml`, `…/en/feed.xml` 추가

## 웹툴 (tools/)

무료 웹툴 네 개를 운영한다. 모두 백엔드 없는 정적 파일이고, 홈의 `#tools` 섹션과 내비게이션 ‘웹툴’(`./index.html#tools`)에서 연결된다.

| 웹툴 | 한국어 | 영문 | 전용 자산 |
| --- | --- | --- | --- |
| 01 AI API 비용 계산기 | `tools/ai-cost/` | `en/tools/ai-cost/` | `assets/ai-cost-tool.css`·`.js` |
| 02 견적서·인보이스 생성기 | `tools/estimate/` | `en/tools/estimate/` | `assets/estimate-tool.css`·`.js` |
| 03 소상공인 세금·서류 묶음 | `tools/biz-calc/` | 없음(한국 세법 전용) | `assets/biz-calc-tool.css`·`.js` + `estimate-tool.css` |
| 04 프리랜서 시급·세금 역산 계산기 | `tools/freelance-rate/` | `en/tools/freelance-rate/` | `assets/freelance-rate-tool.css`·`.js` |

- 견적서·인보이스 생성기는 한 쌍의 HTML(`tools/estimate/`, `en/tools/estimate/`)이 같은 `assets/estimate-tool.js`·`.css`를 쓰고, 페이지마다 `<script>window.ESTIMATE_I18N = { lang: 'ko' | 'en' }</script>`로 언어만 바꿔 준다. 문서 종류별 표기는 JS의 `DOCS`, 화면 문구는 `TXT`, 업종 프리셋은 `PRESETS`에 모여 있으니 문구·샘플 단가를 고칠 때는 그 세 곳만 손보면 된다.
- 소상공인 세금·서류 묶음(`tools/biz-calc/`)은 한국 세법이 대상이라 영문판을 두지 않는다. 그래서 이 페이지만 헤더에 언어 전환 링크가 없고, `hreflang` 대신 `canonical`만 둔다. 네 탭(부가세 계산기·3.3% 원천징수·세금계산서 역산·거래명세서)을 한 페이지에서 `role="tab"`으로 전환하며, 계산 기준값은 JS 상단 `LIMIT_SIMPLE`(1억 400만 원)·`LIMIT_EXEMPT`(4,800만 원)·`INDUSTRIES`(업종별 부가가치율)에 모여 있다. 법령이 바뀌면 이 세 곳과 본문 표·FAQ의 조문 표기를 함께 고친다.
- 웹툴 03의 문서 서식(거래명세서 미리보기·인쇄)은 `estimate-tool.css`의 `sheet-*` 클래스와 `@media print` 규칙을 그대로 재사용한다. 2호의 엔진을 그대로 쓰므로, 인쇄 규칙을 고칠 때는 두 웹툴을 함께 확인한다.
- 웹툴 04(`tools/freelance-rate/`, `en/tools/freelance-rate/`)는 같은 `assets/freelance-rate-tool.js`·`.css`를 쓰고 페이지 `lang`에 따라 갈린다. 영문판은 미국 자영업세(순이익의 92.35%에 15.3%, 절반 소득세 공제)와 연방+주 실효소득세율, 국문판은 3.3% 원천징수 모드와 종합소득세 누진세율(소득세법 제55조, 지방소득세 10%) 모드를 쓴다. 세율·구간은 JS 상단 상수(`US_SE_BASE`, `US_SE_RATE`, `US_INCOME_RATE`, `KR_BRACKETS`, `KR_WH_RATE`)와 두 페이지의 표·FAQ를 함께 고친다.
- 모든 웹툴 페이지와 자산 파일은 매일 발행에서 건드리지 않는다. 내비게이션 링크, `sitemap.xml`의 열여덟 개 웹툴 URL, `llms.txt`의 `## Tools` 열여덟 줄을 다시 만들 때도 빠뜨리지 않는다.
- 웹툴의 CSS를 고치면 해당 HTML의 `?v=` 값도 함께 올린다. 현재 `estimate-tool.css`·`estimate-tool.js` 값은 `?v=20261217-1`, `biz-calc-tool.css` 값은 `?v=20261217-1`·`biz-calc-tool.js` 값은 `?v=20261217-2`, `freelance-rate-tool.css` 값은 `?v=20261219-1`·`freelance-rate-tool.js` 값은 `?v=20261219-2`. 공통 `style.css`는 `?v=20261219-4`, `affiliates.css`·`affiliates.js`는 `?v=20261219-2`.

## 제휴(어필리에이트) 슬롯

- 공통 파일은 `assets/affiliates.json`(설정·문구), `assets/affiliates.js`(렌더러), `assets/affiliates.css`(카드 스타일·인쇄 숨김) 세 개다. 모든 페이지에서 상대 경로(`../assets/affiliates.css?v=20261219-2`, `../assets/affiliates.js?v=20261219-2` 등)로 불러온다.
- 각 페이지에는 `<div class="aff-slot" data-aff-slot="..." data-aff-lang="ko|en"></div>` 한 줄을 둔다. JS가 `affiliates.json`의 `slots[<id>]`를 보고, 해당 프로그램의 `url`이 비어 있으면 아무것도 그리지 않고 슬롯을 `hidden` 처리한다(빈 div는 CSS `.aff-slot:empty { display:none }`).
- **제휴 링크를 받으면 `assets/affiliates.json`의 `programs.<key>.url` 값만 채우고 커밋·푸시하면 된다.** 코드·HTML은 다시 손댈 필요가 없다. 모든 `url`은 받기 전까지 `""`로 둔다.
- 슬롯 ID: 영문 견적 9종 `estimate-en-hub`·`estimate-en-roofing`·`-hvac`·`-plumbing`·`-painting`·`-electrical`·`-landscaping`·`-cleaning`·`-handyman`, 국문 견적 `estimate-ko`, 소상공인 `bizcalc-ko-hub`·`bizcalc-ko-vat`·`bizcalc-ko-wh`·`bizcalc-ko-st`, AI 비용 `aicost-ko`·`aicost-en`, 프리랜서 단가 `freelance-ko`·`freelance-en`, 블로그 `market-post-ko`·`market-post-en`·`ai-post-ko`·`ai-post-en`.
- `freelance-en` 슬롯은 1차 `wise`, 대체 `invoiceninja`(현재 활성 URL), 보조 `payoneer` 순서다. Wise·Payoneer는 `programs`에 이름과 CTA만 있고 `url`이 비어 있어 지금은 Invoice Ninja 카드만 보이며, 링크를 받으면 `url`만 채우면 된다. `freelance-ko`는 1차 `kr-tax-refund-cpa`, 대체 `coupang-book-freelance`, 보조 `coupang-invoice-forms`다.
- 블로그 글 본문의 인라인 웹툴 카드(`<aside class="tool-box" data-tool="…">`)는 제휴 슬롯과 별개인 내부 링크 박스로, 스타일은 `affiliates.css`의 `.tool-box`, 클릭 추적은 `affiliates.js`의 GA4 `tool_click` 이벤트를 쓴다. 링크는 정적 HTML로 들어가고 `rel="sponsored"`를 붙이지 않는다.
- 국문 세금 슬롯(`estimate-ko`, `bizcalc-ko-hub`, `bizcalc-ko-vat`, `bizcalc-ko-wh`)은 1차 `program`(국내 CPA 캠페인)이 비어 있으면 `fallback`(쿠팡 상품)으로 자동 대체되고, CPA 링크가 들어오면 1차 카드 + 쿠팡 보조 텍스트 링크로 바뀐다.
- 카드에는 `광고 · 제휴`/`Ad · Affiliate` 배지, 고지 문구(`disclosures`), `rel="sponsored noopener"`·`target="_blank"` 링크, GA4 `affiliate_click` 이벤트(`slot`, `program`, `page`, `placement`)가 들어간다.
- `@media print`에서 `.aff-slot`과 카드를 숨기므로 견적·세금 도구의 PDF 인쇄물에는 제휴 카드가 찍히지 않는다.
- 문구·순서 변경은 `assets/affiliates.json`의 `slots.<id>.copy`/`secondaryCopy`/`fallbackCopy`, 블로그 카드 위치는 `slots.<id>.position`(`after-summary` 또는 `before-disclaimer`)으로 정한다.
- 새 글 템플릿 규칙은 `scheduled-actions/📰-월가-코인-데일리-자동-발행/action.md` 참고.

## 지켜야 할 규칙

- **모든 내부 링크와 자산 경로는 상대 경로만 쓴다.** (`./style.css`, `../index.html`, `./posts/…`, `../en/about.html`)
  나중에 저장소 이름을 `MJ-Kiyo.github.io`로 바꿔도 링크가 깨지지 않게 하기 위함이다.
  예외는 `canonical`, `og:url`, `hreflang`, `sitemap.xml`의 절대 URL이며, 저장소 이름을 바꾸면 이 값들을 함께 고친다.
- **확인하지 않은 숫자를 쓰지 않는다.** 모든 수치에는 기준 시각(장중/종가, 시간대)을 붙인다.
  영문판도 마찬가지이고, 한국어판에 없는 숫자를 영문판에 새로 넣지 않는다.
- 글 하단의 투자 유의사항 블록은 빼지 않는다. (AdSense 심사에서 콘텐츠 신뢰성 항목) 영문판도 동일하다.
- 글 제목 규칙: 사실을 담은 짧은 문장. 낚시성 표현 금지.
- **디자인 토큰은 `style.css` 상단 `:root`에 모여 있다.** 네이비(`--navy`), 샴페인 골드(`--gold`), 아이보리 종이(`--paper`), 흑요석(`--paper` 다크) 한 쌍만 바꿔도 사이트 전체 톤이 따라온다.
  제목은 `--font-serif`(Newsreader / Noto Serif KR), 본문은 `--font-sans`(Pretendard)를 쓴다.
- **커버 이미지는 `assets/images/YYYY-MM-DD-cover.png`(월가·코인)와 `YYYY-MM-DD-ai-cover.png`(AI 브리핑) 두 장을 쓴다.**
  같은 주제의 한·영 두 판은 같은 이미지를 공유하고, alt와 캡션은 언어별로 쓴다. AI가 만든 이미지는 캡션에 그 사실을 밝힌다.
- **카테고리**: 글 목록 항목에는 `data-cat="market"|"ai"`, 제목 앞에는 `<span class="tag">월가·코인</span>` 또는
  `<span class="tag tag--ai">AI 브리핑</span>`(영문: `Markets &amp; Crypto` / `AI Briefing`)을 붙인다.
  필터 탭(`.filters`)은 같은 `data-filter` 값으로 목록을 거르고, JS가 없으면 전부 보이게 둔다.
- **차트는 글 안에 인라인 SVG로 넣는다.** 수치는 본문과 같은 값만 쓰고, 막대 색은 CSS 변수(`--up`, `--down`, `--chart-bar`, `--chart-bar-2`)를 따르게 한다.
- 언어 전환 링크는 모든 페이지 헤더에 둔다. 한쪽만 고치면 반대편에서 404가 난다.
- **GA4 측정 코드는 모든 HTML의 `<head>`에 넣는다.** 측정 ID `G-YBQRZ5W8ZC`, `<meta name="viewport">` 바로 다음에 넣는다.
  한 파일에 측정 ID가 두 번(스크립트 `src`와 `gtag('config', …)`) 나오는 것이 정상이며, 중복 삽입하지 않는다.
  발행 후 `grep -c "G-YBQRZ5W8ZC" index.html en/index.html posts/*.html en/posts/*.html`로 파일마다 2인지 확인한다.
- **CSS를 고치면** 모든 HTML의 `style.css?v=YYYYMMDDx` 값을 함께 올린다. (브라우저·CDN 캐시 갱신)
  현재 값: `?v=20261215-3`

## 광고(AdSense) 준비 상태

- 갖춰진 것: 소개 및 편집 원칙, 개인정보처리방침(쿠키·제3자 광고 명시), 면책 고지, 고유 콘텐츠, sitemap, 404, 한·영 이중 언어판
- 남은 것
  1. AdSense 계정 승인 후 발급되는 `ca-pub-…` 코드 삽입 (`</head>` 앞에 스크립트, 광고 슬롯 배치, 한국어·영문 페이지 모두)
  2. 루트에 `ads.txt` 추가 (`google.com, pub-…, DIRECT, f08c47fec0942fa0`)
  3. Google Search Console에 `https://mj-kiyo.github.io/sitemap.xml` 제출
     (프로젝트 페이지에서는 호스트 루트의 robots.txt가 우선이므로, 색인은 sitemap 제출로 관리)

## 참고

- `robots.txt`는 저장소 루트에 있지만, GitHub Pages 프로젝트 사이트에서는
  `https://mj-kiyo.github.io/robots.txt`(호스트 루트)가 크롤러의 기준이 된다.
  저장소를 `MJ-Kiyo.github.io`로 옮기면 이 파일이 그대로 유효해진다.
- 영문판은 `/en/` 아래에 그대로 두면 저장소 이름을 바꿔도 URL 구조가 유지된다.
