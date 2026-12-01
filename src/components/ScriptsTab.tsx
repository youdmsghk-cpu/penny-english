"use client";

import { useMemo, useState } from "react";

import { CATEGORIES, categoryLabel, SCRIPTS } from "@/lib/content";
import { usePractice, useVocab } from "@/lib/hooks";
import { speak } from "@/lib/speech";
import { STORAGE_KEYS, useStored } from "@/lib/store";
import type { ScriptCategory } from "@/lib/types";

import { useToast } from "./Toast";

type Filter = "all" | ScriptCategory;

export function ScriptsTab({ active }: { active: boolean }) {
  const toast = useToast();
  const { addSentence } = useVocab();
  const { mark } = usePractice();
  const { value: doneIds, update: setDone, hydrated } = useStored<string[]>(
    STORAGE_KEYS.scriptDone,
    [],
  );
  const [filter, setFilter] = useState<Filter>("all");

  const items = useMemo(
    () => (filter === "all" ? SCRIPTS : SCRIPTS.filter((s) => s.cat === filter)),
    [filter],
  );
  const doneSet = useMemo(() => new Set(doneIds), [doneIds]);

  const doneCount = items.filter((s) => doneSet.has(s.id)).length;

  const toggleDone = (id: string) => {
    const already = doneSet.has(id);
    setDone((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    if (!already) {
      mark(1);
      toast.show("연습 완료 ✓ 오늘 목표에 +1");
    } else {
      toast.show("완료 표시를 풀었어요.");
    }
  };

  const save = (en: string, ko: string, cat: ScriptCategory) => {
    const result = addSentence(en, ko, `스크립트 · ${categoryLabel(cat)}`);
    toast.show(result === "added" ? "📌 단어장과 교정 노트에 담았어요" : "이미 담겨 있어요.");
  };

  return (
    <section className={`panel${active ? " active" : ""}`} aria-label="스크립트">
      <div className="panel-head">
        <h2>📖 스크립트</h2>
        <p>은화 님 상황으로 만든 문장이에요. 듣고, 따라 읽고, 완료 표시하세요.</p>
      </div>

      <div className="chips scroll compact" role="tablist" aria-label="스크립트 종류">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={filter === c.id}
            className={`chip${filter === c.id ? " active" : ""}`}
            onClick={() => setFilter(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="sc-count">
        {hydrated ? `${items.length}개 문장 · 완료 ${doneCount}개` : "문장을 불러오는 중…"}
      </div>

      {items.map((s) => {
        const done = doneSet.has(s.id);
        return (
          <article key={s.id} className={`card script-card${done ? " done" : ""}`}>
            <div className="sc-top">
              <span className="pill">{categoryLabel(s.cat)}</span>
              <span className="sc-tip">💡 {s.tip}</span>
            </div>
            <p className="en">{s.en}</p>
            <p className="ko">{s.ko}</p>
            <div className="row wrap">
              <button type="button" className="btn ghost sm" onClick={() => speak(s.en, 0.75)}>
                🐢 0.75x
              </button>
              <button type="button" className="btn ghost sm" onClick={() => speak(s.en, 1)}>
                🔊 1.0x
              </button>
              <button
                type="button"
                className="btn soft sm"
                onClick={() => save(s.en, s.ko, s.cat)}
              >
                📌 담기
              </button>
              <button
                type="button"
                className={`btn sm ${done ? "donebtn" : "ghost"}`}
                onClick={() => toggleDone(s.id)}
                aria-pressed={done}
              >
                {done ? "✓ 연습 완료" : "연습 완료"}
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
