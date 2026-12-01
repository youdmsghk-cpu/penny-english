"use client";

import { useMemo, useState } from "react";

import { usePractice, useVocab } from "@/lib/hooks";
import { speak } from "@/lib/speech";
import type { VocabItem } from "@/lib/types";

import { useToast } from "./Toast";

type Filter = "all" | "review" | "known";

type QuizQuestion = { word: string; answer: string; opts: string[] };
type QuizState = {
  qs: QuizQuestion[];
  i: number;
  score: number;
  picked: number | null;
  finished: boolean;
};
type FlashState = {
  queue: VocabItem[];
  i: number;
  known: number;
  unknown: number;
  revealed: boolean;
  finished: boolean;
};

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function VocabTab({ active }: { active: boolean }) {
  const toast = useToast();
  const { vocab, addWord, remove, toggleKnown, setKnown } = useVocab();
  const { mark } = usePractice();

  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [memo, setMemo] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [flash, setFlash] = useState<FlashState | null>(null);

  const words = useMemo(() => vocab.filter((v) => v.type === "word"), [vocab]);
  const testOpen = quiz !== null || flash !== null;

  const counts = {
    all: vocab.length,
    review: vocab.filter((v) => !v.known).length,
    known: vocab.filter((v) => v.known).length,
  };

  const items = vocab.filter((v) =>
    filter === "review" ? !v.known : filter === "known" ? v.known : true,
  );

  const submitWord = () => {
    const result = addWord(word, meaning, memo);
    if (result === "added") {
      setWord("");
      setMeaning("");
      setMemo("");
      toast.show("단어장에 담았어요 📌");
    } else if (result === "duplicate") {
      toast.show("이미 담긴 단어예요. 목록에서 확인해 보세요.");
    } else {
      toast.show("영어 단어와 한국어 뜻을 모두 적어 주세요.");
    }
  };

  const startQuiz = () => {
    if (words.length < 4) {
      toast.show("4지선다 퀴즈는 단어가 4개 이상 있어야 만들 수 있어요.");
      return;
    }
    const picked = shuffle(words).slice(0, Math.min(5, words.length));
    const qs: QuizQuestion[] = picked.map((w) => {
      const others: string[] = [];
      const seen = new Set<string>([w.meaning]);
      shuffle(words).forEach((x) => {
        if (others.length >= 3) return;
        if (!seen.has(x.meaning)) {
          seen.add(x.meaning);
          others.push(x.meaning);
        }
      });
      return { word: w.word, answer: w.meaning, opts: shuffle([w.meaning, ...others]) };
    });
    setFlash(null);
    setQuiz({ qs, i: 0, score: 0, picked: null, finished: false });
  };

  const answerQuiz = (idx: number) => {
    if (!quiz || quiz.picked !== null) return;
    const q = quiz.qs[quiz.i];
    const correct = q.opts[idx] === q.answer;
    setQuiz({ ...quiz, picked: idx, score: quiz.score + (correct ? 1 : 0) });
  };

  const nextQuiz = () => {
    if (!quiz) return;
    if (quiz.i + 1 < quiz.qs.length) {
      setQuiz({ ...quiz, i: quiz.i + 1, picked: null });
    } else {
      setQuiz({ ...quiz, finished: true });
      mark(1);
    }
  };

  const startFlash = () => {
    if (words.length === 0) {
      toast.show("플래시카드로 볼 단어가 없어요. 먼저 단어를 담아 주세요.");
      return;
    }
    setQuiz(null);
    setFlash({ queue: shuffle(words), i: 0, known: 0, unknown: 0, revealed: false, finished: false });
  };

  const revealFlash = () => {
    if (!flash) return;
    setFlash({ ...flash, revealed: true });
  };

  const answerFlash = (knew: boolean) => {
    if (!flash) return;
    const card = flash.queue[flash.i];
    setKnown(card.id, knew);
    const known = flash.known + (knew ? 1 : 0);
    const unknown = flash.unknown + (knew ? 0 : 1);
    const next = flash.i + 1;
    if (next >= flash.queue.length) {
      setFlash({ ...flash, known, unknown, i: next, revealed: false, finished: true });
      mark(1);
    } else {
      setFlash({ ...flash, known, unknown, i: next, revealed: false });
    }
  };

  const closeTest = () => {
    setQuiz(null);
    setFlash(null);
  };

  return (
    <section className={`panel${active ? " active" : ""}`} aria-label="단어장">
      <div className="panel-head">
        <h2>🔤 단어장</h2>
        <p>모르는 단어는 여기 담아 두고, 테스트로 확인해요.</p>
      </div>

      <div className="card">
        <div className="fb-label" style={{ marginBottom: 9 }}>
          단어 추가
        </div>
        <div className="add-form">
          <input
            type="text"
            value={word}
            placeholder="영어 단어 (예: purr)"
            autoComplete="off"
            maxLength={80}
            onChange={(e) => setWord(e.target.value)}
          />
          <input
            type="text"
            value={meaning}
            placeholder="한국어 뜻 (예: 그르렁거리다)"
            autoComplete="off"
            maxLength={80}
            onChange={(e) => setMeaning(e.target.value)}
          />
          <input
            type="text"
            value={memo}
            placeholder="메모·예문 (선택) — My cat purrs when I pet him."
            autoComplete="off"
            maxLength={140}
            onChange={(e) => setMemo(e.target.value)}
          />
          <button type="button" className="btn primary sm" onClick={submitWord}>
            ＋ 단어장에 저장
          </button>
        </div>
      </div>

      <div className="card">
        <div className="row between">
          <strong style={{ fontSize: 13.5 }}>단어 테스트</strong>
          <span className="count-chip">테스트 단어 {words.length}개</span>
        </div>
        <p className="hint">4지선다 퀴즈로 확인하거나, 플래시카드로 넘겨 보세요.</p>
        {!testOpen ? (
          <div className="row wrap">
            <button type="button" className="btn primary sm" onClick={startQuiz}>
              🎯 4지선다 퀴즈
            </button>
            <button type="button" className="btn soft sm" onClick={startFlash}>
              🃏 플래시카드
            </button>
          </div>
        ) : null}

        <div id="test-area">
          {quiz && !quiz.finished ? (
            <>
              <div className="quiz-head">
                <span>
                  문제 {quiz.i + 1} / {quiz.qs.length}
                </span>
                <span>점수 {quiz.score}</span>
              </div>
              <div className="quiz-word">{quiz.qs[quiz.i].word}</div>
              <div className="quiz-options">
                {quiz.qs[quiz.i].opts.map((opt, idx) => {
                  const q = quiz.qs[quiz.i];
                  const answered = quiz.picked !== null;
                  const isAnswer = opt === q.answer;
                  const isPicked = quiz.picked === idx;
                  const cls = answered
                    ? isAnswer
                      ? "quiz-opt correct"
                      : isPicked
                        ? "quiz-opt wrong"
                        : "quiz-opt"
                    : "quiz-opt";
                  return (
                    <button
                      key={`${q.word}-${idx}`}
                      type="button"
                      className={cls}
                      disabled={answered}
                      onClick={() => answerQuiz(idx)}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {quiz.picked !== null ? (
                <>
                  <p
                    className={`quiz-mark ${quiz.qs[quiz.i].opts[quiz.picked] === quiz.qs[quiz.i].answer ? "ok" : "no"}`}
                  >
                    {quiz.qs[quiz.i].opts[quiz.picked] === quiz.qs[quiz.i].answer
                      ? "✅ 맞았어요!"
                      : `❌ 아쉬워요. 정답은 “${quiz.qs[quiz.i].answer}”`}
                  </p>
                  <button type="button" className="btn primary sm" onClick={nextQuiz}>
                    {quiz.i + 1 < quiz.qs.length ? "다음 문제 →" : "결과 보기"}
                  </button>
                </>
              ) : null}
            </>
          ) : null}

          {quiz && quiz.finished ? (
            <div className="quiz-result">
              <div className="quiz-score">
                {quiz.score}
                <span> / {quiz.qs.length}</span>
              </div>
              <p>
                {quiz.score === quiz.qs.length
                  ? "완벽해요! 오늘 단어는 다 잡았어요 🌿"
                  : quiz.score >= quiz.qs.length * 0.6
                    ? "좋아요. 틀린 단어는 복습 필요로 남겨 두세요."
                    : "괜찮아요. 한 번 더 돌리면 금방 익어요."}
              </p>
              <div className="row wrap">
                <button type="button" className="btn primary sm" onClick={startQuiz}>
                  🎯 다시 테스트
                </button>
                <button type="button" className="btn soft sm" onClick={closeTest}>
                  닫기
                </button>
              </div>
            </div>
          ) : null}

          {flash && !flash.finished ? (
            <div className="flash">
              <div className="quiz-head">
                <span>
                  카드 {flash.i + 1} / {flash.queue.length}
                </span>
                <span>
                  알아요 {flash.known} · 헷갈려요 {flash.unknown}
                </span>
              </div>
              <div className="flash-word">{flash.queue[flash.i].word}</div>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => speak(flash.queue[flash.i].word, 0.9)}
              >
                🔊 발음 듣기
              </button>
              {flash.revealed ? (
                <>
                  <div className="flash-meaning">
                    {flash.queue[flash.i].meaning}
                    {flash.queue[flash.i].memo ? (
                      <div className="vi-memo" style={{ marginTop: 6 }}>
                        {flash.queue[flash.i].memo}
                      </div>
                    ) : null}
                  </div>
                  <div className="row gap8">
                    <button type="button" className="btn soft" onClick={() => answerFlash(true)}>
                      🙆 알아요
                    </button>
                    <button type="button" className="btn warn" onClick={() => answerFlash(false)}>
                      🤔 헷갈려요
                    </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  className="btn primary sm"
                  style={{ marginTop: 10 }}
                  onClick={revealFlash}
                >
                  뜻 보기
                </button>
              )}
            </div>
          ) : null}

          {flash && flash.finished ? (
            <div className="quiz-result">
              <div className="quiz-score">
                {flash.known}
                <span> / {flash.queue.length}</span>
              </div>
              <p>
                {flash.known === flash.queue.length
                  ? "전부 알아요! 오늘 단어는 완벽해요 🌿"
                  : flash.known >= flash.queue.length / 2
                    ? "절반 넘게 알아요. 헷갈린 단어만 다시 보면 돼요."
                    : "헷갈린 단어는 복습 필요로 표시해 뒀어요. 내일 한 번 더!"}
              </p>
              <div className="row wrap">
                <button type="button" className="btn primary sm" onClick={startFlash}>
                  🃏 다시 넘기기
                </button>
                <button type="button" className="btn soft sm" onClick={closeTest}>
                  닫기
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {!testOpen ? (
        <div className="chips" role="tablist" aria-label="단어 필터">
          <button
            type="button"
            role="tab"
            aria-selected={filter === "all"}
            className={`chip${filter === "all" ? " active" : ""}`}
            onClick={() => setFilter("all")}
          >
            전체 {counts.all}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "review"}
            className={`chip${filter === "review" ? " active" : ""}`}
            onClick={() => setFilter("review")}
          >
            복습 필요 {counts.review}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === "known"}
            className={`chip${filter === "known" ? " active" : ""}`}
            onClick={() => setFilter("known")}
          >
            암기 완료 {counts.known}
          </button>
        </div>
      ) : null}

      {!testOpen ? (
        <ul style={{ padding: 0, margin: 0 }}>
          {items.length === 0 ? (
            <li className="empty">
              {filter === "all"
                ? "아직 담은 단어가 없어요. 위에서 첫 단어를 추가해 보세요."
                : "이 조건에 맞는 단어가 없어요."}
            </li>
          ) : (
            items.map((v) => (
              <li key={v.id} className={`vocab-item${v.known ? " known" : ""}`}>
                <div className="vi-top">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className={`vi-word${v.type === "sentence" ? " sentence" : ""}`}>
                      {v.type === "sentence" ? "📌 " : ""}
                      {v.word}
                    </div>
                    <div className="vi-meaning">{v.meaning}</div>
                    {v.memo ? <div className="vi-memo">{v.memo}</div> : null}
                  </div>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="발음 듣기"
                    onClick={() => speak(v.word, 0.9)}
                  >
                    🔊
                  </button>
                </div>
                <div className="vi-actions">
                  <button
                    type="button"
                    className={`chip${v.known ? " active" : ""}`}
                    style={{ minHeight: 30, padding: "6px 10px", fontSize: 10.5 }}
                    onClick={() => {
                      toggleKnown(v.id);
                      toast.show(v.known ? "🔄 복습 필요로 되돌렸어요" : "✅ 암기 완료로 표시했어요");
                    }}
                  >
                    {v.known ? "✅ 암기 완료" : "🔄 복습 필요"}
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label="삭제"
                    style={{ marginLeft: "auto" }}
                    onClick={() => {
                      remove(v.id);
                      toast.show(`“${v.word}”을(를) 뺐어요.`);
                    }}
                  >
                    🗑
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </section>
  );
}
