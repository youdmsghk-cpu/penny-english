"use client";

import { PRINCIPLES } from "@/lib/content";
import { useVocab } from "@/lib/hooks";
import { speak } from "@/lib/speech";

import { useToast } from "./Toast";

export function NotesTab({ active }: { active: boolean }) {
  const toast = useToast();
  const { vocab, remove } = useVocab();
  const sentences = vocab.filter((v) => v.type === "sentence");

  return (
    <section className={`panel${active ? " active" : ""}`} aria-label="교정 노트">
      <div className="panel-head">
        <h2>📝 교정 노트</h2>
        <p>자주 걸리는 포인트만 모았어요. 예문은 눌러서 들어 보세요.</p>
      </div>

      {PRINCIPLES.map((p) => (
        <article className="card principle" key={p.title}>
          <div className="pr-head">
            <span className="pr-icon">{p.icon}</span>
            <h3 className="pr-title">{p.title}</h3>
          </div>
          <p className="pr-body">{p.body}</p>
          <div className="pr-ex">
            <span>{p.ex}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="예문 듣기"
              onClick={() => speak(p.ex, 0.9)}
            >
              🔊
            </button>
          </div>
        </article>
      ))}

      <div className="panel-sub">
        <h3>
          📌 담아 둔 문장 <span className="pill">{sentences.length}</span>
        </h3>
        <p className="hint">프리토킹·스크립트 탭에서 담은 문장이 여기 모여요.</p>
      </div>

      {sentences.length === 0 ? (
        <div className="card empty">
          <p className="hint" style={{ margin: 0 }}>
            아직 담은 문장이 없어요. 프리토킹에서 마음에 드는 문장을 📌로 담아 보세요.
          </p>
        </div>
      ) : (
        sentences.map((v) => (
          <div className="card bookmark-card" key={v.id}>
            <p className="en">{v.word}</p>
            {v.meaning ? <p className="ko">{v.meaning}</p> : null}
            <div className="row wrap">
              <button type="button" className="btn ghost sm" onClick={() => speak(v.word, 0.9)}>
                🔊 듣기
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => {
                  remove(v.id);
                  toast.show("담아 둔 문장에서 뺐어요.");
                }}
              >
                🗑 빼기
              </button>
              <span className="bm-from">{v.memo}</span>
            </div>
          </div>
        ))
      )}
    </section>
  );
}
