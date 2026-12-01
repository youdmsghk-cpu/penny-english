export type PracticeData = Record<string, number>;

export function pad2(n: number): string {
  return (n < 10 ? "0" : "") + n;
}

/** YYYY-MM-DD (사용자 기기 시간대 기준) */
export function dayKey(d: Date = new Date()): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function monthKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

/** 오늘 연습했으면 오늘부터, 아직이면 어제부터 거슬러 세는 연속일 */
export function calcStreak(data: PracticeData, today: Date = new Date()): number {
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  let streak = 0;
  if (data[dayKey(cursor)] === undefined) cursor.setDate(cursor.getDate() - 1);
  while (data[dayKey(cursor)] !== undefined) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function totalPracticeDays(data: PracticeData): number {
  return Object.keys(data).length;
}

export const DAILY_GOAL = 5;
