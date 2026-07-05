# Age-Based Lesson Plans

**Status:** 🟡 In Progress (LessonPreview created)

## Goal
AI-generated educational curriculum and tracking metrics mapped completely to the user's age group.

## Requirements
- User selects or inputs their age during onboarding
- AI generates lesson plans appropriate for that age group
- Subjects: math, reading, science, languages
- Progress tracking per subject (topics completed, scores)
- Weekly summary of achievements

## Key Files
| File | Purpose |
| --- | --- |
| `features/education/LessonPreview.tsx` | Lesson plan preview on the dashboard |
| `features/education/LessonEngine.ts` | Lesson generation and progress logic |
| `services/ai.ts` | AI model integration for curriculum generation |
| `services/storage.ts` | Progress persistence |

## Acceptance Criteria
- Lesson plan generates based on age input
- User can mark topics as complete
- Progress persists across app restarts
- Weekly summary shows completed topics and time spent
