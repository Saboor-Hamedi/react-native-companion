# Companion: Current UI Component Status & Mapping

This document tracks the current implementation state of the primary UI components. Use this as the source of truth for structural modifications and feature attachments.

---

## 🟢 Implemented Components (Current State)

Your agent has successfully created the following base layout components:

### 1. Header Component
- **Location:** `components/ui/Header.tsx`
- **Design Pattern:** Clean, lightweight anchor.
- **Features:**
  - Includes the **App Title** ("Companion").
  - Includes a **User Profile Avatar**.
  - *Note:* This component intentionally does **not** contain a settings icon at this stage.

### 2. AI Chat Preview Card
- **Location:** `features/chat/ChatPreview.tsx`
- **Design Pattern:** Simple interactive container.
- **Features:** Provides the visual entry point for the AI interaction and language teaching modules.

### 3. Calendar & Memory Card
- **Location:** `features/calendar/CalendarPreview.tsx`
- **Design Pattern:** Content-focused container.
- **Features:** Visual placeholder meant to surface upcoming reminders, birthdays, and the schedule overview.

### 4. Lesson Plan Card
- **Location:** `features/education/LessonPreview.tsx`
- **Design Pattern:** Metric and action container.
- **Features:** Visual placeholder meant to track curriculum progress tailored to the user's age group.

---

## 🛠️ Next Implementation Phase: Robust Refinement (DRY & Robust)

To ensure these 3 cards and header remain scalable and robust, the agent must enforce the following rules in the next step:

1. **Extract the Wrapper (`FeatureCard.tsx`):** Ensure that the AI Card, Calendar Card, and Lesson Card all inherit their layout, padding, background colors, and border-radii from a single shared card primitive wrapper to keep code **DRY**.
2. **Define Theme Variables (`Theme.ts`):** Centralize all background and text colors used across these 4 existing modules into a single global configuration file.
