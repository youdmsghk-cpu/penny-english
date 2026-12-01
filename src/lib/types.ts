export type TopicKey = "free" | "opic" | "home" | "cafe";

export type Topic = {
  key: TopicKey;
  label: string;
  emoji: string;
  summary: string;
};

export type WordSuggestion = {
  word: string;
  meaning: string;
};

export type TalkReply = {
  reply_en: string;
  reply_ko: string;
  correction_en: string;
  correction_tip_ko: string;
  praise_ko: string;
  hint_en: string;
  hint_ko: string;
  vocab_suggestions: WordSuggestion[];
};

export type TalkSuccess = {
  ok: true;
  source: "gemini" | "demo";
  model: string | null;
  notice: string | null;
  reply: TalkReply;
};

export type TalkFailure = {
  ok: false;
  code: string;
  message: string;
};

export type ChatRole = "rian" | "penny";

export type ChatTurn = {
  id: string;
  role: ChatRole;
  /** 리안이면 영어 문장, 페니면 내가 말한 영어 */
  en: string;
  /** 리안 말풍선의 한국어 뜻 */
  ko?: string;
  /** 교정 카드 (페니 말풍선에 붙음) */
  correctionEn?: string;
  correctionTipKo?: string;
  praiseKo?: string;
  praised?: boolean;
  hintEn?: string;
  hintKo?: string;
  suggestions?: WordSuggestion[];
  at: number;
};

export type ScriptCategory = "opik" | "daily" | "travel" | "mom";

export type ScriptItem = {
  id: string;
  cat: ScriptCategory;
  en: string;
  ko: string;
  tip: string;
};

export type VocabItem = {
  id: string;
  type: "word" | "sentence";
  word: string;
  meaning: string;
  memo: string;
  known: boolean;
  addedAt: number;
};
