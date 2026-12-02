# cohort-10-mern-20388-sajidullah
Cohort 10 — MERN (NodeJS+ReactJS) Notes Application for Sajidullah Khan.

## Getting Started

### Backend Setup Instructions

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create your local environment file:
   ```bash
   cp .env.example .env
   ```

4. Ensure MongoDB is running at the configured URI (default: `mongodb://localhost:27017`):
   ```bash
   # Start your local MongoDB service or container
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

6. Health Check:
   Verify server status by opening `http://localhost:5000/api/health`.

## Notes API

Creating notes is limited to 100 notes per account. `GET /api/notes` returns
the first 20 notes by default and supports `page` and `limit` query parameters.
Both values must be positive integers, and `limit` cannot exceed 100. The
response includes pagination metadata (`page`, `limit`, `totalResults`, and
`totalPages`) alongside the notes. For example, use
`GET /api/notes?page=2&limit=10` to request the second page.

`POST /api/auth/logout` requires the current bearer token. It revokes that
token, which is rejected by subsequent authenticated requests until its expiry.
