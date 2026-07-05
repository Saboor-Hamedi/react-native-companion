# Contextual Notifications

**Status:** ❌ Not Started

## Goal
A notification pipeline that issues smart pop-ups and timely study reminders on the user's phone.

## Requirements
- Scheduled local notifications (birthday reminders, study prompts)
- Context-aware triggers (e.g., "Time for your daily language lesson!")
- Notification tap deep-links into the relevant app screen
- Configurable quiet hours
- Permission handling (request, denied, granted)

## Key Files
| File | Purpose |
| --- | --- |
| `services/notifications.ts` | Notification scheduling, permission, and handling logic |
| `app/(tabs)/index.tsx` | Deep-link target for notification taps |

## Acceptance Criteria
- Notification fires at the scheduled time
- Tapping a notification opens the correct screen
- Quiet hours suppress notifications
- Permission prompt shows on first launch
