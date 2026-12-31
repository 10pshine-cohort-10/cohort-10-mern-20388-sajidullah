# Notes Application (MERN + TypeScript)

Full-stack Notes application built for the 10Pearls SHINE Virtual Internship (Cohort 10) with JWT authentication, per-user record isolation, rich-text editing, and automated test coverage.

## Tech Stack

- **Backend:** Node.js, Express, TypeScript, Mongoose (MongoDB), Pino, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors`, `express-rate-limit`, `sanitize-html`
- **Frontend:** React, TypeScript, Vite, React Router, TipTap, DOMPurify
- **Testing & Quality:** Mocha, Chai, Supertest, Sinon, Jest, React Testing Library, SonarQube

## Features

- User signup, login, profile view, password update, and server-side token revocation on logout
- Strict per-user note ownership checks on all read, update, and delete endpoints
- Rich-text editing via TipTap with server-side (`sanitize-html`) and client-side (`dompurify`) HTML sanitization
- Title search (`GET /api/notes?search=...`), bounded pagination (`page`, `limit`), and empty-description save confirmation

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/        # DB connection and Pino logger
│   │   ├── controllers/   # Request/response handling
│   │   ├── middlewares/   # Auth, rate limiting, error handler
│   │   ├── models/        # Mongoose schemas
│   │   ├── routes/        # API route definitions
│   │   └── services/      # Business logic and isolation checks
│   └── test/              # Backend unit & integration tests
├── frontend/
│   └── src/
│       ├── __tests__/     # Jest + React Testing Library tests
│       ├── components/    # Reusable UI components and modals
│       ├── pages/         # Auth, dashboard, and profile pages
│       ├── services/      # Typed API clients
│       └── utils/         # Validation, storage, and helpers
└── sonar-project.properties
```

## Getting Started

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Update `backend/.env` with a MongoDB URI and a strong `JWT_SECRET` (minimum 32 characters). Make sure MongoDB is running, then start the server:

```bash
npm run dev
```

Verify the server at `http://localhost:5000/api/health`.

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app runs on `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## API Overview

- `GET /api/health` — Server health check
- `POST /api/auth/signup` — Register a new user
- `POST /api/auth/login` — Authenticate and receive a JWT
- `POST /api/auth/logout` — Revoke the active bearer token
- `GET /api/auth/me` — Fetch the authenticated user's profile
- `PUT /api/auth/password` — Update the authenticated user's password
- `GET /api/notes` — List paginated notes (`page`, `limit`, optional `search` by title)
- `POST /api/notes` — Create a sanitized note
- `GET /api/notes/:id` — Fetch a single owned note
- `PUT /api/notes/:id` — Update an owned note
- `DELETE /api/notes/:id` — Delete an owned note

## Testing & Coverage

Run backend tests and coverage:

```bash
cd backend
npm test
npm run test:coverage
```

Run frontend tests and coverage:

```bash
cd frontend
npm test
npm run test:coverage
```

## SonarQube Analysis

Generate coverage reports for both `backend/` and `frontend/` first (`npm run test:coverage` in each), then run the SonarQube scanner from the repository root:

```bash
sonar-scanner
```
