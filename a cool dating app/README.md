# Kindred Frontend

React 19 + Vite 8 + Tailwind CSS v4 frontend for Kindred, built directly around the editorial design system in [DESIGN.md](./DESIGN.md).

## Features
- **Auth:** One-click Google login and Email + Password sign-up/sign-in via `better-auth/react`
- **4-Step Onboarding Wizard:** Identity & browser GPS (`[longitude, latitude]`), vitals, 3 prompts from 30 curated options, and 3–6 direct Cloudinary photo uploads
- **Discover Feed:** Vertical scrolling Hinge-style profile cards with floating Heart buttons on every photo/prompt, a floating Pass (`X`) button, and free Undo (`RotateCcw`)
- **Free Filters & Dealbreakers Drawer:** Filter by gender(s), age, distance, height, intentions, children, drinking, smoking, education, ethnicity, religion, plus quick `New Here` and `Active Today` toggles
- **Unblurred "Likes You" Tab:** View incoming likes and comments without a paywall
- **Real-Time Chat:** Socket.IO chat threads pinned with the original liked photo/prompt and opening comment

## Setup

```bash
npm install
cp .env.example .env
```

Set `VITE_API_URL=http://localhost:5000` in `.env`, then run:

```bash
npm run dev
```

## Build & Lint

```bash
npm run lint
npm run build
```
