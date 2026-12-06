# Kindred Backend

Express 5 + MongoDB + Better Auth + Socket.IO API server for Kindred.

## Tech Stack
- **Express 5** (ES Modules)
- **MongoDB & Mongoose** (`Profile`, `Interaction`, `Match`, `Message`)
- **Better Auth** (`@better-auth/mongo-adapter`) for Google OAuth, Email + Password, and Email Verification
- **Nodemailer** for sending verification emails (falls back to console preview if SMTP is unconfigured)
- **Socket.IO** for authenticated real-time chat

## Setup

```bash
npm install
cp .env.example .env
```

Fill in `backend/.env` with your `MONGO_URI`, `BETTER_AUTH_SECRET`, and (optionally) Google OAuth, SMTP, and Cloudinary credentials.

## Scripts

```bash
npm run dev    # Start with nodemon for development
npm start      # Start with node for production
```

## Health Check

Once running, open `http://localhost:5000/api/health` — it should return:

```json
{ "status": "ok", "message": "Server is running" }
```
