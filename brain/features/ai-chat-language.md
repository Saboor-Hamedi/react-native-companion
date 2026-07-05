# AI Chat & Language Teaching

**Status:** 🟡 In Progress (ChatPreview created)

## Goal
A dynamic chat interface powered by an AI engine that acts as an empathetic, adaptive language tutor.

## Requirements
- Real-time chat UI with message bubbles (user + AI)
- AI engine capable of natural language tutoring in multiple languages
- Adaptive difficulty based on user's skill level and past mistakes
- Empathetic tone — the AI should encourage and correct gently
- Conversation history persisted locally

## Key Files
| File | Purpose |
| --- | --- |
| `features/chat/ChatPreview.tsx` | Chat UI component displayed in the dashboard |
| `features/chat/ChatEngine.ts` | AI engine logic, prompt construction, response parsing |
| `services/ai.ts` | AI model integration (API calls, streaming) |
| `services/storage.ts` | Conversation history persistence |

## Acceptance Criteria
- User can send a message and receive an AI reply
- AI adapts language difficulty based on user's age/level
- Chat history survives app restart
- Chat UI matches the global theme tokens
