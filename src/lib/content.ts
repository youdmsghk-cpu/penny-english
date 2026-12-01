import type {
  ScriptCategory,
  ScriptItem,
  Topic,
  VocabItem,
} from "./types";

export const TOPICS: Topic[] = [
  {
    key: "free",
    label: "자유 대화",
    emoji: "☕",
    summary: "오늘 하루, 기분, 아무 이야기나 편하게",
  },
  {
    key: "opic",
    label: "오픽 연습",
    emoji: "🎯",
    summary: "IM2 답변 길이로 말하기 연습",
  },
  {
    key: "home",
    label: "집·고양이·아기",
    emoji: "🏠",
    summary: "우리 집, 고양이, 아기 이야기",
  },
  {
    key: "cafe",
    label: "카페·여행",
    emoji: "✈️",
    summary: "주문하기, 여행 상황 회화",
  },
];

export function topicByKey(key: string): Topic {
  return TOPICS.find((t) => t.key === key) ?? TOPICS[0];
}

export const CATEGORIES: { id: "all" | ScriptCategory; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "opik", label: "오픽" },
  { id: "daily", label: "생활회화 4주" },
  { id: "travel", label: "여행 영어" },
  { id: "mom", label: "엄마표 영어" },
];

export function categoryLabel(id: ScriptCategory): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "";
}

export const SCRIPTS: ScriptItem[] = [
  // ── 오픽 (7)
  {
    id: "sc0",
    cat: "opik",
    en: "Hello, my name is Eunhwa. My English name is Penny.",
    ko: "안녕하세요, 유은화입니다. 영어 이름은 페니예요.",
    tip: "name is는 '네임 이즈'로 붙여, 끝을 늘이지 않기",
  },
  {
    id: "sc1",
    cat: "opik",
    en: "I live in an apartment in Incheon, with my husband and my son.",
    ko: "인천 아파트에 남편, 아들과 함께 살아요.",
    tip: "an apartment — 모음 소리 앞엔 an",
  },
  {
    id: "sc2",
    cat: "opik",
    en: "In the morning, I get him ready for daycare.",
    ko: "아침에 아이를 어린이집 갈 준비시켜요.",
    tip: "him을 꼭 넣기 · got him ready / for daycare 두 토막",
  },
  {
    id: "sc3",
    cat: "opik",
    en: "My favorite place is the living room, because it's my son's place.",
    ko: "내가 제일 좋아하는 곳은 거실이에요, 아들 놀이터라서요.",
    tip: "the living room — 우리 집 특정한 거실엔 the",
  },
  {
    id: "sc4",
    cat: "opik",
    en: "I have a cat. He is very soft and cozy.",
    ko: "고양이가 있어요. 아주 부드럽고 포근해요.",
    tip: "soft and cozy — 촉감 묘사 두 단어",
  },
  {
    id: "sc5",
    cat: "opik",
    en: "When I pet him, he purrs.",
    ko: "쓰다듬으면 고양이가 그르렁거려요.",
    tip: "purrs — '퍼~즈', 끝 s 살짝",
  },
  {
    id: "sc6",
    cat: "opik",
    en: "There is a small park near my apartment.",
    ko: "아파트 근처에 작은 공원이 있어요.",
    tip: "near my apartment — 근처는 near 하나로",
  },

  // ── 생활회화 4주 (9)
  {
    id: "sc7",
    cat: "daily",
    en: "Hi, nice to meet you.",
    ko: "안녕하세요, 반가워요.",
    tip: "meet you — 끝을 '유'로 또렷하게",
  },
  {
    id: "sc8",
    cat: "daily",
    en: "I have a son.",
    ko: "저는 아들이 있어요.",
    tip: "a son — 아들 한 명엔 a",
  },
  {
    id: "sc9",
    cat: "daily",
    en: "I'm a little tired.",
    ko: "저는 조금 피곤해요.",
    tip: "I'm a — '아임어'로 붙여 말하기",
  },
  {
    id: "sc10",
    cat: "daily",
    en: "Sorry, can you say that again?",
    ko: "죄송한데, 다시 말해 주실래요?",
    tip: "say vs speak — 말한 내용을 다시 말해 달라면 say",
  },
  {
    id: "sc11",
    cat: "daily",
    en: "I got him ready for daycare.",
    ko: "아이를 어린이집 갈 준비시켰어요.",
    tip: "got him ready — 목적어 him 빼지 않기",
  },
  {
    id: "sc12",
    cat: "daily",
    en: "I need to feed him.",
    ko: "밥을 먹여야 해요.",
    tip: "feed him — him을 붙여서",
  },
  {
    id: "sc13",
    cat: "daily",
    en: "Could you speak slowly, please?",
    ko: "천천히 말해 주실래요?",
    tip: "speak — 말하는 속도엔 speak",
  },
  {
    id: "sc14",
    cat: "daily",
    en: "Thank you for your help. Have a good day!",
    ko: "도와주셔서 고마워요. 좋은 하루 보내세요!",
    tip: "thank you — '쌩큐', 혀끝을 윗니 사이로",
  },
  {
    id: "sc15",
    cat: "daily",
    en: "I usually walk or take the bus.",
    ko: "보통 걷거나 버스를 타요.",
    tip: "take the bus — 교통수단엔 take",
  },
  {
    id: "sc16",
    cat: "daily",
    en: "It takes about ten minutes.",
    ko: "십 분쯤 걸려요.",
    tip: "It takes — 시간이 걸린다는 It takes",
  },

  // ── 여행 영어 (7)
  {
    id: "sc17",
    cat: "travel",
    en: "Where is the check-in counter?",
    ko: "체크인 카운터가 어디예요?",
    tip: "check-in — 한 덩어리로",
  },
  {
    id: "sc18",
    cat: "travel",
    en: "I have a reservation. My name is Eunhwa Yu.",
    ko: "예약했어요. 이름은 유은화입니다.",
    tip: "reservation — '레저베이션' 정도로",
  },
  {
    id: "sc19",
    cat: "travel",
    en: "A table for two, please.",
    ko: "두 명 자리 주세요.",
    tip: "for two — 숫자만 붙여요",
  },
  {
    id: "sc20",
    cat: "travel",
    en: "Not spicy, please.",
    ko: "안 맵게 해 주세요.",
    tip: "spicy — '스파이시'",
  },
  {
    id: "sc21",
    cat: "travel",
    en: "Where is the restroom?",
    ko: "화장실이 어디예요?",
    tip: "restroom — 화장실은 restroom",
  },
  {
    id: "sc22",
    cat: "travel",
    en: "Do you have a baby chair?",
    ko: "아기 의자 있어요?",
    tip: "baby chair — 아기 의자",
  },
  {
    id: "sc23",
    cat: "travel",
    en: "Sorry, I'm a beginner. Can you speak slowly?",
    ko: "죄송해요, 초보예요. 천천히 말해 주실래요?",
    tip: "beginner — '비기너', 세 토막으로 끊기",
  },

  // ── 엄마표 영어 (6)
  {
    id: "sc24",
    cat: "mom",
    en: "Good morning! Did you sleep well?",
    ko: "좋은 아침! 잘 잤어?",
    tip: "sleep well — well을 또렷하게",
  },
  {
    id: "sc25",
    cat: "mom",
    en: "Let's change your diaper.",
    ko: "기저귀 갈자.",
    tip: "Let's — '렛츠'로 붙여",
  },
  {
    id: "sc26",
    cat: "mom",
    en: "Time to eat. Open your mouth.",
    ko: "밥 먹을 시간이야. 입 벌려 봐.",
    tip: "Time to — 짧게 두 토막",
  },
  {
    id: "sc27",
    cat: "mom",
    en: "Let's go to the park. Hold my hand.",
    ko: "공원 가자. 엄마 손 잡아.",
    tip: "Hold my hand — h 소리 살리기",
  },
  {
    id: "sc28",
    cat: "mom",
    en: "Good night. Sweet dreams.",
    ko: "잘 자, 좋은 꿈 꿔.",
    tip: "Sweet dreams — 두 단어 또렷하게",
  },
  {
    id: "sc29",
    cat: "mom",
    en: "Good job! You did it!",
    ko: "잘했어! 해냈네!",
    tip: "did it — 연음으로 '디딧'",
  },
];

export const SEED_VOCAB: Omit<VocabItem, "id" | "addedAt">[] = [
  { type: "word", word: "routine", meaning: "일과, 매일 하는 일", memo: "My morning routine starts at seven.", known: false },
  { type: "word", word: "neighborhood", meaning: "동네, 이웃", memo: "There is a small park in my neighborhood.", known: false },
  { type: "word", word: "prepare", meaning: "준비하다", memo: "I prepare breakfast for my son.", known: false },
  { type: "word", word: "daycare", meaning: "어린이집", memo: "I take my son to daycare every morning.", known: false },
  { type: "word", word: "cozy", meaning: "아늑한, 포근한", memo: "My cat is cozy on the baby mat.", known: false },
  { type: "word", word: "purr", meaning: "그르렁거리다 (고양이)", memo: "My cat purrs when I pet him.", known: false },
  { type: "word", word: "grocery shopping", meaning: "장보기", memo: "I go grocery shopping every Friday.", known: false },
  { type: "word", word: "baby mat", meaning: "아기 매트", memo: "We put a baby mat in the living room.", known: false },
];

export const PRINCIPLES: { icon: string; title: string; body: string; ex: string }[] = [
  {
    icon: "🔤",
    title: "a / an — 모음 소리 앞엔 an",
    body: "an apartment, an Americano, an apple / a son, a cat, a table. 철자가 아니라 소리 기준이에요.",
    ex: "I live in an apartment.",
  },
  {
    icon: "🎯",
    title: "목적어 him / it 빼지 않기",
    body: "아이를 준비시켰다 → I got him ready. 밥을 먹인다 → I feed him. 물건이면 it.",
    ex: "I got him ready for daycare.",
  },
  {
    icon: "👅",
    title: "th 발음 — 혀끝을 윗니 사이로",
    body: "thank you는 '탱큐'보다 '쌩큐'. three, think, month도 같은 소리예요.",
    ex: "Thank you for your help.",
  },
  {
    icon: "🗣️",
    title: "say vs speak",
    body: "말한 내용을 다시 말해 달라면 say, 말하는 속도·행위를 말할 땐 speak.",
    ex: "Can you say that again? / Could you speak slowly?",
  },
  {
    icon: "🧩",
    title: "live with — 함께 살아요",
    body: "'I live my husband'가 아니라 'I live with my husband'. with가 빠지면 뜻이 달라져요.",
    ex: "I live with my husband and my son.",
  },
  {
    icon: "💤",
    title: "be동사 + 형용사",
    body: "'I tired'가 아니라 \"I'm tired\". 피곤·배고픔·졸림은 I'm으로 시작해요.",
    ex: "I'm a little tired.",
  },
];
