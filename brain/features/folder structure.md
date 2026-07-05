```text
companion/
├── assets/                  # Splash screen and local images
├── app/                     # Expo Router (Navigation Screens)
│   ├── (tabs)/
│   │   ├── index.tsx        # Main Home Screen
│   │   ├── learning.tsx
│   │   └── calendar.tsx
│   └── _layout.tsx
├── components/              # Global Shared UI Components
│   └── ui/
│       ├── Header.tsx
│       ├── FeatureCard.tsx
│       └── ProgressBar.tsx
├── features/                # Feature-Specific isolated logic/components
│   ├── chat/
│   │   └── ChatPreview.tsx
│   ├── calendar/
│   │   └── CalendarPreview.tsx
│   ├── education/
│   │   └── LessonPreview.tsx
│   └── notifications/
│       └── NotificationManager.ts
├── services/                # Core system integration
│   ├── ai.ts
│   ├── storage.ts
│   └── notifications.ts
└── constants/
    └── Theme.ts             # Global colors and spacing rules
```
