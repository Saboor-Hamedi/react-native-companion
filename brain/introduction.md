Here is the foundational **Introduction and Table of Contents** document for your project. You can save this file as `README.md` or `ARCHITECTURE.md` inside your main documentation or your `features` folder to give your AI agent absolute context before it writes a single line of code.

---

# Companion: System Architecture & Blueprint

## Introduction

**Companion** has evolved into a stunning, AI-powered **Knowledge Publishing & Catalog Platform**. Designed with an elegant, editorial aesthetic, Companion allows users to generate, refine, and publish high-quality markdown study notes, articles, and personal reflections using advanced AI models like DeepSeek. 

The application blends the warmth of a classic reading catalog with cutting-edge LLM integration. It features a beautifully curated Home feed (the "Catalog") showcasing published writings with rich cover art, alongside integrated smart tools like calendar management, language tutoring, and contextual reminders.

To ensure the codebase scales seamlessly as features grow, the entire application strictly adheres to a modular, feature-first architecture. Every component is isolated, decoupled, heavily typed, and strictly follows **DRY** (Don't Repeat Yourself) design patterns, anchored by our elegant, editorial-style Global Theme.

---

## How to Use This Blueprint

**Stop. Read this first.**

Before writing any code, review the Table of Contents below, then open and read **every file** inside the `features/` folder in order. Each file contains specifications and requirements you must understand before proceeding.

---

## Table of Contents

| # | Topic | Status | Read This First |
| --- | --- | --- | --- |
| **Start Here** | Read all files in `features/` before anything else | ✅ Done | See **Feature Files** table below |
| 1 | Design Tokens & Global Theme | ✅ Completed | `constants/Theme.ts` |
| 2 | Global UI Framework | ✅ Completed | `components/ui/` |
| 3 | Feature Modules | 🟡 In Progress | See **Feature Files** table below |
| 4 | Component Registry | ❌ Not Started | `features/dashboard/` |
| 5 | Core System Integration | ❌ Not Started | `services/` |

---

## Feature Files

Read every file below in the order listed:

| File | What It Covers | Status |
| --- | --- | --- |
| `features/expo.md` | Expo setup, prerequisites, and how to run the project | ✅ Done |
| `features/folder structure.md` | Target directory layout for the entire codebase | ✅ Done |
| `features/ui.md` | Global UI framework specifications | ❌ Not Started |
| `features/ai-chat-language.md` | AI Chat & Language Teaching feature spec | ❌ Not Started |
| `features/memory-reminders.md` | Memory & Reminders feature spec | ❌ Not Started |
| `features/contextual-notifications.md` | Contextual Notifications feature spec | ❌ Not Started |
| `features/smart-calendar.md` | Smart Calendar Integration feature spec | ❌ Not Started |
| `features/age-based-lessons.md` | Age-Based Lesson Plans feature spec | ❌ Not Started |

---

## 📂 System Directory Structure

All modular specifications, component blueprints, and feature goals outlined in this documentation map directly onto this directory layout:

```text
features/
├── theme/                  # 1. Design Tokens & Global Theme
│   └── Theme.ts
├── ui/                     # 2. Global UI Framework
│   ├── FeatureCard.tsx
│   ├── Header.tsx
│   └── ProgressBar.tsx
├── chat/                   # 3a. AI Chat & Language Teaching
│   ├── ChatPreview.tsx
│   └── ChatEngine.ts
├── calendar/               # 3b. Smart Calendar + Memory & Reminders
│   ├── CalendarPreview.tsx
│   └── MemoryManager.ts
├── education/              # 3c. Age-Based Lesson Plans
│   ├── LessonPreview.tsx
│   └── LessonEngine.ts
└── notifications/          # 3d. Contextual Notifications
    └── NotificationManager.ts

services/
├── ai.ts                   # AI model integration
├── storage.ts              # Local persistence
└── notifications.ts        # Notification pipeline
```

---

We are ready to begin. State **"Step 1"** whenever you are ready, and we will generate the concrete technical specifications for **1. Design Tokens & Global Theme** for your AI agent to build.
