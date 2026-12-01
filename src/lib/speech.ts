"use client";

/** 브라우저 음성 합성 · 음성 인식 도우미 (window 전용) */

type RecognitionEvent = {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
  resultIndex: number;
};

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
};

type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function speechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function speakSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices() ?? [];
    return (
      voices.find((v) => /^en(-|_)US/i.test(v.lang)) ??
      voices.find((v) => /^en/i.test(v.lang)) ??
      null
    );
  } catch {
    return null;
  }
}

export function speak(text: string, rate = 1): boolean {
  if (!speakSupported() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.pitch = 1;
    const voice = pickEnglishVoice();
    if (voice) utterance.voice = voice;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export type RecognitionHandle = {
  stop: () => void;
};

/**
 * 마이크로 영어(en-US) 한 문장을 받아쓴다.
 * 지원하지 않는 브라우저면 null을 돌려주고, 호출한 쪽에서 안내 문구를 보여 준다.
 */
export function startDictation(handlers: {
  onText: (text: string) => void;
  onEnd?: () => void;
  onError?: (code: string) => void;
}): RecognitionHandle | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) return null;

  let recognition: Recognition;
  try {
    recognition = new Ctor();
  } catch {
    return null;
  }

  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let finalText = "";

  recognition.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const result = event.results[i];
      const transcript = result[0]?.transcript ?? "";
      if (result.isFinal) finalText += transcript;
      else interim += transcript;
    }
    const shown = (finalText || interim).trim();
    if (shown) handlers.onText(shown);
  };

  recognition.onerror = (event) => {
    handlers.onError?.(event.error ?? "unknown");
  };

  recognition.onend = () => {
    handlers.onEnd?.();
  };

  try {
    recognition.start();
  } catch {
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // 이미 끝난 경우
      }
    },
  };
}
