# Contributing to Kindred

Thank you for helping make Kindred better! Whether you're fixing a small typo, improving MongoDB aggregation performance, or refining the UI, every contribution matters.

## Before You Start

1. Read our [Code of Conduct](./CODE_OF_CONDUCT.md).
2. Read [a cool dating app/DESIGN.md](./a%20cool%20dating%20app/DESIGN.md) before changing any frontend UI — we keep the app calm, light-mode, editorial, and free of gradients or clutter.
3. Keep backend code clean, modular, and easy for beginners to follow (ES Modules, plain JavaScript, clear comments where helpful).

## Local Development Workflow

1. Fork this repository and clone your fork locally.
2. Create a new branch from `main` for your work:
   ```bash
   git checkout -b feat/your-feature-name
   ```
3. Set up both `backend/.env` and `a cool dating app/.env` from their `.env.example` files.
4. Make your changes in small, focused commits.
5. Verify before opening a pull request:
   - Backend syntax check:
     ```bash
     cd backend && node --check src/server.js
     ```
   - Frontend lint & production build:
     ```bash
     cd "a cool dating app" && npm run lint && npm run build
     ```
6. **Never commit `.env` files, API keys, or personal credentials.**

## Pull Request Guidelines

- Describe **what** changed and **why** in plain language.
- If your PR touches the UI, include a screenshot or brief walkthrough of the screen.
- Keep pull requests focused on one bug or feature at a time so they are easy to review.

## Reporting Issues

When reporting a bug, please include:
- What you expected to happen vs. what actually happened
- Steps to reproduce it
- Any relevant browser console or backend terminal logs (with secrets removed!)
