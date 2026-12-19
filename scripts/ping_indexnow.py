#!/usr/bin/env python3
"""IndexNow 즉시 색인 제출 유틸 — 월가 & 코인 데일리 (https://mj-kiyo.github.io/)

사용법(저장소 루트 기준):
  python3 scripts/ping_indexnow.py                      # sitemap.xml 의 모든 URL 제출(첫 핑·전체 갱신)
  python3 scripts/ping_indexnow.py URL [URL ...]        # 새로 발행·수정한 URL 만 제출
  python3 scripts/ping_indexnow.py --check-key          # 키 파일이 사이트에서 열리는지 먼저 확인
  python3 scripts/ping_indexnow.py --dry-run URL ...    # 요청 내용만 출력(전송 안 함)
  python3 scripts/ping_indexnow.py --sitemap PATH       # 다른 sitemap.xml 사용

경로만 주면(예: /posts/2026-12-20-market-brief.html) https://mj-kiyo.github.io 기준 절대 URL 로 바꿉니다.
결과: IndexNow 는 200(수락) 또는 202(검증 대기)를 정상 응답으로 봅니다. 그 외 상태면 종료 코드 1.

키: 저장소 루트의 {32자리 hex}.txt 파일 하나를 자동으로 찾아 쓰며, 내용은 키 값 그 자체여야 합니다.
  · IndexNow 호스트: mj-kiyo.github.io (Bing·Yandex·Naver·Seznam 등 참여 검색엔진 공통 API)
  · 키 위치(KeyLocation): https://mj-kiyo.github.io/{KEY}.txt
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOST = "mj-kiyo.github.io"
BASE = f"https://{HOST}"
ENDPOINT = "https://api.indexnow.org/indexnow"
KEY_FILE_RE = re.compile(r"^[0-9a-f]{32}\.txt$")
SITEMAP_NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
MAX_URLS_PER_REQUEST = 10000  # IndexNow 요청당 상한


def find_key() -> str:
    """저장소 루트에서 {32자리 hex}.txt 키 파일을 찾아 검증하고 키 값을 반환한다."""
    candidates = []
    for p in sorted(ROOT.iterdir()):
        if not p.is_file() or not KEY_FILE_RE.match(p.name):
            continue
        key = p.read_text(encoding="utf-8").strip()
        if key != p.stem:
            raise SystemExit(f"키 파일 이름과 내용이 다릅니다: {p.name} / {key!r}")
        if not re.fullmatch(r"[0-9a-f]{32}", key):
            raise SystemExit(f"키 형식이 잘못됐습니다(32자리 hex 필요): {p.name}")
        candidates.append(key)
    if not candidates:
        raise SystemExit("저장소 루트에서 IndexNow 키 파일({32자리 hex}.txt)을 찾지 못했습니다.")
    if len(candidates) > 1:
        raise SystemExit(f"키 파일이 여러 개입니다: {candidates}")
    return candidates[0]


def normalize_url(value: str) -> str:
    """경로 문자열을 사이트 절대 URL 로 바꾸고, 다른 호스트 URL 은 거른다."""
    value = value.strip()
    if not value:
        return ""
    if value.startswith("/"):
        value = BASE + value
    elif not value.startswith(("http://", "https://")):
        value = BASE + "/" + value
    if not value.startswith(BASE + "/") and value != BASE:
        raise SystemExit(f"이 사이트({HOST})의 URL 이 아닙니다: {value}")
    return value


def dedupe(urls: list[str]) -> list[str]:
    seen, out = set(), []
    for u in urls:
        if u and u not in seen:
            seen.add(u)
            out.append(u)
    return out


def sitemap_urls(path: Path) -> list[str]:
    if not path.is_file():
        raise SystemExit(f"sitemap.xml 을 찾지 못했습니다: {path}")
    tree = ET.parse(path)
    urls = []
    for el in tree.getroot().findall("sm:url/sm:loc", SITEMAP_NS):
        if el.text and el.text.strip().startswith(BASE + "/"):
            urls.append(el.text.strip())
    return dedupe(urls)


def fetch(url: str, timeout: int = 30) -> tuple[int, str]:
    req = urllib.request.Request(url, headers={"User-Agent": "mj-kiyo-indexnow/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.status, res.read(4000).decode("utf-8", "replace").strip()
    except urllib.error.HTTPError as e:
        return e.code, e.read(4000).decode("utf-8", "replace").strip()
    except urllib.error.URLError as e:
        return 0, f"URLError: {e.reason}"


def check_key_location(key: str, timeout: int = 30) -> bool:
    key_url = f"{BASE}/{key}.txt"
    status, body = fetch(key_url, timeout)
    ok = status == 200 and body.strip() == key
    print(f"키 파일 확인: GET {key_url} -> HTTP {status} · {'일치' if ok else '불일치/없음'}")
    return ok


def submit(urls: list[str], key: str, timeout: int = 30, dry_run: bool = False) -> bool:
    key_location = f"{BASE}/{key}.txt"
    urls = dedupe(urls)
    if not urls:
        print("제출할 URL 이 없습니다.")
        return True
    all_ok = True
    for i in range(0, len(urls), MAX_URLS_PER_REQUEST):
        batch = urls[i:i + MAX_URLS_PER_REQUEST]
        payload = {
            "host": HOST,
            "key": key,
            "keyLocation": key_location,
            "urlList": batch,
        }
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        if dry_run:
            print(f"[dry-run] POST {ENDPOINT} · {len(batch)}개 URL")
            print(json.dumps(payload, ensure_ascii=False, indent=2))
            continue
        req = urllib.request.Request(
            ENDPOINT,
            data=body,
            headers={"Content-Type": "application/json; charset=utf-8"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as res:
                status = res.status
                text = res.read(2000).decode("utf-8", "replace").strip()
        except urllib.error.HTTPError as e:
            status = e.code
            text = e.read(2000).decode("utf-8", "replace").strip()
        except urllib.error.URLError as e:
            status = 0
            text = f"URLError: {e.reason}"
        ok = status in (200, 202)
        all_ok = all_ok and ok
        print(f"POST {ENDPOINT} · {len(batch)}개 URL → HTTP {status} ({'수락' if ok else '실패'})"
              + (f" · {text}" if text else ""))
        if not ok:
            print("  ↳ 200/202 가 아니면 키 파일 공개 여부(keyLocation)와 URL 목록을 확인하세요. "
                  "403/422 는 보통 키 불일치, 429 는 요청 과다입니다.")
    if not dry_run:
        print(f"완료: {len(urls)}개 URL · keyLocation={key_location}")
    return all_ok


def main() -> int:
    ap = argparse.ArgumentParser(description="IndexNow 즉시 색인 제출 (mj-kiyo.github.io)")
    ap.add_argument("urls", nargs="*", help="제출할 URL 또는 경로. 생략하면 sitemap.xml 전체")
    ap.add_argument("--sitemap", default=str(ROOT / "sitemap.xml"), help="sitemap.xml 경로")
    ap.add_argument("--dry-run", action="store_true", help="전송하지 않고 요청 내용만 출력")
    ap.add_argument("--check-key", action="store_true", help="키 파일 공개 여부를 먼저 확인")
    ap.add_argument("--skip-key-check", action="store_true", help="키 파일 확인 없이 바로 제출")
    ap.add_argument("--timeout", type=int, default=30, help="HTTP 타임아웃(초)")
    args = ap.parse_args()

    key = find_key()

    if args.urls:
        urls = dedupe([normalize_url(u) for u in args.urls])
    else:
        urls = sitemap_urls(Path(args.sitemap))

    if args.check_key or not args.skip_key_check:
        if not args.dry_run and not check_key_location(key, args.timeout):
            print("키 파일이 아직 사이트에 없습니다. 배포(HTTP 200) 후 다시 실행하세요.", file=sys.stderr)
            return 1

    ok = submit(urls, key, timeout=args.timeout, dry_run=args.dry_run)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
