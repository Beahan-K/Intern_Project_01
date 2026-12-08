# ScholarHub — Full-Stack Student Management System

A full-stack Student Management System built with **React + TypeScript (Vite)**, **Node.js + Express**, and **MongoDB (Mongoose)**.

## Features

1. **Student Registration** — Register new student accounts with full name, email, password, department, academic year, phone, and optional Student ID code. Registration creates both authentication credentials and a linked student profile in MongoDB.
2. **Login & Authentication** — Password hashing with `bcryptjs`, stateless JWT authentication (`POST /api/auth/login`, `GET /api/auth/me`), protected routes, and accessible sign-in/sign-up forms with autofill metadata and show/hide password toggles.
3. **Add, Edit & Delete Students** — Full CRUD via native accessible `<dialog>` modals with client- and server-side validation, duplicate email/ID protection, and delete confirmation.
4. **Search & Filter Students** — Live debounced search across name, Student ID code, email, department, and phone, plus filters for department, status, academic year, column sorting, and pagination.
5. **Responsive Dashboard** — Real-time enrollment KPIs (total students, active count, average GPA, departments), department distribution breakdown, and a container-query responsive table that adapts into stacked cards on narrow screens.

## Project Structure

- `backend/` — Express API server, Mongoose models (`User`, `Student`), JWT auth middleware, routes, seed script, and Supertest/Vitest integration tests.
- `frontend/` — React + TypeScript + Vite SPA, AuthContext, API client, responsive dashboard, and Vitest + Testing Library unit tests.

## Getting Started

### 1. Backend

```bash
cd backend
cp .env.example .env
npm install
```

Run with an external MongoDB instance (`MONGODB_URI` in `.env`):

```bash
npm run seed   # Optional: seed 8 sample students + demo registrar user
npm run dev
```

Or run immediately with an in-memory MongoDB server (auto-seeded):

```bash
npm run dev:memory
```

Demo Registrar credentials (when seeded): `demo.student@university.edu` / `Student@123`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api/*` requests to `http://localhost:5001`.

## Testing

```bash
# Backend integration tests (Express + Mongoose + mongodb-memory-server)
cd backend && npm test

# Frontend TypeScript build + Vitest component tests
cd frontend && npm run build && npm test
```
