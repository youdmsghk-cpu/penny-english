"use client";

import { useState } from "react";

import { usePractice } from "@/lib/hooks";
import { calcStreak, DAILY_GOAL, dayKey, monthKey, pad2, totalPracticeDays } from "@/lib/practice";

const DOW = ["일", "월", "화", "수", "목", "금", "토"];

export function CalendarTab({ active }: { active: boolean }) {
  const { practice } = usePractice();
  const today = new Date();
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });

  const first = new Date(cursor.year, cursor.month, 1);
  const days = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const startDow = first.getDay();
  const todayKey = dayKey(today);
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  const streak = calcStreak(practice, today);
  const total = totalPracticeDays(practice);
  const todayCount = practice[todayKey] ?? 0;

  const move = (delta: number) => {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const goalMessage =
    todayCount >= DAILY_GOAL
      ? "오늘 목표 달성! 🌿 내일도 이어 가요."
      : todayCount === 0
        ? "프리토킹에서 한 문장 보내면 +1, 스크립트 완료도 +1이에요."
        : `오늘 ${todayCount}문장! ${DAILY_GOAL - todayCount}개 더 하면 목표 달성이에요.`;

  return (
    <section className={`panel${active ? " active" : ""}`} aria-label="연습 달력">
      <div className="panel-head">
        <h2>🗓️ 연습 달력</h2>
        <p>연습한 날엔 잎사귀 도장이 찍혀요. 오늘도 한 문장!</p>
      </div>

      <div className="card">
        <div className="cal-head">
          <button type="button" className="cal-nav" aria-label="이전 달" onClick={() => move(-1)}>
            ‹
          </button>
          <strong>
            {cursor.year}년 {cursor.month + 1}월
          </strong>
          <button type="button" className="cal-nav" aria-label="다음 달" onClick={() => move(1)}>
            ›
          </button>
        </div>
        <div className="cal-grid">
          {DOW.map((d) => (
            <div className="dow" key={d}>
              {d}
            </div>
          ))}
          {Array.from({ length: startDow }).map((_, i) => (
            <div className="day blank" key={`blank-${i}`} />
          ))}
          {Array.from({ length: days }).map((_, i) => {
            const day = i + 1;
            const key = monthKey(cursor.year, cursor.month, day);
            const stamped = practice[key] !== undefined;
            const isToday = key === todayKey;
            const isFuture =
              new Date(cursor.year, cursor.month, day).getTime() > todayStart && !stamped;
            const cls = [
              "day",
              stamped ? "stamped" : "",
              isToday ? "today" : "",
              isFuture ? "future" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <div className={cls} key={key} title={key}>
                <span>{day}</span>
                {stamped ? <span className="stamp">🌿</span> : null}
              </div>
            );
          })}
        </div>
        <div className="cal-legend">🌿 = 연습한 날 · 오늘은 초록 테두리</div>
      </div>

      <div className="card stats">
        <div className="stat">
          <span className="stat-num">{streak}</span>
          <span className="stat-label">일 연속 연습</span>
        </div>
        <div className="stat">
          <span className="stat-num">{total}</span>
          <span className="stat-label">총 연습한 날</span>
        </div>
        <div className="stat">
          <span className="stat-num">{todayCount}</span>
          <span className="stat-label">오늘 문장</span>
        </div>
      </div>

      <div className="card goal-card">
        <div className="row between">
          <strong>오늘의 목표 문장</strong>
          <span>
            {Math.min(todayCount, DAILY_GOAL)} / {DAILY_GOAL}
          </span>
        </div>
        <div className="gauge">
          <div
            className="gauge-fill"
            style={{ width: `${Math.min(100, (todayCount / DAILY_GOAL) * 100)}%` }}
          />
        </div>
        <p className="hint">{goalMessage}</p>
      </div>

      <p className="hint" style={{ textAlign: "center", marginTop: 16 }}>
        오늘 날짜 {today.getFullYear()}-{pad2(today.getMonth() + 1)}-{pad2(today.getDate())}
      </p>
    </section>
  );
}
