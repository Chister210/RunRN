# 🩺 RunRN — Cute NCLEX Nursing Study Runner

**RunRN** is a Subway Surfers–style 3D endless runner built for nursing students! Dash down the pastel pink & white Blush Wing, dodge med carts, jump over spill barriers, slide under hanging hospital banners, collect capsules & PPE shields, and sprint through the right **A / B / C NCLEX Answer Lane**!

## ✨ Tech Stack
- **Game Engine:** Phaser 3 (game loop, input, swipe gestures, 2D particle VFX, floating score popups) + Three.js (3D pastel hospital corridor, animated 3D nurse avatar, 3D obstacles, collectibles & glowing quiz gates)
- **Frontend UI:** React 19 + TypeScript (menus, NCLEX study dashboard, settings, pause modal, results & rationale review — kept cleanly in normal DOM UI)
- **Bundler:** Vite
- **Mobile Packaging:** Capacitor (`capacitor.config.ts`)
- **Backend:** Supabase (`@supabase/supabase-js` + `supabase/schema.sql`, with instant local-storage study mode fallback)

## 🚀 Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser!

## ☁️ Enabling Supabase Cloud Sync (Optional)
1. Copy `.env.example` to `.env` and add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Run the SQL in `supabase/schema.sql` inside your Supabase SQL Editor.
3. Open **Settings** inside RunRN to sign up or sign in and sync your shifts, XP, and question mastery.

## 📱 Building for Mobile with Capacitor

```bash
npm run build
npx cap add android   # or ios
npx cap sync
npx cap open android  # or ios
```

## 🎮 Controls
- **Desktop:** `Left`/`Right` or `A`/`D` (switch lanes), `Up`/`W`/`Space` (jump), `Down`/`S` (slide), `P`/`Esc` (pause)
- **Mobile:** Swipe left/right/up/down directly on the game canvas (or enable on-screen touch buttons in Settings)
