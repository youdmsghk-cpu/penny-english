"use client";

import { useState } from "react";

import { calcStreak } from "@/lib/practice";
import { usePractice } from "@/lib/hooks";

import { CalendarTab } from "./CalendarTab";
import { FreetalkTab } from "./FreetalkTab";
import { NotesTab } from "./NotesTab";
import { PwaRegister } from "./PwaRegister";
import { ScriptsTab } from "./ScriptsTab";
import { ToastProvider } from "./Toast";
import { VocabTab } from "./VocabTab";

type TabKey = "talk" | "scripts" | "vocab" | "notes" | "calendar";

const TABS: { key: TabKey; icon: string; label: string }[] = [
  { key: "talk", icon: "🗣️", label: "프리토킹" },
  { key: "scripts", icon: "📖", label: "스크립트" },
  { key: "vocab", icon: "🔤", label: "단어장" },
  { key: "notes", icon: "📝", label: "노트" },
  { key: "calendar", icon: "🗓️", label: "달력" },
];

function Shell() {
  const [tab, setTab] = useState<TabKey>("talk");
  const { practice } = usePractice();
  const streak = calcStreak(practice);

  return (
    <div className="app">
      <header className="app-header">
        <div className="hdr-row">
          <div className="brand">🌿 Penny&apos;s English</div>
          <div className="hdr-badge">🌿 {streak}일</div>
        </div>
        <div className="sub">리안과 함께하는 영어 프리토킹 · 목표 OPIc IM2</div>
      </header>

      <main>
        <FreetalkTab active={tab === "talk"} />
        <ScriptsTab active={tab === "scripts"} />
        <VocabTab active={tab === "vocab"} />
        <NotesTab active={tab === "notes"} />
        <CalendarTab active={tab === "calendar"} />
      </main>

      <nav className="tabbar" role="tablist" aria-label="주요 메뉴">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tabbtn${tab === t.key ? " active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            <span className="ic">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export function PennyApp() {
  return (
    <ToastProvider>
      <PwaRegister />
      <Shell />
    </ToastProvider>
  );
}
