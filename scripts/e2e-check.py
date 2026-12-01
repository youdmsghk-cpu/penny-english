"""페니 영어 앱 E2E 점검 — 390×844 모바일 뷰포트, 콘솔 에러 0건 확인.

사용:
    node_modules/next/dist/bin/next start -p 3212 &
    python3 scripts/e2e-check.py
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

from playwright.sync_api import Page, sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3212")
ROOT = Path(__file__).resolve().parent.parent
SHOT = ROOT / "docs" / "screenshot-freetalk.jpg"

console_errors: list[str] = []
checks: list[str] = []


def check(label: str, condition: bool, detail: str = "") -> None:
    if condition:
        checks.append(f"PASS  {label}" + (f" — {detail}" if detail else ""))
        print(f"PASS  {label}" + (f" — {detail}" if detail else ""))
    else:
        checks.append(f"FAIL  {label}" + (f" — {detail}" if detail else ""))
        print(f"FAIL  {label}" + (f" — {detail}" if detail else ""))


def wait_rian_count(page: Page, count: int) -> None:
    page.wait_for_function(
        "n => document.querySelectorAll('[data-testid=\"rian-bubble\"]').length >= n",
        arg=count,
        timeout=15000,
    )


def talk_tab(page: Page) -> None:
    page.locator(".tabbtn", has_text="프리토킹").click()
    page.wait_for_timeout(200)


def run(page: Page) -> None:
    page.goto(BASE, wait_until="networkidle")

    # 1. 첫 진입: 리안이 먼저 말을 건다.
    wait_rian_count(page, 1)
    opener = page.locator('[data-testid="rian-bubble"]').first.inner_text()
    check("프리토킹 첫 인사", "Penny" in opener, opener)

    # 2. 주제 칩 4개
    chips = page.locator(".talk-top .chip")
    labels = [chips.nth(i).inner_text() for i in range(chips.count())]
    check("주제 칩 4개", len(labels) == 4, " / ".join(labels))

    # 3. 주제 전환 → 새 오프닝
    page.locator(".talk-top .chip", has_text="오픽 연습").click()
    page.wait_for_function(
        "() => document.body.innerText.includes('OPIc')",
        timeout=15000,
    )
    opic_open = page.locator('[data-testid="rian-bubble"]').first.inner_text()
    check("오픽 주제 전환", "OPIc" in opic_open, opic_open)

    # 4. 자유 대화로 돌아와 핑퐁
    page.locator(".talk-top .chip", has_text="자유 대화").click()
    page.wait_for_function(
        "() => document.body.innerText.includes('How is your day going')",
        timeout=15000,
    )

    page.locator(".composer textarea").fill("I live in apartment in Incheon with my husband.")
    page.locator('[data-testid="send-btn"]').click()
    page.wait_for_selector('[data-testid="penny-bubble"]', timeout=15000)
    wait_rian_count(page, 2)
    penny = page.locator('[data-testid="penny-bubble"]').first.inner_text()
    check("내 말풍선", "apartment" in penny, penny)

    card = page.locator('[data-testid="correction-card"]').first
    card.wait_for(state="visible", timeout=15000)
    card_text = card.inner_text()
    check("교정 카드", "an apartment" in card_text, card_text.replace("\n", " | ")[:160])

    reply = page.locator('[data-testid="rian-bubble"]').nth(1).inner_text()
    check("리안 핑퐁 답장", len(reply) > 5, reply)

    # 5. 한국어 뜻 토글
    page.locator(".msg.rian .mini-btn", has_text="한국어 뜻 보기").last.click()
    page.wait_for_selector(".bubble-ko", timeout=5000)
    check("한국어 뜻 보기", page.locator(".bubble-ko").last.is_visible())

    # 6. 힌트 → 입력창에 넣기
    page.locator('[data-testid="hint-btn"]').click()
    page.wait_for_selector('[data-testid="hint-card"]', timeout=5000)
    hint_en = page.locator('[data-testid="hint-card"] .en').inner_text()
    page.locator('[data-testid="hint-card"] .mini-btn', has_text="입력창에 넣기").click()
    typed = page.locator(".composer textarea").input_value()
    check("힌트 → 입력창", bool(typed) and typed == hint_en, typed)
    page.locator(".composer textarea").fill("")

    # 7. 단어 담기 (리안 말풍선의 단어 칩)
    word_chip = page.locator(".msg.rian .word-chips .mini-btn").last
    word_label = word_chip.inner_text() if word_chip.count() else ""
    if word_chip.count():
        word_chip.click()
    # 문장 담기
    page.locator(".msg.rian .mini-btn", has_text="📌 담기").last.click()
    page.wait_for_timeout(300)

    # 대표 스크린샷 (대화가 쌓인 프리토킹 화면)
    page.wait_for_function(
        "() => !document.querySelector('.toast.show')", timeout=6000
    )
    page.wait_for_timeout(300)
    SHOT.parent.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(SHOT), type="jpeg", quality=90)

    # 8. 마이크: 미지원 브라우저 안내 또는 권한 안내
    page.locator('[data-testid="mic-btn"]').click()
    page.wait_for_selector(".toast.show", timeout=5000)
    toast_text = page.locator(".toast").inner_text()
    check("마이크 안내", "음성 인식" in toast_text or "말해 보세요" in toast_text, toast_text)
    if page.locator('[data-testid="mic-btn"].listening').count():
        page.locator('[data-testid="mic-btn"]').click()
    page.wait_for_timeout(400)

    # 9. 스크립트 탭
    page.locator(".tabbtn", has_text="스크립트").click()
    page.wait_for_selector(".script-card", timeout=5000)
    total_cards = page.locator(".script-card").count()
    check("스크립트 30문장", total_cards == 30, f"{total_cards}개")
    page.locator(".panel.active .chips .chip", has_text="오픽").first.click()
    page.wait_for_timeout(250)
    opic_cards = page.locator(".script-card").count()
    check("오픽 필터 7문장", opic_cards == 7, f"{opic_cards}개")
    first_done = page.locator(".script-card .btn", has_text="연습 완료").first
    first_done.click()
    page.wait_for_timeout(300)
    done_label = page.locator(".script-card .btn.donebtn").first.inner_text()
    check("스크립트 완료 표시", "✓" in done_label, done_label)
    page.wait_for_timeout(450)
    page.screenshot(path=str(ROOT / "docs" / "screenshot-scripts.jpg"), type="jpeg", quality=88)

    # 10. 단어장 탭: 추가 · 퀴즈 · 플래시카드
    page.locator(".tabbtn", has_text="단어장").click()
    page.wait_for_selector(".vocab-item", timeout=5000)
    page.locator('.add-form input').nth(0).fill("stroller")
    page.locator('.add-form input').nth(1).fill("유모차")
    page.locator(".add-form button", has_text="단어장에 저장").click()
    page.wait_for_timeout(300)
    check("단어 추가", page.locator(".vocab-item", has_text="stroller").count() == 1)
    page.wait_for_timeout(2500)
    page.screenshot(path=str(ROOT / "docs" / "screenshot-vocab.jpg"), type="jpeg", quality=88)

    page.locator(".btn", has_text="4지선다 퀴즈").click()
    page.wait_for_selector(".quiz-opt", timeout=5000)
    for _ in range(6):
        if page.locator(".quiz-result").count():
            break
        page.locator(".quiz-opt").first.click()
        page.wait_for_timeout(120)
        page.locator(".btn", has_text="다음 문제").or_(
            page.locator(".btn", has_text="결과 보기")
        ).first.click()
        page.wait_for_timeout(200)
    page.wait_for_selector(".quiz-result", timeout=5000)
    score = page.locator(".quiz-score").inner_text()
    check("4지선다 결과", "/" in score, score.replace("\n", " "))
    page.locator(".btn", has_text="닫기").click()
    page.wait_for_timeout(200)

    page.locator(".btn", has_text="플래시카드").click()
    page.wait_for_selector(".flash-word", timeout=5000)
    for _ in range(40):
        if page.locator(".quiz-result").count():
            break
        if page.locator(".btn", has_text="뜻 보기").count():
            page.locator(".btn", has_text="뜻 보기").click()
        page.locator(".btn", has_text="알아요").click()
        page.wait_for_timeout(80)
    page.wait_for_selector(".quiz-result", timeout=5000)
    flash_score = page.locator(".quiz-score").inner_text()
    check("플래시카드 결과", "/" in flash_score, flash_score.replace("\n", " "))
    page.locator(".btn", has_text="닫기").click()

    # 11. 노트 탭
    page.locator(".tabbtn", has_text="노트").click()
    page.wait_for_selector(".principle", timeout=5000)
    principles = page.locator(".principle").count()
    bookmarks = page.locator(".bookmark-card").count()
    check("교정 노트 원칙 6개", principles == 6, f"{principles}개")
    check("담아 둔 문장", bookmarks >= 1, f"{bookmarks}개")
    page.wait_for_timeout(450)
    page.screenshot(path=str(ROOT / "docs" / "screenshot-notes.jpg"), type="jpeg", quality=88)

    # 12. 달력 탭
    page.locator(".tabbtn", has_text="달력").click()
    page.wait_for_selector(".cal-grid", timeout=5000)
    days = page.locator(".day:not(.blank)").count()
    stamped = page.locator(".day.stamped").count()
    streak = page.locator(".stat-num").first.inner_text()
    today_marked = page.locator(".day.today.stamped").count()
    check("달력 그리드", days >= 28, f"{days}일")
    check("오늘 연습 도장", today_marked == 1, f"도장 {stamped}일 · 연속 {streak}일")
    page.wait_for_timeout(450)
    page.screenshot(path=str(ROOT / "docs" / "screenshot-calendar.jpg"), type="jpeg", quality=88)

    # 13. 모바일 가로 스크롤 없음
    overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    check("가로 스크롤 없음", overflow <= 0, f"scrollWidth 차이 {overflow}px")

    # 14. PWA manifest · 아이콘
    man = page.request.get(f"{BASE}/manifest.webmanifest")
    man_json = man.json() if man.ok else {}
    check(
        "PWA manifest",
        man.ok and man_json.get("short_name") == "페니영어" and len(man_json.get("icons", [])) >= 3,
        f"status {man.status} · icons {len(man_json.get('icons', []))}",
    )
    icon_192 = page.request.get(f"{BASE}/icons/icon-192.png")
    check("PWA 아이콘", icon_192.ok, f"status {icon_192.status}")

    # 15. 새로고침 후 localStorage 유지
    page.reload(wait_until="networkidle")
    page.wait_for_selector('[data-testid="penny-bubble"]', timeout=15000)
    kept = page.locator('[data-testid="penny-bubble"]').count()
    check("새로고침 후 대화 유지", kept >= 1, f"내 말풍선 {kept}개")
    page.locator(".tabbtn", has_text="달력").click()
    page.wait_for_timeout(350)
    check("새로고침 후 도장 유지", page.locator(".day.today.stamped").count() == 1)

    # 16. 서비스 워커 등록 (홈 화면 설치 조건)
    try:
        page.wait_for_function(
            "async () => (await navigator.serviceWorker.getRegistrations()).length > 0",
            timeout=8000,
        )
        check("서비스 워커 등록", True)
    except Exception as exc:  # noqa: BLE001
        check("서비스 워커 등록", False, repr(exc))

    talk_tab(page)
    page.wait_for_timeout(300)


def main() -> int:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            locale="ko-KR",
            user_agent=(
                "Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 "
                "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
            ),
        )
        page = context.new_page()
        page.on(
            "console",
            lambda msg: console_errors.append(f"console.{msg.type}: {msg.text}")
            if msg.type == "error"
            else None,
        )
        page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
        try:
            run(page)
        except Exception as exc:  # noqa: BLE001
            check("테스트 실행", False, repr(exc))
            try:
                page.screenshot(path=str(ROOT / "docs" / "screenshot-error.jpg"), type="jpeg")
            except Exception:  # noqa: BLE001
                pass
        context.close()
        browser.close()

    check("콘솔 에러 0건", len(console_errors) == 0, " | ".join(console_errors[:5]))
    failed = [c for c in checks if c.startswith("FAIL")]
    print(f"\n{len(checks) - len(failed)}/{len(checks)} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
