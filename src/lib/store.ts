"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();

function notify(key: string) {
  const set = listeners.get(key);
  if (!set) return;
  set.forEach((fn) => fn());
}

function subscribe(key: string, fn: Listener): () => void {
  const set = listeners.get(key) ?? new Set<Listener>();
  set.add(fn);
  listeners.set(key, set);
  return () => {
    set.delete(fn);
    if (set.size === 0) listeners.delete(key);
  };
}

export function readStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStored<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장 공간이 가득 차도 앱은 계속 동작한다.
  }
  notify(key);
}

/**
 * localStorage에 값 하나를 저장하고, 같은 키를 쓰는 화면끼리 즉시 맞춰 준다.
 * 첫 렌더에서는 fallback을 쓰고, 마운트 뒤에 저장값을 읽어 수화 오류를 피한다.
 */
export function useStored<T>(key: string, fallback: T) {
  const fallbackRef = useRef(fallback);
  fallbackRef.current = fallback;
  const [value, setValue] = useState<T>(fallback);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setValue(readStored<T>(key, fallbackRef.current));
    setHydrated(true);
    return subscribe(key, () => setValue(readStored<T>(key, fallbackRef.current)));
  }, [key]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = readStored<T>(key, fallbackRef.current);
      const resolved = typeof next === "function" ? (next as (prev: T) => T)(current) : next;
      writeStored(key, resolved);
      setValue(resolved);
    },
    [key],
  );

  return { value, update, hydrated };
}

export const STORAGE_KEYS = {
  vocab: "penny.vocab.v2",
  scriptDone: "penny.scriptDone.v2",
  practice: "penny.practice.v2",
  chat: "penny.chat.v2",
  topic: "penny.topic.v2",
  autoRead: "penny.autoRead.v2",
} as const;
