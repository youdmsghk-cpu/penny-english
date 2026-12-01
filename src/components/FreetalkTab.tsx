"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { TOPICS, topicByKey } from "@/lib/content";
import { usePractice, useVocab } from "@/lib/hooks";
import { speak, startDictation, speechRecognitionSupported, type RecognitionHandle } from "@/lib/speech";
import { STORAGE_KEYS, useStored } from "@/lib/store";
import type { ChatTurn, TalkReply, TalkSuccess, TopicKey } from "@/lib/types";

import { useToast } from "./Toast";

let seq = 0;
function nextId(): string {
  seq += 1;
  return `${Date.now()}-${seq}`;
}

type TalkResponse =
  | { ok: true; data: TalkSuccess }
  | { ok: false; message: string };

async function requestTalk(body: {
  topic: TopicKey;
  mode: "start" | "reply";
  message?: string;
  history: { role: "rian" | "penny"; text: string }[];
}): Promise<TalkResponse> {
  try {
    const res = await fetch("/api/talk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json()) as
      | TalkSuccess
      | { ok: false; code?: string; message?: string };
    if (res.ok && data && data.ok === true) {
      return { ok: true, data };
    }
    const message =
      data && "message" in data && typeof data.message === "string"
        ? data.message
        : "리안의 답을 받지 못했어요. 잠시 후 다시 보내 주세요.";
    return { ok: false, message };
  } catch {
    return { ok: false, message: "인터넷 연결을 확인하고 다시 보내 주세요." };
  }
}

export function FreetalkTab({ active }: { active: boolean }) {
  const toast = useToast();
  const { addWord, addSentence } = useVocab();
  const { mark } = usePractice();

  const { value: topic, update: setTopic } = useStored<TopicKey>(STORAGE_KEYS.topic, "free");
  const { value: messages, update: setMessages, hydrated } = useStored<ChatTurn[]>(
    STORAGE_KEYS.chat,
    [],
  );
  const { value: autoRead, update: setAutoRead } = useStored<boolean>(STORAGE_KEYS.autoRead, true);

  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [starting, setStarting] = useState(false);
  const [notice, setNotice] = useState("");
  const [koOpen, setKoOpen] = useState<Record<string, boolean>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [failed, setFailed] = useState("");

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const startedFor = useRef<string | null>(null);
  const recognitionRef = useRef<RecognitionHandle | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const activeTopic = topicByKey(topic);
  const lastRian = [...messages].reverse().find((m) => m.role === "rian");
  const hint = lastRian?.hintEn ? lastRian : null;

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, pending, starting, notice, scrollToBottom]);

  const speakReply = useCallback(
    (text: string) => {
      if (!speak(text, 1)) {
        toast.show("이 브라우저에서는 소리를 낼 수 없어요. 직접 따라 읽어 보세요.");
      }
    },
    [toast],
  );

  const startConversation = useCallback(
    async (key: TopicKey) => {
      setStarting(true);
      setHintOpen(false);
      setFailed("");
      const result = await requestTalk({ topic: key, mode: "start", history: [] });
      setStarting(false);
      if (!result.ok) {
        setNotice(result.message);
        return;
      }
      const reply = result.data.reply;
      const turn: ChatTurn = {
        id: nextId(),
        role: "rian",
        en: reply.reply_en,
        ko: reply.reply_ko,
        hintEn: reply.hint_en,
        hintKo: reply.hint_ko,
        suggestions: reply.vocab_suggestions,
        at: Date.now(),
      };
      setMessages([turn]);
      setNotice(result.data.notice ?? "");
      if (autoRead) speakReply(reply.reply_en);
    },
    [autoRead, setMessages, speakReply],
  );

  // 첫 진입 / 저장된 대화가 없을 때 리안이 먼저 말을 건다.
  useEffect(() => {
    if (!hydrated) return;
    if (messages.length > 0) return;
    if (startedFor.current === topic) return;
    startedFor.current = topic;
    void startConversation(topic);
  }, [hydrated, messages.length, startConversation, topic]);

  const applyReply = useCallback(
    (pennyId: string, reply: TalkReply, data: TalkSuccess) => {
      setMessages((prev) => {
        const patched = prev.map((m) =>
          m.id === pennyId
            ? {
                ...m,
                correctionEn: reply.correction_en,
                correctionTipKo: reply.correction_tip_ko,
                praiseKo: reply.praise_ko,
              }
            : m,
        );
        const rianTurn: ChatTurn = {
          id: nextId(),
          role: "rian",
          en: reply.reply_en,
          ko: reply.reply_ko,
          hintEn: reply.hint_en,
          hintKo: reply.hint_ko,
          suggestions: reply.vocab_suggestions,
          at: Date.now(),
        };
        return [...patched, rianTurn].slice(-40);
      });
      setNotice(data.notice ?? "");
      setHintOpen(false);
      setFailed("");
      if (autoRead) speakReply(reply.reply_en);
    },
    [autoRead, setMessages, speakReply],
  );

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || pending || starting) return;
      const history = messages
        .filter((m) => m.en.trim().length > 0)
        .map((m) => ({ role: m.role, text: m.en }));

      const pennyId = nextId();
      const pennyTurn: ChatTurn = {
        id: pennyId,
        role: "penny",
        en: text,
        at: Date.now(),
      };
      setMessages((prev) => [...prev, pennyTurn]);
      setInput("");
      setPending(true);
      setFailed("");

      const result = await requestTalk({ topic, mode: "reply", message: text, history });
      setPending(false);

      if (!result.ok) {
        setNotice(result.message);
        setFailed(text);
        return;
      }
      applyReply(pennyId, result.data.reply, result.data);
      mark(1);
    },
    [applyReply, mark, messages, pending, setMessages, starting, topic],
  );

  const onMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    if (!speechRecognitionSupported()) {
      toast.show("이 브라우저에서는 음성 인식이 안 돼요. 키보드로 입력해 주세요.");
      return;
    }
    const handle = startDictation({
      onText: (text) => setInput(text),
      onEnd: () => {
        setListening(false);
        inputRef.current?.focus();
      },
      onError: (code) => {
        setListening(false);
        if (code === "not-allowed" || code === "service-not-allowed") {
          toast.show("마이크 권한을 허용하면 말해서 입력할 수 있어요.");
        } else if (code === "no-speech") {
          toast.show("잘 안 들렸어요. 한 번 더 말해 볼까요?");
        } else {
          toast.show("음성 인식이 잠깐 멈췄어요. 다시 눌러 보세요.");
        }
      },
    });
    if (!handle) {
      toast.show("이 브라우저에서는 음성 인식이 안 돼요. 키보드로 입력해 주세요.");
      return;
    }
    recognitionRef.current = handle;
    setListening(true);
    toast.show("🎙️ 말해 보세요. 다 말하면 마이크를 다시 누르면 돼요.");
  };

  const saveSentence = (en: string, ko: string) => {
    const result = addSentence(en, ko, `프리토킹 · ${activeTopic.label}`);
    toast.show(
      result === "added"
        ? "📌 교정 노트와 단어장에 담았어요"
        : result === "duplicate"
          ? "이미 담겨 있어요. 노트에서 확인해 보세요."
          : "담을 문장이 없어요.",
    );
  };

  const saveWord = (word: string, meaning: string) => {
    const result = addWord(word, meaning, `프리토킹 · ${activeTopic.label}`);
    toast.show(
      result === "added" ? `＋ “${word}” 단어장에 담았어요` : "이미 담긴 단어예요.",
    );
  };

  const changeTopic = (key: TopicKey) => {
    if (key === topic || pending) return;
    setTopic(key);
    setMessages([]);
    setNotice("");
    setHintOpen(false);
    startedFor.current = key;
    void startConversation(key);
  };

  return (
    <section className={`panel talk${active ? " active" : ""}`} aria-label="프리토킹">
      <div className="talk-top">
        <div className="topics" role="tablist" aria-label="대화 주제">
          {TOPICS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={t.key === topic}
              className={`chip${t.key === topic ? " active" : ""}`}
              onClick={() => changeTopic(t.key)}
            >
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
        <div className="talk-sub">
          <p>{activeTopic.summary}</p>
          <button
            type="button"
            className={`autoread${autoRead ? " on" : ""}`}
            aria-pressed={autoRead}
            onClick={() => {
              setAutoRead((prev) => !prev);
              toast.show(autoRead ? "자동 읽기를 껐어요." : "리안이 영어로 읽어 줄게요.");
            }}
          >
            <span className="dot" />
            자동 읽기 {autoRead ? "ON" : "OFF"}
          </button>
        </div>
      </div>

      <div className="chat-scroll" ref={scrollRef} data-testid="chat-scroll">
        {notice ? <div className="notice-bar">{notice}</div> : null}

        {messages.map((m, i) => {
          const prevWords =
            m.role === "rian" && i > 0 ? new Set((messages[i - 1].suggestions ?? []).map((s) => s.word)) : null;
          const suggestions = (m.suggestions ?? []).filter((s) => !prevWords?.has(s.word));
          return m.role === "rian" ? (
            <div className="msg rian" key={m.id}>
              <div className="avatar" aria-hidden="true">
                🌿
              </div>
              <div className="msg-body">
                <span className="msg-name">리안</span>
                <div className="bubble rian" data-testid="rian-bubble">
                  {m.en}
                </div>
                {koOpen[m.id] && m.ko ? <div className="bubble-ko">{m.ko}</div> : null}
                <div className="bubble-actions">
                  {m.ko ? (
                    <button
                      type="button"
                      className={`mini-btn${koOpen[m.id] ? " on" : ""}`}
                      onClick={() => setKoOpen((prev) => ({ ...prev, [m.id]: !prev[m.id] }))}
                    >
                      {koOpen[m.id] ? "한국어 뜻 가리기 ▴" : "한국어 뜻 보기 ▾"}
                    </button>
                  ) : null}
                  <button type="button" className="mini-btn" onClick={() => speak(m.en, 1)}>
                    🔊 1.0x
                  </button>
                  <button type="button" className="mini-btn" onClick={() => speak(m.en, 0.75)}>
                    🐢 0.75x
                  </button>
                  <button
                    type="button"
                    className="mini-btn"
                    onClick={() => saveSentence(m.en, m.ko ?? "")}
                  >
                    📌 담기
                  </button>
                </div>
                {suggestions.length > 0 ? (
                  <div className="word-chips">
                    {suggestions.map((s) => (
                      <button
                        key={s.word}
                        type="button"
                        className="mini-btn"
                        onClick={() => saveWord(s.word, s.meaning)}
                      >
                        ＋ {s.word} · {s.meaning}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="msg penny" key={m.id}>
              <div className="avatar" aria-hidden="true">
                🙋‍♀️
              </div>
              <div className="msg-body">
                <span className="msg-name">페니</span>
                <div className="bubble penny" data-testid="penny-bubble">
                  {m.en}
                </div>
                {m.correctionEn || m.praiseKo ? (
                  <div className="correction" data-testid="correction-card">
                    <div className="correction-head">
                      <span>🌿 리안의 교정</span>
                      {!m.correctionTipKo && m.praiseKo ? <span className="ok">완벽해요</span> : null}
                    </div>
                    {m.correctionEn ? <div className="correction-en">{m.correctionEn}</div> : null}
                    {m.correctionTipKo ? (
                      <p className="correction-tip">💡 {m.correctionTipKo}</p>
                    ) : m.praiseKo ? (
                      <p className="correction-tip">{m.praiseKo}</p>
                    ) : null}
                    <div className="correction-actions">
                      {m.correctionEn ? (
                        <>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => speak(m.correctionEn ?? "", 0.9)}
                          >
                            🔊 듣기
                          </button>
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() => saveSentence(m.correctionEn ?? "", m.en)}
                          >
                            📌 교정 문장 담기
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ) : null}
                {suggestions.length > 0 ? (
                  <div className="word-chips">
                    {suggestions.map((s) => (
                      <button
                        key={`${m.id}-${s.word}`}
                        type="button"
                        className="mini-btn"
                        onClick={() => saveWord(s.word, s.meaning)}
                      >
                        ＋ {s.word}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}

        {starting || pending ? (
          <div className="msg rian">
            <div className="avatar" aria-hidden="true">
              🌿
            </div>
            <div className="msg-body">
              <span className="msg-name">리안</span>
              <div className="bubble rian">
                <span className="typing" aria-label="리안이 답을 쓰고 있어요">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {failed ? (
          <div className="notice-bar">
            {notice || "답을 받지 못했어요."}{" "}
            <button type="button" className="link-btn" onClick={() => void send(failed)}>
              다시 보내기 ↺
            </button>
          </div>
        ) : null}
      </div>

      <div className="composer">
        {hintOpen && hint ? (
          <div className="hint-card" data-testid="hint-card">
            <div className="label">💡 이렇게 답해 볼 수 있어요</div>
            <div className="en">{hint.hintEn}</div>
            {hint.hintKo ? <div className="ko">{hint.hintKo}</div> : null}
            <div className="correction-actions">
              <button
                type="button"
                className="mini-btn"
                onClick={() => {
                  setInput(hint.hintEn ?? "");
                  setHintOpen(false);
                  inputRef.current?.focus();
                }}
              >
                ✏️ 입력창에 넣기
              </button>
              <button
                type="button"
                className="mini-btn"
                onClick={() => speak(hint.hintEn ?? "", 0.75)}
              >
                🐢 0.75x
              </button>
            </div>
          </div>
        ) : null}

        <div className="composer-tools">
          <button
            type="button"
            className={`mini-btn${hintOpen ? " on" : ""}`}
            data-testid="hint-btn"
            onClick={() => {
              if (!hint) {
                toast.show("힌트는 리안이 질문한 뒤에 보여 드려요.");
                return;
              }
              setHintOpen((prev) => !prev);
            }}
          >
            💡 힌트 보기
          </button>
          <span className="hint" style={{ marginLeft: "auto" }}>
            {activeTopic.emoji} {activeTopic.label}
          </span>
        </div>

        <div className="composer-input">
          <button
            type="button"
            className={`mic${listening ? " listening" : ""}`}
            data-testid="mic-btn"
            aria-label="마이크로 말하기"
            aria-pressed={listening}
            onClick={onMic}
          >
            🎙️
          </button>
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            placeholder="영어로 한두 문장 적어 보세요."
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(input);
              }
            }}
            aria-label="내 영어 답변"
          />
          <button
            type="button"
            className="send"
            data-testid="send-btn"
            disabled={!input.trim() || pending || starting}
            onClick={() => void send(input)}
            aria-label="보내기"
          >
            ➤
          </button>
        </div>
      </div>
    </section>
  );
}
