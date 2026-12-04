import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useNetwork } from '@/services/NetworkContext';

const SPEEDS = [0.85, 1.0, 1.25, 1.5] as const;

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_{1,2}(.*?)_{1,2}/g, '$1')
    .replace(/#([\p{L}\p{N}_]+)/gu, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitIntoChunks(text: string, maxLen = 180): string[] {
  const sentences = text.match(/[^.!?؟\n]+[.!?؟]?/g) || [text];
  const chunks: string[] = [];
  let current = '';

  for (const s of sentences) {
    const clean = s.trim();
    if (!clean) continue;
    if ((current + ' ' + clean).trim().length <= maxLen) {
      current = (current + ' ' + clean).trim();
    } else {
      if (current) chunks.push(current);
      current = clean;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function detectSpeechLang(text: string): string {
  if (/[\u0600-\u06FF\u0750-\u077F]/.test(text)) return 'fa-IR';
  if (/\b(yang|dengan|untuk|dari|adalah|cara|belajar|tentang|dalam)\b/i.test(text)) return 'id-ID';
  return 'en-US';
}

/** Pick the most natural / neural voice available in Web Speech API */
function pickBestWebVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const langPrefix = lang.split('-')[0].toLowerCase();
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = matching.length > 0 ? matching : voices;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = `${v.name} ${v.voiceURI}`.toLowerCase();
    let score = 0;
    if (v.lang.toLowerCase() === lang.toLowerCase()) score += 10;
    if (/natural|neural|online|wavenet|studio/.test(name)) score += 60;
    if (/aria|jenny|guy|samantha|ava|daniel|karen|serena|moira|allison/.test(name)) score += 40;
    if (/google/.test(name)) score += 35;
    if (/microsoft/.test(name)) score += 25;
    if (/enhanced|premium/.test(name)) score += 30;
    if (/espeak|compact|robot/.test(name)) score -= 40;
    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] || null;
}

/** Pick the highest quality voice available in expo-speech */
async function pickBestNativeVoice(lang: string): Promise<string | undefined> {
  try {
    const Speech = require('expo-speech');
    if (!Speech?.getAvailableVoicesAsync) return undefined;
    const voices: any[] = (await Speech.getAvailableVoicesAsync()) || [];
    const langPrefix = lang.split('-')[0].toLowerCase();
    const matching = voices.filter((v) =>
      String(v?.language || '').toLowerCase().startsWith(langPrefix)
    );
    if (matching.length === 0) return undefined;

    const score = (v: any): number => {
      const id = `${v?.name || ''} ${v?.identifier || ''}`.toLowerCase();
      let s = 0;
      if (String(v?.quality || '').toLowerCase() === 'enhanced') s += 50;
      if (/enhanced|premium|neural|natural|network|wavenet/.test(id)) s += 45;
      if (/samantha|ava|daniel|karen|serena|siri/.test(id)) s += 30;
      if (String(v?.language || '').toLowerCase() === lang.toLowerCase()) s += 10;
      return s;
    };

    const best = [...matching].sort((a, b) => score(b) - score(a))[0];
    return best?.identifier;
  } catch {
    return undefined;
  }
}

export function usePostAudio(title: string, content: string) {
  const { isOnline, checkConnection } = useNetwork();

  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const [speedIndex, setSpeedIndex] = useState<number>(1);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [notice, setNotice] = useState<string>('');

  const isPlayingRef = useRef(false);
  const chunkIndexRef = useRef(0);
  const spokenCharsRef = useRef(0);
  const speedRef = useRef<number>(1.0);
  const nativeVoiceRef = useRef<string | undefined>(undefined);
  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fullText = useMemo(() => {
    const cleanBody = stripMarkdownForSpeech(content || '');
    return `${(title || '').trim()}. ${cleanBody}`.trim();
  }, [title, content]);

  const chunks = useMemo(() => splitIntoChunks(fullText), [fullText]);
  const totalChars = useMemo(
    () => Math.max(1, chunks.reduce((sum, c) => sum + c.length, 0)),
    [chunks]
  );
  const chunkOffsets = useMemo(() => {
    const offsets: number[] = [];
    let acc = 0;
    for (const c of chunks) {
      offsets.push(acc);
      acc += c.length;
    }
    return offsets;
  }, [chunks]);

  const speechLang = useMemo(() => detectSpeechLang(fullText), [fullText]);

  // Preload best available voice
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    } else if (Platform.OS !== 'web') {
      pickBestNativeVoice(speechLang).then((id) => {
        nativeVoiceRef.current = id;
      });
    }
  }, [speechLang]);

  const clearProgressTimer = useCallback(() => {
    if (progressTimerRef.current) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
    }
  }, []);

  const stopEngine = useCallback(() => {
    isPlayingRef.current = false;
    clearProgressTimer();
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    } else {
      try {
        const Speech = require('expo-speech');
        Speech?.stop?.();
      } catch {}
    }
  }, [clearProgressTimer]);

  useEffect(() => {
    return () => {
      stopEngine();
    };
  }, [stopEngine, title]);

  useEffect(() => {
    if (!isOnline && (status === 'playing' || status === 'loading')) {
      stopEngine();
      setStatus('error');
      setNotice('Connection lost — audio paused.');
    } else if (isOnline && status === 'error') {
      setNotice('');
      setStatus('paused');
    }
  }, [isOnline, status, stopEngine]);

  const startSmoothChunkTimer = useCallback(
    (idx: number) => {
      clearProgressTimer();
      const baseChars = chunkOffsets[idx] ?? 0;
      const chunkLen = chunks[idx]?.length || 1;
      const startedAt = Date.now();
      // ~14.5 chars/sec at 1.0x speed
      const charsPerMs = (14.5 * speedRef.current) / 1000;

      progressTimerRef.current = setInterval(() => {
        if (!isPlayingRef.current) {
          clearProgressTimer();
          return;
        }
        const elapsed = Date.now() - startedAt;
        const estimatedInChunk = Math.min(chunkLen * 0.94, elapsed * charsPerMs);
        const currentTotal = Math.max(spokenCharsRef.current, baseChars + estimatedInChunk);
        spokenCharsRef.current = currentTotal;
        const pct = Math.min(99, Math.floor((currentTotal / totalChars) * 100));
        setProgressPct(pct);
      }, 250);
    },
    [chunkOffsets, chunks, totalChars, clearProgressTimer]
  );

  const speakChunk = useCallback(
    (idx: number) => {
      if (!isPlayingRef.current) return;
      if (idx >= chunks.length) {
        isPlayingRef.current = false;
        clearProgressTimer();
        chunkIndexRef.current = 0;
        spokenCharsRef.current = 0;
        setProgressPct(100);
        setTimeout(() => {
          if (!isPlayingRef.current) {
            setProgressPct(0);
            setStatus('idle');
          }
        }, 500);
        return;
      }

      chunkIndexRef.current = idx;
      const baseChars = chunkOffsets[idx] ?? 0;
      if (idx === 0 && spokenCharsRef.current === 0) {
        setProgressPct(0);
      } else {
        spokenCharsRef.current = Math.max(spokenCharsRef.current, baseChars);
        setProgressPct(Math.min(99, Math.floor((spokenCharsRef.current / totalChars) * 100)));
      }

      if (Platform.OS === 'web') {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          isPlayingRef.current = false;
          setStatus('error');
          setNotice('Reading audio is unavailable on this browser.');
          return;
        }
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(chunks[idx]);
          utterance.lang = speechLang;
          utterance.rate = speedRef.current;
          utterance.pitch = 0.98;
          const bestVoice = pickBestWebVoice(speechLang);
          if (bestVoice) utterance.voice = bestVoice;

          utterance.onstart = () => {
            startSmoothChunkTimer(idx);
          };
          utterance.onboundary = (ev: any) => {
            if (!isPlayingRef.current) return;
            if (typeof ev?.charIndex === 'number') {
              const currentTotal = baseChars + ev.charIndex;
              spokenCharsRef.current = currentTotal;
              setProgressPct(Math.min(99, Math.floor((currentTotal / totalChars) * 100)));
            }
          };
          utterance.onend = () => {
            clearProgressTimer();
            if (isPlayingRef.current) {
              spokenCharsRef.current = baseChars + chunks[idx].length;
              speakChunk(idx + 1);
            }
          };
          utterance.onerror = (ev: any) => {
            clearProgressTimer();
            if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
            isPlayingRef.current = false;
            setStatus('error');
            setNotice('Audio paused. Check your internet and try again.');
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          clearProgressTimer();
          isPlayingRef.current = false;
          setStatus('error');
          setNotice('Reading audio is temporarily unavailable.');
        }
      } else {
        try {
          const Speech = require('expo-speech');
          if (!Speech?.speak) throw new Error('unavailable');
          startSmoothChunkTimer(idx);
          Speech.speak(chunks[idx], {
            language: speechLang,
            voice: nativeVoiceRef.current,
            rate: speedRef.current,
            pitch: 0.98,
            onDone: () => {
              clearProgressTimer();
              if (isPlayingRef.current) {
                spokenCharsRef.current = baseChars + chunks[idx].length;
                speakChunk(idx + 1);
              }
            },
            onError: () => {
              clearProgressTimer();
              isPlayingRef.current = false;
              setStatus('error');
              setNotice('Audio paused. Check your internet and try again.');
            },
          });
        } catch {
          clearProgressTimer();
          isPlayingRef.current = false;
          setStatus('error');
          setNotice('Reading audio is temporarily unavailable on this device.');
        }
      }
    },
    [chunks, chunkOffsets, totalChars, speechLang, startSmoothChunkTimer, clearProgressTimer]
  );

  const togglePlay = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (status === 'playing') {
      stopEngine();
      setStatus('paused');
      return;
    }

    setStatus('loading');
    setNotice('');
    const onlineNow = isOnline ? await checkConnection() : false;
    if (!onlineNow) {
      setStatus('error');
      setNotice('Reconnect to the internet to listen.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    if (status === 'idle') {
      chunkIndexRef.current = 0;
      spokenCharsRef.current = 0;
      setProgressPct(0);
    }

    isPlayingRef.current = true;
    setStatus('playing');
    speakChunk(chunkIndexRef.current);
  }, [status, stopEngine, isOnline, checkConnection, speakChunk]);

  const stop = useCallback(() => {
    Haptics.selectionAsync();
    stopEngine();
    chunkIndexRef.current = 0;
    spokenCharsRef.current = 0;
    setProgressPct(0);
    setNotice('');
    setStatus('idle');
  }, [stopEngine]);

  const cycleSpeed = useCallback(() => {
    Haptics.selectionAsync();
    const nextIdx = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(nextIdx);
    speedRef.current = SPEEDS[nextIdx];
    if (status === 'playing') {
      stopEngine();
      isPlayingRef.current = true;
      speakChunk(chunkIndexRef.current);
    }
  }, [speedIndex, status, stopEngine, speakChunk]);

  return {
    status,
    speed: SPEEDS[speedIndex],
    progressPct,
    notice,
    togglePlay,
    stop,
    cycleSpeed,
  };
}
