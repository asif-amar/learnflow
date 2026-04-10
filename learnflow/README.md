# LearnFlow

> Make learning as addictive as social media.

LearnFlow is an educational mobile app built with a TikTok-style feed experience — short-form content designed for learning on the go. Built with Expo (React Native), it features a vertical snap-scroll feed, engagement tracking, and a dark, polished UI.

---

## Features

- **TikTok-style feed** — vertical snap-scroll powered by FlashList
- **Engagement tracking** — dwell time, completion rate, replays, swipe speed
- **Dark UI** — polished design with a deep purple accent palette
- **Onboarding flow** — smooth first-run experience
- **Deep linking** — direct navigation to any post via `post/[id]`
- **Saved posts** — bookmark content for later

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 54, React Native 0.81 |
| Language | TypeScript (strict) |
| Navigation | Expo Router v6 (file-based) |
| Styling | NativeWind v4 (Tailwind CSS for RN) |
| State | Zustand v5 |
| Feed | FlashList (high-performance list) |
| Monorepo | npm workspaces |

## Project Structure

```
learnflow/
├── apps/
│   └── mobile/          # Expo app (main)
│       ├── app/         # Expo Router screens
│       ├── components/  # UI components
│       └── lib/         # API, hooks, store
├── packages/
│   └── shared/          # Shared types, tokens, constants
└── backend/             # Node.js + Express + Prisma (in progress)
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm 9+
- Expo Go app (iOS/Android) or a simulator

### Install

```bash
git clone https://github.com/asifamar/learnflow.git
cd learnflow
npm install
```

### Run

```bash
cd apps/mobile
npx expo start
```

Scan the QR code with Expo Go or press `i` for iOS simulator / `a` for Android.

## Design

- Background: `#0A0A0A`
- Primary: `#6C5CE7` (deep purple)
- Accent: `#00D2D3` (cyan)

## Roadmap

- [x] Phase 1 — Foundation + Core Feed UI
- [ ] Phase 2 — Content types (quiz, debate posts)
- [ ] Phase 3 — AI-generated content pipeline
- [ ] Phase 4 — Backend (Node.js + Prisma + PostgreSQL)
- [ ] Phase 5 — Auth + personalization
- [ ] Phase 6 — Admin dashboard

---

Built by [Asif Amar](https://github.com/asifamar)
