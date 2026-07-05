import { HARDCODED_LESSONS, Lesson, LessonCategory } from './LessonData';
import { loadItem, saveItem, STORAGE_KEYS } from '@/services/storage';

export function getLessonsByCategory(category: LessonCategory = 'all'): Lesson[] {
  if (category === 'all') {
    return HARDCODED_LESSONS;
  }
  return HARDCODED_LESSONS.filter((item) => item.category === category);
}

export function getLessonById(id: string): Lesson | undefined {
  return HARDCODED_LESSONS.find((item) => item.id === id);
}

export async function loadCompletedLessons(): Promise<string[]> {
  return await loadItem<string[]>(STORAGE_KEYS.LESSON_PROGRESS, []);
}

export async function markLessonCompleted(lessonId: string): Promise<string[]> {
  const completed = await loadCompletedLessons();
  if (!completed.includes(lessonId)) {
    const updated = [...completed, lessonId];
    await saveItem(STORAGE_KEYS.LESSON_PROGRESS, updated);
    return updated;
  }
  return completed;
}
