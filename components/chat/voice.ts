"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// The Web Speech API is not in TypeScript's DOM types.
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start(): void;
  stop(): void;
  abort(): void;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

const noop = () => () => {};
const useSupported = (test: () => boolean) => useSyncExternalStore(noop, test, () => false);

/** Dictation plus a live mic level written straight to the orb's transform. */
export function useMic(onText: (transcript: string) => void) {
  const supported = useSupported(() => "SpeechRecognition" in window || "webkitSpeechRecognition" in window);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const orb = useRef<HTMLSpanElement>(null);
  const session = useRef<{ rec: Recognition; cleanup: () => void } | null>(null);

  const stop = () => session.current?.rec.stop();

  const start = () => {
    const w = window as unknown as SpeechWindow;
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    let raf = 0;
    let over = false;
    let audio: AudioContext | undefined;
    let media: MediaStream | undefined;
    const cleanup = () => {
      over = true;
      cancelAnimationFrame(raf);
      media?.getTracks().forEach((t) => t.stop());
      audio?.close().catch(() => {});
      audio = media = undefined;
    };
    rec.lang = navigator.language;
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => onText(Array.from(e.results, (r) => r[0].transcript).join(""));
    rec.onerror = (e) => setError(e.error === "not-allowed" ? "Microphone access is blocked." : e.error === "aborted" ? "" : "Voice input stopped.");
    rec.onend = () => {
      cleanup();
      session.current = null;
      setListening(false);
    };
    session.current = { rec, cleanup };
    setError("");
    setListening(true);
    rec.start();

    // The level meter is decoration: if it fails, dictation still works.
    navigator.mediaDevices
      ?.getUserMedia({ audio: true })
      .then((stream) => {
        if (over) return stream.getTracks().forEach((t) => t.stop());
        media = stream;
        audio = new AudioContext();
        const analyser = audio.createAnalyser();
        analyser.fftSize = 256;
        audio.createMediaStreamSource(stream).connect(analyser);
        const data = new Uint8Array(analyser.fftSize);
        const tick = () => {
          analyser.getByteTimeDomainData(data);
          const rms = Math.sqrt(data.reduce((sum, v) => sum + ((v - 128) / 128) ** 2, 0) / data.length);
          if (orb.current) orb.current.style.transform = `scale(${1 + Math.min(rms * 6, 1.6)})`;
          raf = requestAnimationFrame(tick); // rAF already pauses in hidden tabs
        };
        tick();
      })
      .catch(() => {});
  };

  useEffect(
    () => () => {
      session.current?.cleanup();
      session.current?.rec.abort();
    },
    [],
  );

  return { supported, listening, error, orb, start, stop };
}

/** Read one reply aloud at a time. */
export function useReadAloud() {
  const supported = useSupported(() => "speechSynthesis" in window);
  const [speaking, setSpeaking] = useState<string | null>(null);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const toggle = (id: string, text: string) => {
    window.speechSynthesis.cancel();
    if (speaking === id) return setSpeaking(null);
    const utterance = new SpeechSynthesisUtterance(text.replace(/[*`#]/g, ""));
    const done = () => setSpeaking((s) => (s === id ? null : s));
    utterance.onend = done;
    utterance.onerror = done;
    setSpeaking(id);
    window.speechSynthesis.speak(utterance);
  };
  return { supported, speaking, toggle };
}
