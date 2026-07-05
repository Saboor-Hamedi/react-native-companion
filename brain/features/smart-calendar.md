# Smart Calendar Integration

**Status:** 🟡 In Progress (CalendarPreview created)

## Goal
A sleek layout displaying upcoming events alongside a miniature monthly overview grid.

## Requirements
- Monthly calendar grid with selectable days
- Events displayed on their respective dates
- Scrollable list of upcoming events below the grid
- Add/view events tied to memory entries
- Smooth animations for month transitions

## Key Files
| File | Purpose |
| --- | --- |
| `app/(tabs)/calendar.tsx` | Calendar tab screen |
| `features/calendar/CalendarPreview.tsx` | Mini calendar component used on the dashboard |
| `features/calendar/MemoryManager.ts` | Event data source |

## Acceptance Criteria
- Month grid renders correctly with proper day alignment
- Tapping a day shows events for that date
- Upcoming events list is sorted chronologically
- Calendar matches global theme tokens
