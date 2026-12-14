# 월가 & 코인 데일리 (WallSt & Coin Daily)

미국 증시 · 반도체 · 가상자산 데일리 브리핑 블로그입니다.
GitHub Pages(브랜치 `main`, 루트)로 배포됩니다.

- 라이브: https://mj-kiyo.github.io/bloger/
- 호스팅: GitHub Pages (정적, 빌드 과정 없음)

## 파일 구조

```
index.html                                  홈 (최신 글 + 글 목록)
about.html                                  소개 및 편집 원칙
privacy.html                                개인정보처리방침
404.html                                    없는 페이지 안내
style.css                                   공통 스타일 (라이트/다크 자동)
posts/YYYY-MM-DD-<slug>.html                개별 글
robots.txt, sitemap.xml                     검색엔진용
.nojekyll                                   Jekyll 처리 생략
```

## 새 글 발행 절차

1. `posts/YYYY-MM-DD-<slug>.html` 파일을 만든다. 기존 글(`posts/2026-12-14-global-market-brief.html`)을 복사해
   제목, `meta description`, `canonical`, `og:*`, JSON-LD, 본문만 바꾸면 된다.
2. `index.html`에서
   - `.card--featured` 블록을 새 글로 교체(가장 최근 글),
   - `.post-list`의 맨 위에 새 글 항목을 추가,
   - 히어로의 `.eyebrow` 날짜를 오늘 날짜로 바꾼다.
3. `sitemap.xml`에 새 글 URL을 추가하고, `index.html`의 `lastmod`를 갱신한다.
4. 커밋 후 `main`에 푸시한다. Pages가 1~2분 안에 자동 반영한다.

## 지켜야 할 규칙

- **모든 내부 링크와 자산 경로는 상대 경로만 쓴다.** (`./style.css`, `../index.html`, `./posts/…`)
  나중에 저장소 이름을 `MJ-Kiyo.github.io`로 바꿔도 링크가 깨지지 않게 하기 위함이다.
- **확인하지 않은 숫자를 쓰지 않는다.** 모든 수치에는 기준 시각(장중/종가, 시간대)을 붙인다.
- 글 하단의 투자 유의사항 블록은 빼지 않는다. (AdSense 심사에서 콘텐츠 신뢰성 항목)
- 글 제목 규칙: 사실을 담은 짧은 문장. 낚시성 표현 금지.
- **CSS를 고치면** 모든 HTML의 `style.css?v=YYYYMMDD` 날짜를 함께 올린다. (브라우저·CDN 캐시 갱신)

## 광고(AdSense) 준비 상태

- 갖춰진 것: 소개 및 편집 원칙, 개인정보처리방침(쿠키·제3자 광고 명시), 면책 고지, 고유 콘텐츠, sitemap, 404
- 남은 것
  1. AdSense 계정 승인 후 발급되는 `ca-pub-…` 코드 삽입 (`</head>` 앞에 스크립트, 광고 슬롯 배치)
  2. 루트에 `ads.txt` 추가 (`google.com, pub-…, DIRECT, f08c47fec0942fa0`)
  3. Google Search Console에 `https://mj-kiyo.github.io/bloger/sitemap.xml` 제출
     (프로젝트 페이지에서는 호스트 루트의 robots.txt가 우선이므로, 색인은 sitemap 제출로 관리)

## 참고

- `robots.txt`는 저장소 루트에 있지만, GitHub Pages 프로젝트 사이트에서는
  `https://mj-kiyo.github.io/robots.txt`(호스트 루트)가 크롤러의 기준이 된다.
  저장소를 `MJ-Kiyo.github.io`로 옮기면 이 파일이 그대로 유효해진다.
