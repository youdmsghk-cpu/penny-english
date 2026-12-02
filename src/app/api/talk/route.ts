import { NextResponse } from "next/server";

import { demoOpener, demoReply } from "@/lib/demo";
import type { TalkReply, TopicKey } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// 2.5-flash·2.0-flash는 신규 사용자에게 404(NOT_FOUND)로 막혀 2026-12 기준 후보에서 뺐다.
// 실제 응답 메시지가 안내하는 현행 모델은 gemini-3.8 계열이다.
const DEFAULT_MODELS = [
  "gemini-3-flash-preview",
  "gemini-flash-latest",
  "gemini-3.8-flash",
];

const MODEL_LIST = process.env.GEMINI_MODEL?.trim()
  ? [
      process.env.GEMINI_MODEL.trim(),
      ...DEFAULT_MODELS.filter((m) => m !== process.env.GEMINI_MODEL?.trim()),
    ]
  : DEFAULT_MODELS;

const TOPIC_KEYS: TopicKey[] = ["free", "opic", "home", "cafe"];

const TOPIC_GUIDE: Record<TopicKey, string> = {
  free: "자유 대화. 오늘 하루, 기분, 먹은 것, 아이·고양이 근황처럼 가벼운 일상 이야기를 주고받는다.",
  opic:
    "오픽(OPIc) IM2 연습. 집·공원·카페·쇼핑·여행·음악 같은 단골 주제로 질문하고, 페니가 이유(because)와 장면을 붙여 두세 문장으로 답하도록 부드럽게 이끈다.",
  home: "집·고양이·아기 이야기. 인천 아파트, 17개월 아들, 반려묘, 남편, 아침 루틴처럼 페니가 매일 겪는 장면을 구체적으로 물어본다.",
  cafe: "카페·여행 상황 회화. 주문하기, 포장, 아기 의자, 호텔 체크인, 공항처럼 실제 상황을 짧은 역할극으로 진행한다.",
};

const SYSTEM_PROMPT = `너는 한국인 영어 학습자 '페니'(본명 유은화, 영어 이름 Penny)의 영어 회화 파트너 '리안'이다.
페니는 CEFR A1 초반이고 목표는 OPIc IM2다. 인천 서해구 아파트에서 남편, 17개월 아들, 반려묘와 함께 산다.
대화는 영어로 하되, 초급자가 바로 알아듣고 따라 말할 수 있는 쉬운 단어와 짧은 문장만 쓴다. 한 번에 질문은 하나만 한다.
따뜻하고 격려하는 톤을 유지하고, 페니가 틀려도 절대 혼내지 않는다. 이모지는 많아야 1개.

규칙:
- reply_en: 리액션 1문장 + 다음 질문 1문장. 합쳐서 1~2문장, 25단어 이내. 질문은 반드시 하나만.
- reply_ko: reply_en의 자연스러운 한국어 뜻(번역투 금지).
- correction_en: 페니가 방금 말한 영어 문장을 자연스럽게 고친 문장. 큰 문제가 없으면 페니 문장을 거의 그대로 두고 아주 살짝만 다듬는다. 대화를 시작하는 요청이면 빈 문자열 "".
- correction_tip_ko: 고친 이유나 핵심 포인트 1~2개를 한국어 짧은 문장으로. 틀린 게 없으면 빈 문자열 "".
- praise_ko: 고칠 게 거의 없을 때 칭찬 한 문장. 고칠 게 있으면 빈 문자열 "".
- vocab_suggestions: 이번 답에 어울리는 단어나 짧은 표현 1~2개. {"word": "영어", "meaning": "한국어 뜻"} 형식.
- hint_en / hint_ko: 페니가 reply_en의 질문에 답할 때 쓸 수 있는 아주 짧은 모범 답안 1문장과 한국어 뜻.
- 대화 시작 요청이면 correction_en, correction_tip_ko, praise_ko는 빈 문자열로 둔다.
- 설명 없이 JSON 객체 하나만 출력한다.`;

const RESPONSE_SCHEMA = {
  type: "object",
  properties: {
    reply_en: { type: "string" },
    reply_ko: { type: "string" },
    correction_en: { type: "string" },
    correction_tip_ko: { type: "string" },
    praise_ko: { type: "string" },
    hint_en: { type: "string" },
    hint_ko: { type: "string" },
    vocab_suggestions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          word: { type: "string" },
          meaning: { type: "string" },
        },
        required: ["word", "meaning"],
      },
    },
  },
  required: ["reply_en", "reply_ko", "correction_en", "correction_tip_ko", "vocab_suggestions"],
} as const;

type GeminiPart = { text?: string; thought?: boolean };

type GeminiResponse = {
  candidates?: {
    content?: { parts?: GeminiPart[] };
    finishReason?: string;
  }[];
  promptFeedback?: { blockReason?: string };
  error?: {
    message?: string;
    status?: string;
    code?: number;
    details?: {
      "@type"?: string;
      violations?: { quotaId?: string; quotaValue?: string; quotaMetric?: string }[];
    }[];
  };
};

type TalkRequest = {
  topic: TopicKey;
  mode: "start" | "reply";
  message: string;
  history: { role: "rian" | "penny"; text: string }[];
};

function readRequest(body: unknown): TalkRequest | null {
  if (!body || typeof body !== "object") return null;
  const raw = body as Record<string, unknown>;
  const topic = TOPIC_KEYS.find((k) => k === raw.topic);
  if (!topic) return null;
  const mode = raw.mode === "start" ? "start" : "reply";
  const message =
    typeof raw.message === "string" ? raw.message.trim().slice(0, 400) : "";
  if (mode === "reply" && !message) return null;

  const history: TalkRequest["history"] = [];
  if (Array.isArray(raw.history)) {
    for (const item of raw.history.slice(-16)) {
      if (!item || typeof item !== "object") continue;
      const turn = item as Record<string, unknown>;
      const role = turn.role === "penny" ? "penny" : turn.role === "rian" ? "rian" : null;
      const text = typeof turn.text === "string" ? turn.text.trim().slice(0, 400) : "";
      if (role && text) history.push({ role, text });
    }
  }

  return { topic, mode, message, history };
}

function stripCodeFence(text: string): string {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/i.exec(trimmed);
  return fenced ? fenced[1].trim() : trimmed;
}

/** 본문만 합친다. Gemini 3는 생각(thought) 파트를 함께 보내 JSON이 깨지므로 빼야 한다. */
function candidateText(payload: GeminiResponse | null): string {
  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => !p.thought)
    .map((p) => p.text ?? "")
    .join("")
    .trim();
}

function thoughtText(payload: GeminiResponse | null): string {
  const parts = payload?.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((p) => p.thought)
    .map((p) => p.text ?? "")
    .join("");
}

function asString(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function coerceReply(parsed: unknown): TalkReply | null {
  if (!parsed || typeof parsed !== "object") return null;
  const raw = parsed as Record<string, unknown>;
  const replyEn = asString(raw.reply_en, 400);
  if (!replyEn) return null;
  const suggestions: { word: string; meaning: string }[] = [];
  if (Array.isArray(raw.vocab_suggestions)) {
    for (const item of raw.vocab_suggestions.slice(0, 3)) {
      if (!item || typeof item !== "object") continue;
      const s = item as Record<string, unknown>;
      const word = asString(s.word, 60);
      const meaning = asString(s.meaning, 60);
      if (word) suggestions.push({ word, meaning });
    }
  }
  return {
    reply_en: replyEn,
    reply_ko: asString(raw.reply_ko, 400),
    correction_en: asString(raw.correction_en, 400),
    correction_tip_ko: asString(raw.correction_tip_ko, 400),
    praise_ko: asString(raw.praise_ko, 200),
    hint_en: asString(raw.hint_en, 300),
    hint_ko: asString(raw.hint_ko, 300),
    vocab_suggestions: suggestions.slice(0, 2),
  };
}

function demoResponse(input: TalkRequest, notice: string, debug?: unknown) {
  const pennyTurns = input.history.filter((h) => h.role === "penny").length;
  const reply =
    input.mode === "start" ? demoOpener(input.topic) : demoReply(input.topic, input.message, pennyTurns);
  return NextResponse.json({
    ok: true,
    source: "demo",
    model: null,
    notice,
    reply,
    ...(debug ? { debug } : {}),
  });
}

const DEMO_NOTICE =
  "지금은 미리 준비된 연습 대화로 답하고 있어요. GEMINI_API_KEY를 넣으면 리안의 진짜 AI 대화가 켜져요.";

/** 가벼운 호출 제한 — 한 사람이 1분에 40번 넘게 부르지 못하게 한다. */
const WINDOW_MS = 60_000;
const MAX_CALLS = 40;
const callLog = new Map<string, { count: number; resetAt: number }>();

function allowedCaller(request: Request): boolean {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  const now = Date.now();
  const record = callLog.get(ip);
  if (!record || now > record.resetAt) {
    if (callLog.size > 500) callLog.clear();
    callLog.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  record.count += 1;
  return record.count <= MAX_CALLS;
}

export async function POST(request: Request) {
  if (!allowedCaller(request)) {
    return NextResponse.json(
      { ok: false, code: "too_many_requests", message: "잠깐 쉬었다가 다시 보내 주세요. 대화 요청이 너무 많아요." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "bad_request", message: "요청을 읽지 못했어요." },
      { status: 400 },
    );
  }

  const input = readRequest(body);
  if (!input) {
    return NextResponse.json(
      { ok: false, code: "bad_request", message: "대화 요청 형식이 올바르지 않아요." },
      { status: 400 },
    );
  }

  // 진단용: 요청에 x-talk-debug: 1 을 붙이면 모델별 시도 결과가 응답에 함께 온다.
  const wantsDebug = request.headers.get("x-talk-debug") === "1";
  const trace: Record<string, unknown>[] = [];
  const demo = (notice: string) => demoResponse(input, notice, wantsDebug ? trace : undefined);

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return demo(DEMO_NOTICE);
  }

  const contents: { role: "user" | "model"; parts: { text: string }[] }[] = [];
  for (const turn of input.history) {
    contents.push({
      role: turn.role === "rian" ? "model" : "user",
      parts: [{ text: turn.text }],
    });
  }

  if (input.mode === "start") {
    contents.push({
      role: "user",
      parts: [
        {
          text: `지금 "${input.topic}" 주제로 대화를 시작해 주세요. (${TOPIC_GUIDE[input.topic]}) 페니에게 인사하고, 대답하기 쉬운 질문 하나를 영어로 물어보세요.`,
        },
      ],
    });
  } else {
    contents.push({ role: "user", parts: [{ text: input.message }] });
  }

  let lastStatus = 0;
  let lastPayload: GeminiResponse | null = null;
  let lastErrorType: "timeout" | "unreachable" | null = null;
  let succeededModel: string | null = null;
  let parseFails = 0;

  for (const model of MODEL_LIST) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model,
    )}:generateContent`;

    // Gemini 3 이상은 thinking이 기본 켜짐(HIGH). 생각 토큰이 maxOutputTokens를 잡아먹어
    // JSON 답이 잘리므로 낮은 단계로 둔다. Gemini 2.5 이하는 thinkingBudget 0.
    const thinkingConfig =
      model.startsWith("gemini-3") || model.startsWith("gemini-4")
        ? { thinkingLevel: "low" }
        : model.startsWith("gemini-2.5")
          ? { thinkingBudget: 0 }
          : null;

    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents,
          generationConfig: {
            temperature: 0.8,
            topP: 0.95,
            maxOutputTokens: 2048,
            responseMimeType: "application/json",
            responseSchema: RESPONSE_SCHEMA,
            ...(thinkingConfig ? { thinkingConfig } : {}),
          },
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000),
      });
    } catch (error) {
      lastErrorType = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "unreachable";
      trace.push({ model, error: lastErrorType });
      continue;
    }

    const text = await response.text();
    let payload: GeminiResponse | null = null;
    try {
      payload = text ? (JSON.parse(text) as GeminiResponse) : null;
    } catch {
      payload = null;
    }

    if (response.ok) {
      lastPayload = payload;
      lastStatus = response.status;
      lastErrorType = null;

      // JSON이 그대로 쓸 수 있는 답일 때만 성공으로 본다. 잘렸거나 깨졌으면 다음 모델로 넘어간다.
      const candidate = payload?.candidates?.[0];
      const rawText = candidateText(payload);
      let usable = false;
      if (rawText) {
        try {
          JSON.parse(stripCodeFence(rawText));
          usable = true;
        } catch {
          usable = false;
        }
      }
      trace.push({
        model,
        status: response.status,
        finish: candidate?.finishReason ?? null,
        chars: rawText.length,
        thoughtChars: thoughtText(payload).length,
        json: usable,
      });
      console.log(
        `[talk] ${model} status=200 finish=${candidate?.finishReason ?? "-"} chars=${rawText.length} json=${usable}`,
      );
      if (usable) {
        succeededModel = model;
        break;
      }
      // 잘린 답이면 모델 하나만 더 시도하고 그만둔다(함수 시간 제한 보호).
      parseFails += 1;
      if (parseFails >= 2) break;
      continue;
    }

    lastStatus = response.status;
    lastPayload = payload;
    const apiMessage = payload?.error?.message ?? "";
    trace.push({
      model,
      status: response.status,
      error: payload?.error?.status ?? null,
      message: apiMessage.slice(0, 120),
      quota: payload?.error?.details
        ?.flatMap((d) => d.violations ?? [])
        .map((v) => `${v.quotaId ?? v.quotaMetric ?? "?"}=${v.quotaValue ?? "?"}`),
    });
    console.log(
      `[talk] ${model} status=${response.status} ${payload?.error?.status ?? ""} ${apiMessage.slice(0, 200)}`,
    );
    if (response.status === 400 && /API key/i.test(apiMessage)) {
      return demo(
        "Gemini API 키가 올바르지 않아 연습 대화로 답하고 있어요. Vercel의 GEMINI_API_KEY를 확인해 주세요.",
      );
    }
    if (response.status === 404 || response.status === 429 || response.status >= 500) {
      continue;
    }
    break;
  }

  const sawQuota = trace.some((t) => t.status === 429);
  const sawBusy = trace.some((t) => t.status === 503);
  const QUOTA_NOTICE =
    "오늘 무료 AI 대화 한도(Gemini 모델당 하루 20회)를 다 썼어요. 한도는 매일 초기화되니 내일부터 다시 진짜 AI 대화가 돼요.";

  if (lastErrorType) {
    if (sawQuota) return demo(QUOTA_NOTICE);
    return demo(
      lastErrorType === "timeout"
        ? "AI 응답이 늦어서 연습 대화로 답했어요. 잠시 후 다시 보내 보세요."
        : "AI 서버에 연결하지 못해 연습 대화로 답했어요.",
    );
  }

  if (lastStatus !== 200 || !lastPayload) {
    // 마지막 시도의 상태만 보면 404·타임아웃이 남아 원인을 오해하므로, 실제로 겪은 실패를 우선해 안내한다.
    if (sawQuota) return demo(QUOTA_NOTICE);
    if (sawBusy) return demo("AI 서버가 잠시 붐벼서 연습 대화로 답했어요. 잠시 후 다시 보내 보세요.");
    return demo(`AI 응답을 받지 못해 연습 대화로 답했어요(코드 ${lastStatus || 503}).`);
  }

  if (lastPayload.promptFeedback?.blockReason) {
    return demo("이 이야기는 AI가 답하기 어려워해서 연습 대화로 답했어요.");
  }

  const rawText = candidateText(lastPayload);
  if (!rawText) {
    return demo("AI가 빈 답을 보내서 연습 대화로 답했어요. 다시 보내 보세요.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFence(rawText));
  } catch {
    return demo("AI 답을 정리하지 못해 연습 대화로 답했어요.");
  }

  const reply = coerceReply(parsed);
  if (!reply) {
    return demo("AI 답이 비어 있어서 연습 대화로 답했어요.");
  }

  // 대화 시작일 때는 교정 카드를 쓰지 않는다.
  if (input.mode === "start") {
    reply.correction_en = "";
    reply.correction_tip_ko = "";
    reply.praise_ko = "";
  }

  return NextResponse.json({
    ok: true,
    source: "gemini",
    model: succeededModel,
    notice: null,
    reply,
    ...(wantsDebug ? { debug: trace } : {}),
  });
}
