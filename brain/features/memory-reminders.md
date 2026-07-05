# Memory & Reminders

**Status:** 🟡 In Progress (CalendarPreview created)

## Goal
An automated localized system that tracks important personal details like upcoming birthdays and special events.

## Requirements
- Local storage for personal data (birthdays, anniversaries, etc.)
- Ability to add, edit, and delete memory entries
- Automatic detection of upcoming dates (e.g., "Your mom's birthday is in 3 days")
- Dashboard preview showing the next upcoming event
- Data never leaves the device (privacy-first)

## Key Files
| File | Purpose |
| --- | --- |
| `features/calendar/CalendarPreview.tsx` | Memory preview shown on the dashboard |
| `features/calendar/MemoryManager.ts` | CRUD logic for memory entries |
| `services/storage.ts` | Local persistence layer |

## Acceptance Criteria
- User can add a birthday and see it in the dashboard preview
- Notification triggers N days before the event
- Entries persist across app restarts
- UI matches global theme tokens
