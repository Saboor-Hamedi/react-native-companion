import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Pressable, StatusBar, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme, borderRadius, shadows } from '@/constants/Theme';
import Feather from '@expo/vector-icons/Feather';
import { CATEGORIES, Lesson, LessonCategory, LessonStep } from '@/features/education/LessonData';
import { getLessonsByCategory, loadCompletedLessons, markLessonCompleted } from '@/features/education/LessonEngine';
import ProgressBar from '@/components/ui/ProgressBar';
import Header from '@/components/ui/Header';
import { useRouter } from 'expo-router';

export default function LessonsScreen() {
  const { colors, typography } = useTheme();
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState<LessonCategory>('all');
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isAnswerSubmitted, setIsAnswerSubmitted] = useState<boolean>(false);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);

  useEffect(() => {
    refreshCompleted();
  }, []);

  const refreshCompleted = async () => {
    const ids = await loadCompletedLessons();
    setCompletedIds(ids);
  };

  const lessons = getLessonsByCategory(selectedCategory);

  const handleStartLesson = (lesson: Lesson) => {
    setActiveLesson(lesson);
    setCurrentStepIndex(0);
    setSelectedOption(null);
    setIsAnswerSubmitted(false);
  };

  const handleNextStep = async () => {
    if (!activeLesson) return;
    if (currentStepIndex < activeLesson.steps.length - 1) {
      setCurrentStepIndex(currentStepIndex + 1);
      setSelectedOption(null);
      setIsAnswerSubmitted(false);
    } else {
      await markLessonCompleted(activeLesson.id);
      await refreshCompleted();
      setShowVictoryModal(true);
    }
  };

  const renderOption = (optionText: string, index: number, step: LessonStep) => {
    const isSelected = selectedOption === index;
    const isCorrect = step.correctOptionIndex === index;
    let borderColor = colors.border;
    let bgColor = '#FFFFFF';
    let iconName: React.ComponentProps<typeof Feather>['name'] = 'circle';
    let iconColor = '#94A3B8';

    if (isAnswerSubmitted) {
      if (isCorrect) {
        borderColor = '#10B981';
        bgColor = '#ECFDF5';
        iconName = 'check-circle';
        iconColor = '#10B981';
      } else if (isSelected && !isCorrect) {
        borderColor = '#EF4444';
        bgColor = '#FEF2F2';
        iconName = 'x-circle';
        iconColor = '#EF4444';
      }
    } else if (isSelected) {
      borderColor = colors.primary;
      bgColor = '#EFF6FF';
      iconName = 'check-circle';
      iconColor = colors.primary;
    }

    return (
      <Pressable
        key={index}
        onPress={() => !isAnswerSubmitted && setSelectedOption(index)}
        style={[styles.optionCard, { borderColor, backgroundColor: bgColor }]}
      >
        <Feather name={iconName} size={20} color={iconColor} style={styles.optionIcon} />
        <Text style={[styles.optionText, { color: colors.text, fontSize: typography.sizes.md }]}>
          {optionText}
        </Text>
      </Pressable>
    );
  };

  if (activeLesson) {
    const step = activeLesson.steps[currentStepIndex];
    const progress = (currentStepIndex + 1) / activeLesson.steps.length;
    const isQuiz = step.type === 'quiz';
    const canProceed = !isQuiz || (isAnswerSubmitted && selectedOption === step.correctOptionIndex);

    return (
      <SafeAreaView style={[styles.container, { backgroundColor: '#F8F9FC' }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.tutoringHeader, { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
          <Pressable
            onPress={() => setActiveLesson(null)}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: '#FFFFFF', borderColor: colors.border, transform: [{ scale: pressed ? 0.97 : 1 }] },
            ]}
          >
            <View style={[styles.backIconCircle, { backgroundColor: activeLesson.color + '18' }]}>
              <Feather name="arrow-left" size={18} color={activeLesson.color} />
            </View>
            <Text style={[styles.backText, { color: colors.text, fontSize: 14, fontWeight: '700' }]}>
              Back to Lessons
            </Text>
          </Pressable>
          <Text style={[styles.stepIndicator, { color: colors.textSecondary, fontSize: typography.sizes.sm }]}>
            Step {currentStepIndex + 1} of {activeLesson.steps.length}
          </Text>
        </View>

        <View style={styles.progressContainer}>
          <ProgressBar progress={progress} fillColor={activeLesson.color} height={6} />
        </View>

        <ScrollView contentContainerStyle={styles.tutoringContent} showsVerticalScrollIndicator={false}>
          <View style={styles.lessonCleanContainer}>
            <View style={[styles.lessonBadge, { backgroundColor: activeLesson.color }]}>
              <Text style={styles.lessonBadgeText}>{activeLesson.category.toUpperCase()}</Text>
            </View>
            <Text style={[styles.stepTitle, { color: colors.text, fontSize: typography.sizes.xl, fontWeight: typography.weights.bold }]}>
              {step.title}
            </Text>
            <Text style={[styles.stepContent, { color: '#334155', fontSize: typography.sizes.md }]}>
              {step.content}
            </Text>

            {isQuiz && step.question && (
              <View style={styles.quizSection}>
                <Text style={[styles.questionText, { color: colors.text, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
                  {step.question}
                </Text>
                <View style={styles.optionsList}>
                  {step.options?.map((opt, idx) => renderOption(opt, idx, step))}
                </View>

                {!isAnswerSubmitted ? (
                  <Pressable
                    disabled={selectedOption === null}
                    onPress={() => setIsAnswerSubmitted(true)}
                    style={[
                      styles.actionButton,
                      { backgroundColor: selectedOption !== null ? activeLesson.color : '#CBD5E1' }
                    ]}
                  >
                    <Text style={styles.actionButtonText}>Check Answer</Text>
                  </Pressable>
                ) : (
                  <View style={styles.feedbackContainer}>
                    {selectedOption === step.correctOptionIndex ? (
                      <View style={[styles.feedbackBox, { backgroundColor: '#ECFDF5', borderColor: '#10B981' }]}>
                        <Text style={[styles.feedbackTitle, { color: '#065F46' }]}>🎉 Excellent!</Text>
                        <Text style={[styles.feedbackText, { color: '#065F46' }]}>{step.explanation}</Text>
                      </View>
                    ) : (
                      <View style={[styles.feedbackBox, { backgroundColor: '#FEF2F2', borderColor: '#EF4444' }]}>
                        <Text style={[styles.feedbackTitle, { color: '#991B1B' }]}>Not quite! Give it another try.</Text>
                        <Pressable onPress={() => setIsAnswerSubmitted(false)} style={[styles.retryButton, { borderColor: '#EF4444' }]}>
                          <Text style={{ color: '#EF4444', fontWeight: 'bold' }}>Try Again</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <Pressable
            disabled={!canProceed}
            onPress={handleNextStep}
            style={[
              styles.nextButton,
              { backgroundColor: canProceed ? activeLesson.color : '#CBD5E1' }
            ]}
          >
            <Text style={styles.nextButtonText}>
              {currentStepIndex === activeLesson.steps.length - 1 ? 'Complete 🎉' : 'Next →'}
            </Text>
          </Pressable>
        </View>

        <Modal visible={showVictoryModal} transparent animationType="fade">
          <View style={styles.modalOverlay}>
            <View style={[styles.victoryCard, shadows.lg]}>
              <View style={styles.trophyIcon}>
                <Feather name="award" size={48} color="#D97706" />
              </View>
              <Text style={[styles.victoryTitle, { color: colors.text }]}>Lesson Completed!</Text>
              <Text style={[styles.victorySub, { color: colors.textSecondary }]}>
                You have successfully mastered "{activeLesson.title}". Great consistency!
              </Text>
              <Pressable
                style={[styles.victoryButton, { backgroundColor: activeLesson.color }]}
                onPress={() => {
                  setShowVictoryModal(false);
                  setActiveLesson(null);
                }}
              >
                <Text style={styles.victoryButtonText}>Back to Curriculum</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <Header title="Interactive Curriculum" subtitle="Master Language, Technology & Science lessons." />

      <View style={styles.categoriesWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesScroll}>
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.categoryChip,
                  isSelected
                    ? { backgroundColor: colors.primary, borderColor: colors.primary }
                    : { backgroundColor: '#FFFFFF', borderColor: colors.border },
                ]}
              >
                <Feather
                  name={cat.iconName as any}
                  size={16}
                  color={isSelected ? '#FFFFFF' : '#64748B'}
                  style={styles.chipIcon}
                />
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? '#FFFFFF' : colors.text, fontWeight: isSelected ? typography.weights.bold : typography.weights.medium },
                  ]}
                >
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.lessonList} showsVerticalScrollIndicator={false}>
        {lessons.map((lesson) => {
          const isDone = completedIds.includes(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              onPress={() => handleStartLesson(lesson)}
              style={({ pressed }) => [
                styles.card,
                shadows.md,
                { borderColor: isDone ? '#10B981' : colors.border, transform: [{ scale: pressed ? 0.98 : 1 }] },
              ]}
            >
              <View style={styles.cardHeader}>
                <View style={[styles.iconCircle, { backgroundColor: `${lesson.color}15` }]}>
                  <Feather name={lesson.iconName as any} size={22} color={lesson.color} />
                </View>
                <View style={styles.headerTexts}>
                  <View style={styles.levelRow}>
                    <Text style={[styles.categoryTag, { color: lesson.color }]}>
                      {lesson.category.toUpperCase()}
                    </Text>
                    <Text style={styles.dot}>•</Text>
                    <Text style={[styles.levelText, { color: colors.textSecondary }]}>{lesson.level}</Text>
                  </View>
                  <Text style={[styles.lessonTitle, { color: colors.text, fontSize: typography.sizes.lg, fontWeight: typography.weights.bold }]}>
                    {lesson.title}
                  </Text>
                </View>
              </View>

              <Text style={[styles.lessonDesc, { color: colors.textSecondary }]}>
                {lesson.description}
              </Text>

              <View style={styles.cardFooter}>
                <View style={styles.durationRow}>
                  <Feather name="clock" size={14} color="#64748B" />
                  <Text style={styles.durationText}>{lesson.duration}</Text>
                </View>
                {isDone ? (
                  <View style={styles.doneBadge}>
                    <Feather name="check-circle" size={16} color="#10B981" />
                    <Text style={styles.doneText}>Completed</Text>
                  </View>
                ) : (
                  <View style={[styles.startBadge, { backgroundColor: lesson.color }]}>
                    <Text style={styles.startText}>Start Lesson →</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  categoriesWrapper: {
    marginVertical: 14,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 10,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipIcon: {
    marginRight: 6,
  },
  chipText: {
    fontSize: 14,
  },
  lessonList: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    gap: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: borderRadius.xl,
    padding: 18,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  headerTexts: {
    flex: 1,
  },
  levelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  categoryTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  dot: {
    marginHorizontal: 6,
    color: '#94A3B8',
  },
  levelText: {
    fontSize: 12,
    fontWeight: '500',
  },
  lessonTitle: {
    letterSpacing: -0.3,
  },
  lessonDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  startBadge: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  startText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  doneBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  doneText: {
    color: '#10B981',
    fontSize: 13,
    fontWeight: '700',
  },
  tutoringHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  backIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backText: {},
  stepIndicator: {
    fontWeight: '600',
  },
  progressContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  tutoringContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  lessonCleanContainer: {
    paddingVertical: 10,
  },
  lessonBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 14,
  },
  lessonBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  stepTitle: {
    marginBottom: 16,
    letterSpacing: -0.4,
  },
  stepContent: {
    lineHeight: 24,
    marginBottom: 24,
  },
  quizSection: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 20,
  },
  questionText: {
    marginBottom: 16,
    lineHeight: 24,
  },
  optionsList: {
    gap: 12,
    marginBottom: 20,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  optionIcon: {
    marginRight: 12,
  },
  optionText: {
    flex: 1,
    fontWeight: '500',
  },
  actionButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  feedbackContainer: {
    marginTop: 12,
  },
  feedbackBox: {
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  feedbackTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  feedbackText: {
    fontSize: 14,
    lineHeight: 20,
  },
  retryButton: {
    marginTop: 12,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  bottomBar: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  nextButton: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    flexDirection: 'row',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  victoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 360,
  },
  trophyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FEF3C7',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  victoryTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 8,
  },
  victorySub: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  victoryButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  victoryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
