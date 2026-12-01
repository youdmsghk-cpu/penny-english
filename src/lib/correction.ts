/**
 * 리안의 교정 엔진 — Gemini를 쓰지 못하는 환경(데모 모드)에서도
 * 초급자 문장을 부드럽게 다듬어 주기 위한 규칙 모음.
 */

type Rule = {
  pattern: string;
  flags: string;
  to: string;
  tip: string;
};

const RULES: Rule[] = [
  {
    pattern: "\\ba one son\\b",
    flags: "gi",
    to: "one son",
    tip: "'a one son'은 겹쳐요. 숫자만 쓸 땐 one son처럼 써요.",
  },
  {
    pattern: "\\ba (apartment|Americano|apple|orange|egg|umbrella|appointment|elevator|extra towel|opic|hour)\\b",
    flags: "gi",
    to: "an $1",
    tip: "모음 소리 앞엔 an — an apartment, an Americano.",
  },
  {
    pattern: "\\bin apartment\\b",
    flags: "gi",
    to: "in an apartment",
    tip: "an apartment — 모음 소리 앞엔 an이에요.",
  },
  {
    pattern: "\\bhave son\\b",
    flags: "gi",
    to: "have a son",
    tip: "a son — 셀 수 있는 명사 하나엔 a를 붙여요.",
  },
  {
    pattern: "\\bhave cat\\b",
    flags: "gi",
    to: "have a cat",
    tip: "a cat — 고양이 한 마리엔 a cat.",
  },
  {
    pattern: "\\bis living room\\b",
    flags: "gi",
    to: "is the living room",
    tip: "the living room — 우리 집 특정한 거실엔 the를 써요.",
  },
  {
    pattern: "\\bgot ready for daycare\\b",
    flags: "gi",
    to: "got him ready for daycare",
    tip: "목적어 him이 빠졌어요. got him ready / for daycare 두 토막으로.",
  },
  {
    pattern: "\\blive my husband\\b",
    flags: "gi",
    to: "live with my husband",
    tip: "함께 살아요 = live with. with를 꼭 넣어요.",
  },
  {
    pattern: "\\bgo to park\\b",
    flags: "gi",
    to: "go to the park",
    tip: "the park — 동네 특정한 공원엔 the park.",
  },
  {
    pattern: "\\bplay with son\\b",
    flags: "gi",
    to: "play with my son",
    tip: "내 아들이면 my son이에요.",
  },
  {
    pattern: "\\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|\\d{2,})\\s+month old\\b",
    flags: "gi",
    to: "$1 months old",
    tip: "months — 숫자가 둘 이상이면 복수 s를 붙여요.",
  },
  {
    pattern: "\\bvery like\\b",
    flags: "gi",
    to: "really like",
    tip: "very는 형용사 앞에, 동사 앞엔 really를 써요.",
  },
  {
    pattern: "\\bhe like\\b",
    flags: "gi",
    to: "he likes",
    tip: "he/she/it 뒤 동사엔 s — he likes, she goes.",
  },
  {
    pattern: "\\bshe like\\b",
    flags: "gi",
    to: "she likes",
    tip: "he/she/it 뒤 동사엔 s — he likes, she goes.",
  },
  {
    pattern: "\\bit have\\b",
    flags: "gi",
    to: "it has",
    tip: "it 뒤엔 has. It has three rooms.",
  },
  {
    pattern: "\\bI have (\\d+|one|two|three) year old\\b",
    flags: "gi",
    to: "I have a $1-year-old",
    tip: "나이를 붙여 말할 땐 a 17-year-old처럼 a와 하이픈을 써요.",
  },
];

const PRAISES = [
  "문장이 아주 깔끔해요! 그대로 써도 자연스러워요 👏",
  "좋아요! 문법이 잘 맞았어요. 이 문장 그대로 기억해 두세요 🌿",
  "완벽해요! 오늘 이 표현 하나는 확실히 내 것이 됐어요.",
  "잘했어요! 틀린 곳이 없어서 제가 고칠 게 없네요 😊",
];

export type CorrectionResult = {
  corrected: string;
  changed: boolean;
  tips: string[];
  praise: string;
  wordCount: number;
};

/** 내가 쓴 문장을 살짝 다듬고, 초급자에게 필요한 팁 1~2개를 고른다. */
export function correctSentence(raw: string): CorrectionResult {
  const text = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!text) {
    return { corrected: "", changed: false, tips: [], praise: "", wordCount: 0 };
  }

  let out = text
    .replace(/\bim\b/gi, "I'm")
    .replace(/\biam\b/gi, "I'm")
    .replace(/\bi\b/g, "I")
    .replace(/\bdont\b/gi, "don't")
    .replace(/\bdoesnt\b/gi, "doesn't")
    .replace(/\bcant\b/gi, "can't")
    .replace(/\bwanna\b/gi, "want to")
    .replace(/\bgonna\b/gi, "going to");

  const tips: string[] = [];
  for (const rule of RULES) {
    const re = new RegExp(rule.pattern, rule.flags);
    if (re.test(out)) {
      out = out.replace(new RegExp(rule.pattern, rule.flags), rule.to);
      if (!tips.includes(rule.tip)) tips.push(rule.tip);
    }
  }

  if (!/[.!?]$/.test(out)) {
    out += /^(what|where|how|do|does|can|could|is|are|did|who|when|why)\b/i.test(out) ? "?" : ".";
  }
  out = out.charAt(0).toUpperCase() + out.slice(1);
  out = out.replace(/([.!?]\s+)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());

  const extra: string[] = [];
  if (/thank you/i.test(out) && tips.length === 0) {
    extra.push("thank you의 th — '탱큐'보다 '쌩큐'. 혀끝을 살짝 윗니 사이로 넣어 보세요.");
  }
  if (/sixteen/i.test(out)) extra.push("sixteen은 뒤에 강세: sixTEEN. (60은 SIXty)");
  if (/\bsay\b/i.test(out) && !/say that again/i.test(out)) {
    extra.push("'say'는 말한 내용, 'speak'는 말하는 행위. 속도를 말할 땐 speak slowly.");
  }
  const wordCount = out.split(" ").filter(Boolean).length;
  if (wordCount < 5 && tips.length + extra.length === 0) {
    extra.push("한 조각만 더 붙여 볼까요? because / and then / with를 써서 문장을 늘려 보세요.");
  }

  for (const t of extra) if (!tips.includes(t)) tips.push(t);

  const changed = out !== text;
  const praise = changed
    ? "조금만 다듬으면 훨씬 자연스러워요. 위 문장을 소리 내어 한 번 읽어 보세요 🌿"
    : PRAISES[text.length % PRAISES.length];

  return { corrected: out, changed, tips: tips.slice(0, 2), praise, wordCount };
}
