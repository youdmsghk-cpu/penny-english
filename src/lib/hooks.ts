"use client";

import { useMemo } from "react";

import { SEED_VOCAB } from "./content";
import { dayKey, type PracticeData } from "./practice";
import { STORAGE_KEYS, useStored } from "./store";
import type { VocabItem } from "./types";

export function makeSeedVocab(): VocabItem[] {
  const now = Date.now();
  return SEED_VOCAB.map((v, i) => ({ ...v, id: `s${i + 1}`, addedAt: now + i }));
}

export type AddResult = "added" | "duplicate" | "invalid";

export function useVocab() {
  const fallback = useMemo(makeSeedVocab, []);
  const { value, update, hydrated } = useStored<VocabItem[]>(STORAGE_KEYS.vocab, fallback);

  const addWord = (word: string, meaning: string, memo = ""): AddResult => {
    const w = word.trim();
    const m = meaning.trim();
    if (!w || !m) return "invalid";
    let result: AddResult = "added";
    update((prev) => {
      if (prev.some((v) => v.word.toLowerCase() === w.toLowerCase())) {
        result = "duplicate";
        return prev;
      }
      return [
        {
          id: `w${Date.now()}`,
          type: "word",
          word: w,
          meaning: m,
          memo: memo.trim(),
          known: false,
          addedAt: Date.now(),
        },
        ...prev,
      ];
    });
    return result;
  };

  const addSentence = (en: string, ko: string, from: string): AddResult => {
    const text = en.trim();
    const korean = (ko || "").trim();
    if (!text) return "invalid";
    let result: AddResult = "added";
    update((prev) => {
      if (prev.some((v) => v.word.toLowerCase() === text.toLowerCase())) {
        result = "duplicate";
        return prev;
      }
      return [
        {
          id: `s${Date.now()}`,
          type: "sentence",
          word: text,
          meaning: korean,
          memo: from,
          known: false,
          addedAt: Date.now(),
        },
        ...prev,
      ];
    });
    return result;
  };

  const remove = (id: string) => update((prev) => prev.filter((v) => v.id !== id));

  const toggleKnown = (id: string) =>
    update((prev) => prev.map((v) => (v.id === id ? { ...v, known: !v.known } : v)));

  const setKnown = (id: string, known: boolean) =>
    update((prev) => prev.map((v) => (v.id === id ? { ...v, known } : v)));

  return { vocab: value, hydrated, addWord, addSentence, remove, toggleKnown, setKnown };
}

export function usePractice() {
  const { value, update, hydrated } = useStored<PracticeData>(STORAGE_KEYS.practice, {});
  const mark = (n = 1) =>
    update((prev) => {
      const key = dayKey();
      return { ...prev, [key]: (prev[key] ?? 0) + n };
    });
  return { practice: value, mark, hydrated };
}
