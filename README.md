# शक्ति · Gym Session Player

> **Heavy Weights, Heavier Beats.** A high-performance, fullscreen workout music player driven by YouTube audio and layered with dynamic gym footage, glassmorphic UI elements, and a 360° turntable disc.

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

---

## ⚡ Features

- 🏋️‍♂️ **Fullscreen Ambient Gym Backdrop**: Hardware-accelerated 60 FPS video drift with dynamic ambient lighting that reacts in real-time to music playback.
- 🪩 **Full-Bleed 360° Vinyl Turntable Disc**: Audio disc plate with full-bleed album artwork, fine record grooves, and smooth 360° spin/pause rotation.
- 🧊 **100% Transparent Glassmorphism UI**: Ultra-clean, 100% transparent floating playbar dock and session queue overlays (`backdrop-blur-xl`, border accents, zero dark tint).
- ⚡ **0ms Optimistic UI Responses**: Instant play/pause, track skipping, and seek feedback without waiting for YouTube network latency.
- 🎵 **Real YouTube Audio Engine**: Powered by the official YouTube IFrame Player API — **no API key required**.
- ⌨️ **Keyboard Transport Controls**: Full hotkey support for seamless workout listening.
- 📱 **Mobile & Desktop Optimized**: Fully responsive, lightweight, and hardware-accelerated for mid-range mobile devices up to 4K displays.

---

## ⌨️ Keyboard Transport Hotkeys

| Key | Action |
| --- | --- |
| `Space` | Play / Pause playback |
| `Key N` | Next track in queue |
| `Key P` | Previous track |
| `Key M` | Toggle Mute / Unmute |
| `Arrow Up` | Volume Up (+5%) |
| `Arrow Down` | Volume Down (-5%) |
| `Arrow Right` | Seek Forward (+5 sec) |
| `Arrow Left` | Seek Backward (-5 sec) |

---

## 🚀 Quick Start

### 1. Clone the repository
```bash
git clone https://github.com/Vishalsharma752/shakti-gym-songs.git
cd shakti-gym-songs
```

### 2. Install dependencies
```bash
npm install
```

### 3. Start development server
```bash
npm run dev
```

### 4. Build for production
```bash
npm run build
```

---

## 🛠️ Technology Stack

- **Framework**: React 19 + TypeScript
- **Bundler**: Vite 7
- **Styling**: TailwindCSS v4 + Custom Glassmorphism System
- **Media Engine**: Official YouTube IFrame Player API
- **Deployment**: Configured for instant Vercel / Netlify hosting (`vercel.json` included)

---

## 🔑 Optional Configuration (YouTube Data API v3)

The player works 100% out of the box without any setup. If you want **instant metadata loading** (playlist title, song durations, channel names on initial boot), you can optionally add a YouTube Data API key:

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Set your API key in `.env.local`:
   ```env
   VITE_YT_API_KEY=your_youtube_api_key_here
   ```

---

## 🌐 Deploy to Vercel

This repository includes a pre-configured `vercel.json` for single-page app (SPA) routing:

```bash
npx vercel
```

Or connect the repository `https://github.com/Vishalsharma752/shakti-gym-songs` directly to your [Vercel Dashboard](https://vercel.com/dashboard).

---

## 📜 License

Distributed under the MIT License. Built for heavy lifts and heavier beats. 🏋️‍♂️🔥
