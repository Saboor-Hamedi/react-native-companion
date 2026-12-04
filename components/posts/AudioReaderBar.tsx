import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ActivityIndicator } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius } from '@/constants/Theme';
import { useNetwork } from '@/services/NetworkContext';

interface AudioReaderBarProps {
  title: string;
  content: string;
}

const SPEEDS = [0.85, 1.0, 1.25, 1.5] as const;

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/^>\s*/gm, '')
    .replace(/^[-*•]\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/_{1,2}(.*?)_{1,2}/g, '$1')
    .replace(/\n{2,}/g, '. ')
    .replace(/\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function splitIntoChunks(text: string, maxLen = 220): string[] {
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

export default function AudioReaderBar({ title, content }: AudioReaderBarProps) {
  const { colors } = useTheme();
  const { isOnline, checkConnection } = useNetwork();

  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'paused' | 'error'>('idle');
  const [speedIndex, setSpeedIndex] = useState<number>(1); // 1.0x
  const [chunkIndex, setChunkIndex] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const isPlayingRef = useRef(false);
  const chunkIndexRef = useRef(0);
  const speedRef = useRef<number>(1.0);

  const fullText = useMemo(() => {
    const cleanBody = stripMarkdownForSpeech(content);
    return `${title.trim()}. ${cleanBody}`.trim();
  }, [title, content]);

  const chunks = useMemo(() => splitIntoChunks(fullText), [fullText]);
  const speechLang = useMemo(() => detectSpeechLang(fullText), [fullText]);
  const estimatedMinutes = useMemo(() => {
    const words = fullText.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / (165 * SPEEDS[speedIndex])));
  }, [fullText, speedIndex]);

  const stopAudioEngine = useCallback(() => {
    isPlayingRef.current = false;
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
    } else {
      try {
        // Optional native expo-speech if available in build
        const Speech = require('expo-speech');
        Speech?.stop?.();
      } catch {}
    }
  }, []);

  // Stop on unmount or when post changes
  useEffect(() => {
    return () => {
      stopAudioEngine();
    };
  }, [stopAudioEngine, title]);

  // Handle sudden internet loss while reading audio is active
  useEffect(() => {
    if (!isOnline && (status === 'playing' || status === 'loading')) {
      stopAudioEngine();
      setStatus('error');
      setErrorMsg('Connection lost — reading audio paused.');
    } else if (isOnline && status === 'error' && errorMsg.toLowerCase().includes('connection')) {
      setErrorMsg('');
      setStatus('paused');
    }
  }, [isOnline, status, errorMsg, stopAudioEngine]);

  const speakChunk = useCallback(
    (idx: number) => {
      if (!isPlayingRef.current) return;
      if (idx >= chunks.length) {
        isPlayingRef.current = false;
        chunkIndexRef.current = 0;
        setChunkIndex(0);
        setStatus('idle');
        return;
      }

      chunkIndexRef.current = idx;
      setChunkIndex(idx);

      if (Platform.OS === 'web') {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          isPlayingRef.current = false;
          setStatus('error');
          setErrorMsg('Audio reading is not supported in this browser.');
          return;
        }
        try {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(chunks[idx]);
          utterance.lang = speechLang;
          utterance.rate = speedRef.current;

          utterance.onend = () => {
            if (isPlayingRef.current) {
              speakChunk(idx + 1);
            }
          };
          utterance.onerror = (ev: any) => {
            if (ev?.error === 'interrupted' || ev?.error === 'canceled') return;
            isPlayingRef.current = false;
            setStatus('error');
            setErrorMsg('Audio interrupted. Check your connection and tap Retry.');
          };

          window.speechSynthesis.speak(utterance);
        } catch {
          isPlayingRef.current = false;
          setStatus('error');
          setErrorMsg('Unable to start reading audio right now.');
        }
      } else {
        try {
          const Speech = require('expo-speech');
          if (!Speech?.speak) {
            throw new Error('Speech engine unavailable');
          }
          Speech.speak(chunks[idx], {
            language: speechLang,
            rate: speedRef.current,
            onDone: () => {
              if (isPlayingRef.current) {
                speakChunk(idx + 1);
              }
            },
            onError: () => {
              isPlayingRef.current = false;
              setStatus('error');
              setErrorMsg('Audio interrupted. Check your internet and tap Retry.');
            },
          });
        } catch {
          isPlayingRef.current = false;
          setStatus('error');
          setErrorMsg('Reading audio is temporarily unavailable on this device.');
        }
      }
    },
    [chunks, speechLang]
  );

  const handlePlayOrPause = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    if (status === 'playing') {
      stopAudioEngine();
      setStatus('paused');
      return;
    }

    // Verify online connection before starting online reading audio
    setStatus('loading');
    setErrorMsg('');
    const onlineNow = isOnline ? await checkConnection() : false;
    if (!onlineNow) {
      setStatus('error');
      setErrorMsg('No internet connection. Reconnect to listen to this post.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    isPlayingRef.current = true;
    setStatus('playing');
    speakChunk(chunkIndexRef.current);
  };

  const handleStop = () => {
    Haptics.selectionAsync();
    stopAudioEngine();
    chunkIndexRef.current = 0;
    setChunkIndex(0);
    setErrorMsg('');
    setStatus('idle');
  };

  const handleCycleSpeed = () => {
    Haptics.selectionAsync();
    const nextIdx = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(nextIdx);
    speedRef.current = SPEEDS[nextIdx];
    if (status === 'playing') {
      stopAudioEngine();
      isPlayingRef.current = true;
      speakChunk(chunkIndexRef.current);
    }
  };

  const progressPct =
    chunks.length > 0 && (status === 'playing' || status === 'paused')
      ? Math.min(100, Math.round(((chunkIndex + 1) / chunks.length) * 100))
      : 0;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          onPress={handlePlayOrPause}
          disabled={status === 'loading'}
          style={({ pressed }) => [
            styles.playBtn,
            { backgroundColor: colors.accent },
            pressed && { opacity: 0.85, transform: [{ scale: 0.95 }] },
          ]}
        >
          {status === 'loading' ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Feather
              name={status === 'playing' ? 'pause' : 'volume-2'}
              size={16}
              color="#FFFFFF"
            />
          )}
        </Pressable>

        <View style={{ flex: 1 }}>
          <View style={styles.titleLine}>
            <Text style={[styles.label, { color: colors.text }]}>
              {status === 'playing'
                ? 'Listening'
                : status === 'paused'
                ? 'Paused'
                : status === 'loading'
                ? 'Connecting audio...'
                : 'Listen to Post'}
            </Text>
            <View style={[styles.onlinePill, { backgroundColor: isOnline ? 'rgba(5,150,105,0.12)' : 'rgba(220,38,38,0.12)' }]}>
              <View style={[styles.onlineDot, { backgroundColor: isOnline ? '#059669' : '#DC2626' }]} />
              <Text style={[styles.onlineText, { color: isOnline ? '#059669' : '#DC2626' }]}>
                {isOnline ? 'Online' : 'Offline'}
              </Text>
            </View>
          </View>

          <Text style={[styles.subText, { color: colors.textSecondary }]} numberOfLines={1}>
            {status === 'playing' || status === 'paused'
              ? `${progressPct}% · ${SPEEDS[speedIndex]}× speed`
              : `~${estimatedMinutes} min audio · ${SPEEDS[speedIndex]}×`}
          </Text>
        </View>

        <Pressable
          onPress={handleCycleSpeed}
          hitSlop={6}
          style={[styles.speedBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[styles.speedText, { color: colors.text }]}>{SPEEDS[speedIndex]}×</Text>
        </Pressable>

        {(status === 'playing' || status === 'paused') && (
          <Pressable
            onPress={handleStop}
            hitSlop={6}
            style={[styles.stopBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Feather name="square" size={12} color={colors.textSecondary} />
          </Pressable>
        )}
      </View>

      {/* Progress Track */}
      {(status === 'playing' || status === 'paused') && (
        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressPct}%`, backgroundColor: colors.accent },
            ]}
          />
        </View>
      )}

      {/* Internet / Audio Error Handling */}
      {errorMsg ? (
        <View style={styles.errorRow}>
          <Feather name="wifi-off" size={13} color={colors.error} />
          <Text style={[styles.errorText, { color: colors.error }]}>{errorMsg}</Text>
          <Pressable
            onPress={handlePlayOrPause}
            style={[styles.retryBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
          >
            <Text style={[styles.retryText, { color: colors.text }]}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 11,
    marginBottom: 18,
    gap: 9,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  onlinePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  onlineText: {
    fontSize: 9.5,
    fontWeight: '700',
  },
  subText: {
    fontSize: 11.5,
    marginTop: 1,
  },
  speedBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  speedText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  stopBtn: {
    width: 30,
    height: 30,
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressTrack: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingTop: 2,
  },
  errorText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
  },
  retryBtn: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: borderRadius.card,
    borderWidth: StyleSheet.hairlineWidth,
  },
  retryText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
