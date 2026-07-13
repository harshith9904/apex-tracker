# ApexTracker - Issue Tracking & Kanban Board App

This project consists of an Express backend API and a Next.js React frontend.

## Project Structure
- `backend/`: Node.js Express server using Prisma ORM and SQLite.
- `frontend/`: Next.js web application styled with Tailwind CSS.

---

## Getting Started

### 1. Start the Backend API
Open a new terminal window and run:
```bash
cd ~/apex-tracker/backend
npm run start
```
The backend API will start on **http://localhost:4000**.

### 2. Start the Frontend Web App
Open another terminal window and run:
```bash
cd ~/apex-tracker/frontend
npm run dev
```
The frontend will start on **http://localhost:3000** (or **http://localhost:3001** if port 3000 is occupied).

---

## Database Management
The database is built on SQLite (`backend/prisma/dev.db`).

- **To seed the database with mock tasks, users, and projects**:
  ```bash
  cd ~/apex-tracker/backend
  npm run db:seed
  ```
- **To view/explore the database interactively in a web UI**:
  ```bash
  cd ~/apex-tracker/backend
  npx prisma studio
  ```
