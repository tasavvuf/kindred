# Kindred — An Open-Source, Paywall-Free Dating App

Kindred is a calm, intentional, open-source dating app inspired by Hinge — built with **Node.js, Express, MongoDB, Socket.IO, Better Auth, React, and Tailwind CSS**.

Most modern dating apps lock basic human compatibility behind \$30–\$50/month subscriptions: hiding who already liked you behind a blur, charging extra to filter by height, education, or family plans, and penalizing you for wanting a free undo. Kindred keeps all of those core features **100% free and open source**.

---

## What Makes Kindred Different

- **Free Preferences & Dealbreakers:** Filter by age, distance, gender(s), height, dating intentions, children/family plans, drinking, smoking, education, ethnicity, and religion — and toggle any of them as a strict **Dealbreaker** without any paywall.
- **Unblurred "Likes You" Inbox:** See everyone who liked your profile immediately, along with the exact photo or prompt they liked and the comment they wrote.
- **Prompt & Photo-Level Likes:** Instead of mindless left/right card swiping, profiles scroll vertically and let you tap the heart on a specific photo or prompt with an opening note.
- **Editorial, Calm UI:** Warm off-white paper surfaces (`#F7F5F2`), `Newsreader` serif prompt answers, `Plus Jakarta Sans` UI copy, hairline borders, and zero gradients or slot-machine clutter.
- **Real-Time Chat with Context:** When two people match, Socket.IO opens a real-time chat thread pinned with the original liked photo/prompt and opening comment so conversations start naturally.

---

## Tech Stack

### Backend (`backend/`)
- **Runtime & Framework:** Node.js (ES Modules) + Express 5
- **Database:** MongoDB with Mongoose (`Profile`, `Interaction`, `Match`, `Message`) + native `mongodb` driver
- **Authentication:** [Better Auth](https://www.better-auth.com/) (`@better-auth/mongo-adapter`) with Google OAuth and Email + Password login (`requireEmailVerification: true`)
- **Email Delivery:** Nodemailer (works with Gmail App Passwords, Resend SMTP, Mailtrap, or logs verification links to the console in local dev)
- **Media Signing:** Server-side Cloudinary upload signatures (`SHA-1`) so images upload directly from the browser
- **Real-Time Messaging:** Socket.IO authenticated via Better Auth session cookies

### Frontend (`a cool dating app/`)
- **Framework:** React 19 + Vite 8
- **Styling:** Tailwind CSS v4
- **Auth Client:** `better-auth/react` (`createAuthClient`)
- **Real-Time Client:** `socket.io-client`
- **Icons & Fonts:** `lucide-react`, `Newsreader`, and `Plus Jakarta Sans`

---

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── auth.js          # Better Auth (MongoDB adapter, Google, email verification)
│   │   │   ├── db.js            # Mongoose + native MongoClient connection
│   │   │   ├── email.js         # Nodemailer helper (logs links in dev when SMTP is empty)
│   │   │   └── socket.js        # Authenticated Socket.IO rooms & real-time chat
│   │   ├── controllers/         # Feed, interactions, matches, profile, Cloudinary signature
│   │   ├── middlewares/         # Better Auth session guard (requireAuth)
│   │   ├── models/              # Profile, Interaction, Match, Message schemas
│   │   ├── routes/              # REST API routes under /api
│   │   ├── app.js               # Express app, CORS, Better Auth handler, error handling
│   │   └── server.js            # HTTP + Socket.IO server startup
│   ├── .env.example
│   └── package.json
│
├── a cool dating app/           # React + Vite frontend
│   ├── DESIGN.md                # Complete UI & design system specification
│   ├── src/
│   │   ├── components/          # Auth, 4-step Onboarding, Discover, Likes You, Chat, Drawer
│   │   ├── constants/           # Shared options & 30 conversation prompts
│   │   ├── lib/                 # Better Auth client, credentialed fetch, Socket.IO client
│   │   ├── utils/               # Age & vitals formatters
│   │   └── App.jsx              # Mobile-first shell, session gate, bottom navigation
│   ├── .env.example
│   └── package.json
│
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
└── LICENSE
```

---

## Getting Started Locally

### Prerequisites
- **Node.js 20+** (or **Bun**)
- **MongoDB** (local MongoDB or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)
- **Cloudinary** free account (for profile photo uploads)
- **Google Cloud Console** OAuth credentials (optional, for "Continue with Google")
- **SMTP credentials** (optional in dev — if omitted, verification links print right in your terminal!)

### 1. Clone the repository

```bash
git clone https://github.com/tasavvuf/kindred.git
cd kindred
```

### 2. Set up the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and fill in your values:

```env
PORT=5000
MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/dating_app
CLIENT_URL=http://localhost:5173

BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_SECRET=paste_a_long_random_64_char_secret_here

# Optional: Google OAuth (Callback URL: http://localhost:5000/api/auth/callback/google)
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=

# Optional in dev: leave empty to print email verification URLs in the console
SMTP_HOST=
SMTP_PORT=587
SMTP_USER=
SMTP_PASS=
EMAIL_FROM=

# Required for Step 4 photo uploads in onboarding
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Start the backend server:

```bash
npm run dev
```

You should see MongoDB connect and `Server running on http://localhost:5000`.

### 3. Set up the Frontend

Open a new terminal tab:

```bash
cd "a cool dating app"
npm install
cp .env.example .env
```

Check `a cool dating app/.env`:

```env
VITE_API_URL=http://localhost:5000
```

Start the frontend dev server:

```bash
npm run dev
```

Visit `http://localhost:5173` in your browser!

---

## Core API & Socket.IO Overview

| Method & Path | Purpose |
| :--- | :--- |
| `ALL /api/auth/*` | Better Auth endpoints (Google OAuth, email sign-up/sign-in, verification, session) |
| `GET /api/health` | Simple server health check |
| `GET /api/me` | Returns the logged-in Better Auth `user` and their `Profile` |
| `POST /api/profile/onboarding` | Completes the 4-step onboarding wizard and sets `onboardingComplete: true` |
| `PUT /api/profile/preferences` | Updates `preferences`, `dealbreakers`, and temporary `feedFilters` |
| `POST /api/upload/signature` | Generates a signed Cloudinary upload payload |
| `GET /api/feed/discover` | MongoDB `$geoNear` + dealbreaker filter + soft-preference ranking aggregation |
| `POST /api/interactions` | Sends `LIKE` (item-level + optional comment) or `PASS`; creates `Match` on mutual like |
| `DELETE /api/interactions/undo` | Undoes the most recent `PASS` |
| `GET /api/likes-you` | Returns all unblurred incoming `PENDING` likes |
| `GET /api/matches` | Lists matches with partner info, last message, and unread count |
| `GET /api/matches/:matchId/messages` | Fetches chat history and marks incoming messages read |

**Socket.IO Events:**
- Client → Server: `join_match` (`matchId`), `send_message` (`{ matchId, text }`)
- Server → Client: `new_message` (`message`), `match_activity` (`{ matchId, message }`)

---

## Contributing

Contributions, bug reports, and ideas are warmly welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) before opening a pull request.

## License

This project is open source under the [MIT License](./LICENSE).
