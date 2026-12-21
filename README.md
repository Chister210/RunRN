# 🌻 StudyDash — Philippine Literature Review Runner

**StudyDash** is a sunny-yellow, Subway Surfers–style 3D endless runner and interactive quiz drill game built for review centers, aspiring teachers (LET reviewees), and learners everywhere! Dash down the sunlit Library & Review Hall with **Choco** and **MikMik**, dodge library book carts, jump over book barriers, slide under hanging review banners, collect golden stars & Focus Shields, and sprint through the right **A / B / C Philippine Literature Answer Lane**!

## ✨ Features & Tech Stack
- **120 High-Yield LET-Aligned Questions:** Covering 8 Philippine Literature subtopics (*Pre-Colonial & Folk Lit*, *Spanish Era & Propaganda*, *American & Commonwealth*, *Japanese & Post-War Era*, *Contemporary & 21st Century*, *Pen Names & Firsts*, *National Artists & Works*, and *Literary Devices & Excerpts*) with rationales and mnemonics.
- **Two Study Modes:**
  - **Endless Runner:** 3D sunlit Library & Review Hall powered by Three.js + Phaser 3.
  - **Review Drill:** Focused flashcard & timed quiz mode with weakest-item targeting and instant rationale review.
- **Frontend UI:** React 19 + TypeScript + Vite
- **Mobile Packaging:** Capacitor (`capacitor.config.ts`)
- **Backend & Sync:** Optional Supabase cloud sync + Vercel Blob user directory

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser!

## 🎮 Controls
- **Desktop:** `Left`/`Right` or `A`/`D` (switch lanes), `Up`/`W`/`Space` (jump), `Down`/`S` (slide), `P`/`Esc` (pause)
- **Mobile:** Swipe left/right/up/down directly on the game canvas (or enable on-screen touch buttons in Settings)
