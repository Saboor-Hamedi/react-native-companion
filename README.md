# Companion

A mobile language learning app built with React Native and Expo. Companion combines structured lessons, AI-powered conversational practice, community posts, and a study planner to create a comprehensive learning experience.

## Features

- **Community Posts** -- Browse, create, and interact with community posts. Supports categories, search, likes, and purchases for premium content.
- **Structured Lessons** -- Multi-step lessons with quizzes, code examples, and progress tracking across categories like Vocabulary, Grammar, and Pronunciation.
- **AI Chat Tutor** -- Conversational AI for language practice. Supports both text and voice interactions for immersive learning.
- **Study Calendar** -- Plan and track study sessions, set reminders, and manage your learning schedule with event categories.
- **User Profiles** -- Authentication with login/register, profile customization, avatar upload, and progress tracking.
- **Weekly Goals** -- Track your learning streaks, set weekly targets, and monitor your consistency.

## Tech Stack

- **Framework:** React Native 0.81 with Expo SDK 54
- **Routing:** Expo Router v6 (file-based routing with API routes)
- **Database:** Neon (serverless PostgreSQL) accessed via @neondatabase/serverless
- **Authentication:** Custom JWT-based auth with bcrypt password hashing
- **Styling:** Custom theme system with dark mode support
- **Notifications:** Expo Notifications for study reminders
- **Icons:** Lucide React Native via @expo/vector-icons

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- Expo Go (for physical device testing) or Android Studio / Xcode (for emulators)
- A Neon database (or other PostgreSQL instance)

### Installation

```bash
git clone <repo-url>
cd companion
npm install
```

### Configuration

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host/database?sslmode=require
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:8081
```

Set `YOUR_LOCAL_IP` to your machine's local network IP (e.g., `192.168.1.3`). This is needed for physical devices to reach the development server.

### Database Setup

The app uses Neon PostgreSQL. Run the SQL in `tables.sql` to create the required tables:

```bash
psql <connection-string> -f tables.sql
```

Key tables: `users`, `posts`, `likes`, `purchases`, `search_history`, `notifications`.

### Running the App

```bash
npx expo start
```

Scan the QR code with Expo Go (Android) or the Camera app (iOS). Press `a` for Android emulator or `i` for iOS simulator.

## Project Structure

```
companion/
  app/                    # Expo Router file-based routes
    (tabs)/               # Tab navigation screens
      posts.tsx           # Community posts feed
      lessons.tsx         # Structured lesson viewer
      chat.tsx            # AI tutor chat interface
      calendar.tsx        # Study planner calendar
      profile.tsx         # User profile and settings
    api/                  # API route handlers (server-side)
      auth/               # Login, register, profile endpoints
      posts+api.ts        # Posts CRUD endpoints
      post/[id]/          # Individual post operations
      search/             # Search history
    _layout.tsx           # Root layout with navigation
    index.tsx             # Landing page
    auth.tsx              # Login / register screen
  components/             # Reusable UI components
  constants/              # Theme, colors, typography
  features/               # Feature-specific logic
    posts/                # Community post management
    education/            # Lessons, weekly goals
    calendar/             # Memory manager for events
  services/               # Auth context, notifications
  utils/                  # API base URL helper
  db.ts                   # Database connection (Neon)
  tables.sql              # Database schema
```

## API Routes

Server-side API routes are defined in `app/api/` using Expo Router's `+api` convention. They handle:

- `GET /api/posts` -- Fetch community posts with optional filters (category, search, userId)
- `POST /api/posts` -- Create a new post
- `GET /api/post/:id` -- Get a single post
- `PUT /api/post/:id` -- Update a post
- `DELETE /api/post/:id` -- Delete a post
- `POST /api/post/:id/like` -- Toggle like on a post
- `POST /api/post/:id/purchase` -- Purchase premium content
- `POST /api/auth/login` -- User login
- `POST /api/auth/register` -- User registration
- `POST /api/auth/profile` -- Update user profile
- `GET /api/search/history` -- Get search history

## Development Notes

- API routes run server-side on the Expo dev server. They have access to all environment variables (not just `EXPO_PUBLIC_` prefixed ones).
- The app auto-detects the API base URL from the Expo Go connection. Override with `EXPO_PUBLIC_API_URL` in `.env` if needed.
- Database queries include retry logic for Neon cold starts and transient network issues.
- Posts support markdown rendering, cover images, category tags, and thumbnail color gradients.
