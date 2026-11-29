# Personal Book Manager

A full-stack Personal Book Manager divided into a **Next.js** frontend (`frontend/`) and an **Express + MongoDB** backend (`backend/`).

## Project Structure

```text
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── index.js           # Express server & CORS setup
│       ├── db.js              # Mongoose connection
│       ├── middleware/
│       │   └── auth.js        # JWT sign/verify & requireAuth
│       ├── models/
│       │   ├── Book.js
│       │   └── User.js
│       └── routes/
│           ├── auth.js        # signup, login, logout, me
│           └── books.js       # list, create, update, delete
└── frontend/
    ├── .env.example
    ├── jsconfig.json
    ├── next.config.mjs        # proxies /api/* to backend
    ├── package.json
    └── src/
        ├── app/
        │   ├── layout.jsx
        │   └── page.jsx       # server-rendered entry
        ├── components/
        │   ├── AuthForm.jsx
        │   └── BookShelf.jsx
        └── styles/
            └── app.css        # separate CSS stylesheet
```

## Local Setup

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env
# Set MONGODB_URI and JWT_SECRET in .env
npm run dev
```

Runs on `http://localhost:5000`.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Runs on `http://localhost:3000`.
