# Vox

Hear any word spoken in real YouTube videos — in context.

## Features
- **Streaming YouTube transcript search** — starts playing as soon as the first match arrives
- **Whole-word & exact-phrase matching** — avoids partial-word false positives
- **Live IPA & dictionary strip** — phonetic transcription and definition for English lookups
- **Clickable transcript words** — click any word in the sentence to inspect its definition or hear it in Vox
- **Shadowing & playback controls** — `-5s` rewind, `↺ Replay` (`S`), `Loop` (`L`), `Shadow` auto-pause, `0.5×–1.5×` speed (`1–5`), `Space` play/pause, `←/→` navigation
- **Day & Night mode** — warm dictionary-card theme with persistent toggle

## Tech Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- `yt-search` for video discovery
- `youtube-transcript` for timed captions
- YouTube IFrame Player API

## Getting Started
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).
