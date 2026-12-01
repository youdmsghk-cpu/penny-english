# 🌿 페니 영어 (Penny's English)

은화 님(영어 이름 **Penny**, 목표 **OPIc IM2**, CEFR A1 초반)을 위한 영어 프리토킹 웹앱입니다.
정해진 퀴즈가 아니라 **리안과 영어로 계속 주고받는 채팅형 대화**가 중심이고, 스크립트·단어장·교정 노트·연습 달력이 함께 들어 있습니다.

- 모바일 퍼스트 (390×844 기준 설계, 최대 폭 430px)
- 홈 화면에 설치(PWA) 가능 — manifest·아이콘·서비스 워커 포함
- 대화는 Gemini API, 키가 없으면 미리 준비된 **연습(데모) 대화**로 이어짐

## 화면

| 탭 | 내용 |
| --- | --- |
| 🗣️ 프리토킹 | 주제 칩 4개(자유 대화 / 오픽 연습 / 집·고양이·아기 / 카페·여행), 리안 영어 말풍선(한국어 뜻 토글·0.75x/1.0x 듣기·📌 담기), 내 말풍선 아래 교정 카드, 🎙️ 음성 인식 입력, 💡 힌트/추천 답안 |
| 📖 스크립트 | 오픽 7 · 생활회화 10 · 여행 7 · 엄마표 6 = 30문장, 필터·듣기·담기·연습 완료 |
| 🔤 단어장 | 단어 추가/삭제/암기 표시, 4지선다 퀴즈, 플래시카드, 발음 듣기 |
| 📝 노트 | 핵심 문법·발음 카드 6개 + 담아 둔 문장 |
| 🗓️ 달력 | 연습 도장, 연속일, 총 연습일, 오늘의 목표(5문장) 게이지 |

![프리토킹 화면](docs/screenshot-freetalk.jpg)

더 보기: [스크립트](docs/screenshot-scripts.jpg) · [단어장](docs/screenshot-vocab.jpg) · [노트](docs/screenshot-notes.jpg) · [달력](docs/screenshot-calendar.jpg)

## 기술 스택

- Next.js 16.4.6 (App Router) · React 19 · TypeScript
- 스타일: `src/app/globals.css` (별도 UI 라이브러리 없음)
- 음성: 브라우저 `speechSynthesis`(듣기), `webkitSpeechRecognition`/`SpeechRecognition`(말하기, `en-US`)
- 저장: `localStorage` (기기 안에서만, 서버 전송 없음)
- AI: Google Gemini `generateContent` — `gemini-3-flash-preview` → `gemini-2.5-flash` → `gemini-flash-latest` → `gemini-2.0-flash` 순서로 폴백

## 로컬 실행

```bash
npm install
npm run dev          # http://localhost:3000
```

### 환경변수

`.env.local`(절대 커밋하지 마세요) 또는 Vercel 환경변수에 넣습니다.

```
GEMINI_API_KEY=발급받은_키
# 선택: 특정 모델을 먼저 시도하려면
# GEMINI_MODEL=gemini-3-flash-preview
```

- **키가 없으면** `/api/talk`가 자동으로 데모 대화를 돌려주고, 화면 위에 "지금은 미리 준비된 연습 대화로 답하고 있어요" 안내가 뜹니다.
- **키가 잘못됐거나 사용량 한도·서버 오류**일 때도 대화가 끊기지 않도록 데모로 이어지고, 이유를 안내합니다.
- 키가 있으면 항상 Gemini를 먼저 호출합니다.

## Vercel 배포

1. Vercel → **Add New… → Project** → 이 저장소(`youdmsghk-cpu/penny-english`) Import
2. Framework: **Next.js** (자동 감지). 빌드 명령·출력은 기본값 그대로.
3. **Settings → Environment Variables** 에 `GEMINI_API_KEY` 추가 (Production / Preview / Development 모두)
4. Deploy → 나오는 주소를 휴대폰에서 열고 **홈 화면에 추가**
   - iPhone(Safari): 공유 → 홈 화면에 추가
   - Android(Chrome): ⋮ → 앱 설치 / 홈 화면에 추가

환경변수는 `GEMINI_API_KEY` **하나면 충분**합니다. (Supabase·DB 없음)

## API

`POST /api/talk`

```jsonc
// 요청
{
  "topic": "free" | "opic" | "home" | "cafe",
  "mode": "start" | "reply",
  "message": "I live in an apartment in Incheon.",
  "history": [{ "role": "rian" | "penny", "text": "..." }]
}

// 응답
{
  "ok": true,
  "source": "gemini" | "demo",
  "model": "gemini-3-flash-preview",
  "notice": null,
  "reply": {
    "reply_en": "Nice! What is your favorite room?",
    "reply_ko": "좋아요! 가장 좋아하는 방은 어디예요?",
    "correction_en": "I live in an apartment in Incheon.",
    "correction_tip_ko": "an apartment — 모음 소리 앞엔 an이에요.",
    "praise_ko": "",
    "hint_en": "My favorite room is the living room.",
    "hint_ko": "가장 좋아하는 방은 거실이에요.",
    "vocab_suggestions": [{ "word": "favorite", "meaning": "가장 좋아하는" }]
  }
}
```

- `reply_en`은 1~2문장(리액션 + 질문 1개), 초급자용 쉬운 영어
- `correction_*`는 내가 방금 말한 문장에 대한 부드러운 교정. 틀린 게 없으면 `praise_ko`로 칭찬
- `hint_*`는 다음 답변용 추천 답안 (💡 힌트 보기)
- 같은 IP에서 1분에 40회를 넘기면 `429 too_many_requests` (Gemini 비용·오남용 방지)

## 검증

```bash
npm run typecheck     # tsc --noEmit
npm run build         # next build
```

모바일 뷰포트(390×844) E2E — 대화 핑퐁·주제 전환·교정 카드·힌트·단어 담기·마이크 안내·4개 탭·PWA·새로고침 유지·콘솔 에러 0건:

```bash
npm run build
npx next start -p 3212 &
python3 scripts/e2e-check.py          # BASE_URL 로 포트 지정 가능
```

> 이 저장소의 `scripts/e2e-check.py`는 Python Playwright를 씁니다(`pip install playwright && playwright install chromium`).
> 결과: **26/26 통과** (서비스 워커 등록 포함). 대표 스크린샷은 `docs/screenshot-freetalk.jpg`.

## 폴더 구조

```
src/
  app/
    layout.tsx            메타데이터·PWA·뷰포트
    page.tsx              앱 진입
    manifest.ts           PWA manifest
    icon.png              파비콘
    globals.css           전체 스타일
    api/talk/route.ts     Gemini 호출 + 데모 폴백
  components/
    PennyApp.tsx          헤더·탭·패널 셸
    FreetalkTab.tsx       실시간 프리토킹 채팅
    ScriptsTab.tsx        스크립트 30문장
    VocabTab.tsx          단어장·퀴즈·플래시카드
    NotesTab.tsx          교정 노트·담아 둔 문장
    CalendarTab.tsx       연습 달력·목표
    Toast.tsx             알림
  lib/
    content.ts            주제·스크립트·원칙·기본 단어
    correction.ts         규칙 기반 교정(데모 모드)
    demo.ts               데모 대화 시나리오
    speech.ts             듣기/말하기
    store.ts              localStorage 훅
    hooks.ts              단어장·연습 상태 훅
public/icons/             192/512/maskable/apple 아이콘
public/sw.js              서비스 워커(오프라인·설치)
scripts/make-icons.py     아이콘 생성
scripts/e2e-check.py      모바일 E2E 점검
```

## 저장 키 (localStorage)

| 키 | 내용 |
| --- | --- |
| `penny.chat.v2` | 프리토킹 대화(최근 40개) |
| `penny.topic.v2` | 마지막 주제 |
| `penny.autoRead.v2` | 자동 읽기 ON/OFF |
| `penny.vocab.v2` | 단어·문장 |
| `penny.scriptDone.v2` | 연습 완료한 스크립트 |
| `penny.practice.v2` | 날짜별 연습 문장 수(달력·연속일·목표) |

기기 안에만 저장됩니다. 기기를 바꾸면 대화 기록은 따라오지 않습니다.
