import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Share,
  ActivityIndicator,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { useTheme, borderRadius, typography } from '@/constants/Theme';
import MarkdownText from '@/components/ui/MarkdownText';
import { useAuth } from '@/services/AuthContext';
import { getApiBase } from '@/utils/apiBase';

type AIMode = 'ask' | 'summarize' | 'explain' | 'quiz';

interface AIEntry {
  id: string;
  mode: AIMode;
  question: string;
  answer: string;
  error?: string;
  followUps?: string[];
  time: string;
  loading?: boolean;
}

const MODES: {
  id: AIMode;
  label: string;
  icon: React.ComponentProps<typeof Feather>['name'];
  hint: string;
}[] = [
  { id: 'ask', label: 'Ask', icon: 'compass', hint: 'Ask a thoughtful question...' },
  { id: 'summarize', label: 'Summarize', icon: 'align-left', hint: 'Paste text or a topic to summarize...' },
  { id: 'explain', label: 'Explain', icon: 'book-open', hint: 'Enter a concept to understand deeply...' },
  { id: 'quiz', label: 'Quiz', icon: 'check-square', hint: 'Enter a topic to test your knowledge...' },
];

/** Lightweight animated wrapper for each conversation turn */
function AnimatedEntry({ children }: { children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 240, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 240, useNativeDriver: true }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>
  );
}

/** Lightweight 3-dot thinking indicator */
function ThinkingDots({ color }: { color: string }) {
  const d1 = useRef(new Animated.Value(0.3)).current;
  const d2 = useRef(new Animated.Value(0.3)).current;
  const d3 = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const pulse = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 360, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0.3, duration: 360, useNativeDriver: true }),
        ])
      );
    const a1 = pulse(d1, 0);
    const a2 = pulse(d2, 140);
    const a3 = pulse(d3, 280);
    a1.start();
    a2.start();
    a3.start();
    return () => {
      a1.stop();
      a2.stop();
      a3.stop();
    };
  }, [d1, d2, d3]);

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      {[d1, d2, d3].map((anim, i) => (
        <Animated.View
          key={i}
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: color,
            opacity: anim,
          }}
        />
      ))}
    </View>
  );
}

export default function AIChatView() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const { user } = useAuth();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const [mode, setMode] = useState<AIMode>('ask');
  const [entries, setEntries] = useState<AIEntry[]>([]);
  const [inputText, setInputText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isKeyboardVisible, setKeyboardVisible] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);

  const firstName = user?.fullName?.trim().split(' ')[0] || 'Reader';
  const currentModeObj = MODES.find((m) => m.id === mode) ?? MODES[0];

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      () => setKeyboardVisible(true)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardVisible(false)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (entries.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 90);
    }
  }, [entries]);

  const handleSubmit = async (overrideText?: string, overrideMode?: AIMode) => {
    const query = (overrideText ?? inputText).trim();
    const activeMode = overrideMode ?? mode;
    if (!query || isGenerating) return;

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (overrideMode) setMode(overrideMode);
    if (!overrideText) setInputText('');
    setIsGenerating(true);

    const entryId = `ai-${Date.now()}`;
    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    setEntries((prev) => [
      ...prev,
      { id: entryId, mode: activeMode, question: query, answer: '', time: timeStr, loading: true },
    ]);

    try {
      const recentMemory = entries
        .filter((e) => !e.loading && !e.error && e.answer)
        .slice(-4)
        .flatMap((e) => [
          { role: 'user' as const, content: e.question },
          { role: 'assistant' as const, content: e.answer },
        ]);

      const res = await fetch(`${getApiBase()}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          mode: activeMode,
          history: recentMemory,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.answer) {
        throw new Error('Companion could not reply right now. Please try again.');
      }

      const followUps =
        activeMode === 'quiz'
          ? ['Explain the answers', 'Give me a harder quiz']
          : ['Give a concrete example', 'Quiz me on this'];

      setEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? { ...e, answer: data.answer, followUps, loading: false }
            : e
        )
      );
    } catch {
      setEntries((prev) =>
        prev.map((e) =>
          e.id === entryId
            ? {
                ...e,
                error: 'Unable to reach Companion right now. Check your connection and try again.',
                loading: false,
              }
            : e
        )
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleShareAnswer = async (entry: AIEntry) => {
    Haptics.selectionAsync();
    try {
      await Share.share({
        message: `${entry.question}\n\n${entry.answer}\n\n— Companion AI`,
      });
    } catch {}
  };

  if (!user) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle={colors.statusBarStyle} />
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + 8,
              backgroundColor: colors.background,
              borderBottomColor: colors.border,
            },
          ]}
        >
          <View style={styles.headerInner}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.iconBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
            >
              <Feather name="arrow-left" size={18} color={colors.text} />
            </Pressable>
            <View style={styles.brandTitleWrap}>
              <Text style={[styles.brandTitle, { color: colors.text }]}>Companion</Text>
              <View style={[styles.aiTag, { backgroundColor: `${colors.accent}18` }]}>
                <Text style={[styles.aiTagText, { color: colors.accent }]}>AI</Text>
              </View>
            </View>
            <View style={{ width: 38 }} />
          </View>
        </View>

        <View style={styles.loggedOutGate}>
          <View style={[styles.gateCrest, { backgroundColor: `${colors.accent}15` }]}>
            <Feather name="lock" size={26} color={colors.accent} />
          </View>
          <Text style={[styles.gateTitle, { color: colors.text }]}>Sign In to Use Companion AI</Text>
          <Text style={[styles.gateSub, { color: colors.textSecondary }]}>
            Search posts, summarize ideas, and study smarter with your personal reading assistant.
          </Text>
          <Pressable
            onPress={() => router.push('/auth')}
            style={({ pressed }) => [
              styles.gateBtn,
              { backgroundColor: colors.accent },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Text style={styles.gateBtnText}>Sign In</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={colors.statusBarStyle} />

      {/* Minimalist Editorial Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.back();
            }}
            style={({ pressed }) => [
              styles.iconBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Feather name="arrow-left" size={18} color={colors.text} />
          </Pressable>

          <View style={styles.brandTitleWrap}>
            <Text style={[styles.brandTitle, { color: colors.text }]}>Companion</Text>
            <View style={[styles.aiTag, { backgroundColor: `${colors.accent}18` }]}>
              <Text style={[styles.aiTagText, { color: colors.accent }]}>AI</Text>
            </View>
          </View>

          {entries.length > 0 ? (
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setEntries([]);
              }}
              style={({ pressed }) => [
                styles.iconBtn,
                { backgroundColor: colors.surface, borderColor: colors.border },
                pressed && { opacity: 0.7 },
              ]}
            >
              <Feather name="rotate-ccw" size={16} color={colors.textSecondary} />
            </Pressable>
          ) : (
            <View style={{ width: 38 }} />
          )}
        </View>

        {/* Sleek Unified Segmented Mode Control */}
        <View style={styles.segmentOuter}>
          <View style={[styles.segmentTrack, { backgroundColor: colors.surfaceMuted }]}>
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setMode(m.id);
                  }}
                  style={[
                    styles.segmentItem,
                    active && [
                      styles.segmentItemActive,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ],
                  ]}
                >
                  <Feather
                    name={m.icon}
                    size={12}
                    color={active ? colors.accent : colors.textSecondary}
                  />
                  <Text
                    style={[
                      styles.segmentLabel,
                      { color: active ? colors.text : colors.textSecondary },
                      active && { fontWeight: '700' },
                    ]}
                    numberOfLines={1}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {entries.length === 0 ? (
            <AnimatedEntry>
              <View style={styles.welcomeWrap}>
                <View style={[styles.welcomeEmblem, { backgroundColor: `${colors.accent}16` }]}>
                  <Feather name="feather" size={24} color={colors.accent} />
                </View>

                <Text style={[styles.welcomeHeadline, { color: colors.text }]}>
                  Hello, {firstName}.
                </Text>
                <Text style={[styles.welcomeSub, { color: colors.textSecondary }]}>
                  A quiet space for real knowledge. Ask a question, unpack an idea, or test what you have learned.
                </Text>
              </View>
            </AnimatedEntry>
          ) : (
            entries.map((entry) => (
              <AnimatedEntry key={entry.id}>
                <View style={styles.threadBlock}>
                  {/* User Prompt Bubble */}
                  <View style={styles.userBubbleWrap}>
                    <View
                      style={[
                        styles.userBubble,
                        { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                      ]}
                    >
                      <Text style={[styles.userBubbleText, { color: colors.text }]}>
                        {entry.question}
                      </Text>
                    </View>
                  </View>

                  {/* Calm Editorial AI Response */}
                  <View
                    style={[
                      styles.responseCard,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                    ]}
                  >
                    <View style={styles.responseHeader}>
                      <View style={styles.responseBrand}>
                        <View style={[styles.brandDot, { backgroundColor: colors.accent }]} />
                        <Text style={[styles.responseBrandText, { color: colors.text }]}>
                          Companion
                        </Text>
                        <Text style={[styles.responseModeText, { color: colors.textSecondary }]}>
                          · {entry.mode}
                        </Text>
                      </View>

                      <View style={styles.responseMeta}>
                        <Text style={[styles.responseTime, { color: colors.textSecondary }]}>
                          {entry.time}
                        </Text>
                        {!entry.loading && (
                          <Pressable
                            onPress={() => handleShareAnswer(entry)}
                            hitSlop={10}
                            style={({ pressed }) => [pressed && { opacity: 0.6 }]}
                          >
                            <Feather name="share-2" size={14} color={colors.textSecondary} />
                          </Pressable>
                        )}
                      </View>
                    </View>

                    {entry.loading ? (
                      <View style={styles.thinkingRow}>
                        <ThinkingDots color={colors.accent} />
                        <Text style={[styles.thinkingText, { color: colors.textSecondary }]}>
                          Thinking...
                        </Text>
                      </View>
                    ) : entry.error ? (
                      <View style={styles.errorRow}>
                        <Feather name="alert-circle" size={16} color={colors.error} />
                        <Text style={[styles.errorMsg, { color: colors.error }]}>
                          {entry.error}
                        </Text>
                        <Pressable
                          onPress={() => handleSubmit(entry.question, entry.mode)}
                          style={[styles.retryPill, { borderColor: colors.border }]}
                        >
                          <Text style={[styles.retryPillText, { color: colors.text }]}>Retry</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <>
                        <MarkdownText text={entry.answer} />

                        {entry.followUps && entry.followUps.length > 0 ? (
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={styles.followUpsRow}
                          >
                            {entry.followUps.map((fu, idx) => (
                              <Pressable
                                key={idx}
                                onPress={() => handleSubmit(fu)}
                                style={({ pressed }) => [
                                  styles.followUpChip,
                                  {
                                    backgroundColor: colors.background,
                                    borderColor: colors.border,
                                  },
                                  pressed && { opacity: 0.7 },
                                ]}
                              >
                                <Text style={[styles.followUpText, { color: colors.text }]}>
                                  {fu}
                                </Text>
                                <Feather name="arrow-up-right" size={12} color={colors.accent} />
                              </Pressable>
                            ))}
                          </ScrollView>
                        ) : null}
                      </>
                    )}
                  </View>
                </View>
              </AnimatedEntry>
            ))
          )}
        </ScrollView>

        {/* Sleek Minimalist Composer */}
        <View
          style={[
            styles.composerOuter,
            {
              backgroundColor: colors.background,
              paddingBottom: isKeyboardVisible ? 10 : Math.max(insets.bottom + 14, 20),
            },
          ]}
        >
          <View
            style={[
              styles.composerCard,
              {
                backgroundColor: colors.surface,
                borderColor: isInputFocused ? colors.accent : colors.border,
              },
            ]}
          >
            <TextInput
              style={[styles.textInput, { color: colors.text }]}
              placeholder={currentModeObj.hint}
              placeholderTextColor={colors.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onFocus={() => setIsInputFocused(true)}
              onBlur={() => setIsInputFocused(false)}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.composerFooter}>
              <View style={[styles.quickActionPill, { backgroundColor: colors.surfaceMuted }]}>
                <Feather name={currentModeObj.icon} size={12} color={colors.accent} />
                <Text style={[styles.quickActionText, { color: colors.textSecondary }]}>
                  {currentModeObj.label} mode
                </Text>
              </View>

              <View style={styles.footerRight}>
                {inputText.length > 0 && !isGenerating && (
                  <Pressable
                    onPress={() => setInputText('')}
                    hitSlop={8}
                    style={styles.clearBtn}
                  >
                    <Feather name="x" size={15} color={colors.textSecondary} />
                  </Pressable>
                )}

                <Pressable
                  onPress={() => handleSubmit()}
                  disabled={!inputText.trim() || isGenerating}
                  style={({ pressed }) => [
                    styles.sendBtn,
                    {
                      backgroundColor:
                        inputText.trim() && !isGenerating ? colors.accent : colors.surfaceMuted,
                    },
                    pressed && { transform: [{ scale: 0.92 }] },
                  ]}
                >
                  {isGenerating ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Feather
                      name="arrow-up"
                      size={17}
                      color={inputText.trim() ? '#FFFFFF' : colors.textSecondary}
                    />
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    borderBottomWidth: 1,
    paddingBottom: 10,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: borderRadius.card,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandTitle: {
    fontFamily: typography.fonts.serif,
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  aiTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  aiTagText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  segmentOuter: {
    paddingHorizontal: 14,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  segmentTrack: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: borderRadius.card,
    gap: 3,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  segmentItemActive: {
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.06,
        shadowRadius: 3,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  segmentLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  loggedOutGate: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  gateCrest: {
    width: 60,
    height: 60,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 18,
  },
  gateTitle: {
    fontFamily: typography.fonts.serif,
    fontSize: 23,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  gateSub: {
    fontSize: 14.5,
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
    maxWidth: 320,
  },
  gateBtn: {
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: borderRadius.card,
  },
  gateBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 24,
    gap: 18,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  welcomeWrap: {
    paddingTop: 18,
  },
  welcomeEmblem: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  welcomeHeadline: {
    fontFamily: typography.fonts.serif,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.4,
    marginBottom: 6,
  },
  welcomeSub: {
    fontSize: 14.5,
    lineHeight: 21,
    marginBottom: 24,
  },
  promptListCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    overflow: 'hidden',
  },
  promptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  promptRowIcon: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promptRowTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  promptRowSub: {
    fontSize: 12,
    marginTop: 2,
  },
  threadBlock: {
    gap: 10,
  },
  userBubbleWrap: {
    alignItems: 'flex-end',
  },
  userBubble: {
    maxWidth: '86%',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  userBubbleText: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 21,
  },
  responseCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1,
    padding: 16,
  },
  responseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  responseBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  brandDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  responseBrandText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  responseModeText: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  responseMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  responseTime: {
    fontSize: 11.5,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
  },
  thinkingText: {
    fontSize: 13.5,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  errorMsg: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  retryPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  retryPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  relatedWrap: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  relatedHeading: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  relatedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  relatedThumb: {
    width: 42,
    height: 42,
    borderRadius: 4,
  },
  relatedTitle: {
    fontFamily: typography.fonts.serif,
    fontSize: 13.5,
    fontWeight: '700',
  },
  relatedMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  followUpsRow: {
    gap: 7,
    marginTop: 14,
  },
  followUpChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.card,
    borderWidth: 1,
  },
  followUpText: {
    fontSize: 12,
    fontWeight: '600',
  },
  composerOuter: {
    paddingHorizontal: 14,
    paddingTop: 8,
  },
  composerCard: {
    borderRadius: borderRadius.card,
    borderWidth: 1.5,
    overflow: 'hidden',
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  textInput: {
    width: '100%',
    fontSize: 15.5,
    minHeight: 72,
    maxHeight: 148,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 6,
    textAlignVertical: 'top',
  },
  composerFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingBottom: 10,
    paddingTop: 4,
  },
  quickActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: borderRadius.card,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearBtn: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: borderRadius.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
