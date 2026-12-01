# TaskFlow — Project & Task Management System

TaskFlow is a full-stack **100% strict TypeScript** MERN application for organizing projects, managing team members, tracking tasks and deadlines, collaborating through comments, and monitoring live workspace analytics.

---

## Features

- **Authentication & Profile**
  - User registration, login, logout, and profile updates powered by JWT (`HS256`) and `bcrypt` password hashing (12 salt rounds, password excluded by default).
  - Session persistence across page refreshes, protected frontend routes, and authenticated backend APIs with rate-limiting on login/register.
- **Dashboard (Backend-Aggregated Analytics)**
  - Real-time KPIs computed via MongoDB aggregation pipelines scoped strictly to projects the logged-in user owns or belongs to: total projects, total tasks, pending, in-progress, completed, and overdue tasks.
  - Tasks assigned to the logged-in user and a live recent activity feed.
- **Projects & Team Membership**
  - Create, list (paginated), search (escaped regex), filter by status, view details, edit, and delete projects (with cascade cleanup of child tasks/comments/activities).
  - Owner-managed team member invitations and removals (automatically unassigning removed members' tasks).
- **Tasks (Core Module)**
  - Create, edit, delete, assign strictly to project members, set priority (`low`, `medium`, `high`, `urgent`) and deadline, and update status (`pending`, `in_progress`, `completed`).
  - Filter by project, status, priority, search term, or **Assigned to me**, with pagination and a **List / Board** view toggle.
- **Comments & Status History**
  - Post and list paginated task comments showing the comment author and timestamps.
  - Automatic audit history tracking task creation, status transitions, and comments.
- **UI/UX & State Architecture**
  - Responsive Espresso / Tailwind CSS v4 design system with Light & Dark themes, form validation, confirmation dialogs before destructive actions, toast notifications, loading skeletons, error states with retry, and empty states.
  - Strict separation of concerns: **Redux Toolkit** stores only client UI/session state (`auth`, `ui`), while **TanStack Query** manages all server state with targeted cache invalidation.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`/client`)** | React 19, TypeScript (strict), Vite, Redux Toolkit, TanStack Query, Axios, Tailwind CSS v4, React Router v7, Lucide React, Sonner |
| **Backend (`/server`)** | Node.js, Express, TypeScript (strict), MongoDB, Mongoose, Zod, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, Helmet, CORS, `express-rate-limit` |

---

## Folder Structure

```text
TaskFlow/
├── client/                         # React + TypeScript Frontend SPA
│   ├── src/
│   │   ├── api/                    # Single Axios client, QueryClient, API functions
│   │   ├── components/
│   │   │   ├── common/             # Button, Input, Select, Card, Dialog, Table, Tabs, Skeleton, EmptyState, ErrorState, ErrorBoundary, Pagination, Toaster
│   │   │   ├── layout/             # AppLayout, Sidebar, Navbar
│   │   │   ├── projects/           # ProjectFormModal
│   │   │   └── tasks/              # TaskFormModal
│   │   ├── hooks/                  # Typed Redux hooks, TanStack Query hooks & query keys, useDebounce
│   │   ├── pages/                  # Login, Register, Dashboard, Projects, ProjectDetails, Tasks, TaskDetails, Profile, NotFound
│   │   ├── routes/                 # AppRouter, ProtectedRoute, PublicOnlyRoute
│   │   ├── store/                  # Redux store + client-only slices (authSlice, uiSlice)
│   │   ├── types/                  # API & domain TypeScript interfaces
│   │   └── utils/                  # cn, constants, date & badge formatting
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── vite.config.ts
├── server/                         # Node.js + Express + TypeScript REST API
│   ├── src/
│   │   ├── config/                 # Startup env validation, MongoDB connector, CORS whitelist
│   │   ├── controllers/            # Thin HTTP request/response handlers
│   │   ├── middleware/             # authenticate, validate (Zod), sanitize, rateLimiter, notFoundHandler, errorHandler
│   │   ├── models/                 # User, Project, Task, Comment, Activity Mongoose schemas & DTO mappers
│   │   ├── routes/                 # Express route modules mounted under /api
│   │   ├── services/               # Business logic, IDOR authorization checks, Mongoose queries & aggregations
│   │   ├── types/                  # Express Request augmentation & API response contracts
│   │   ├── utils/                  # AppError, asyncHandler, apiResponse, jwt, password, pagination, regex escaping
│   │   └── validators/             # Zod schemas for body, query, and params
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
├── .gitignore
└── README.md
```

---

## Prerequisites

- **Node.js** >= 20.x
- **npm** >= 10.x
- **MongoDB** >= 7.x (local instance or MongoDB Atlas connection string)

---

## Setup & Running Locally

### 1. Configure Environment Variables

Copy the example templates for both backend and frontend:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

The admin account is created on startup from `server/.env`. Sign in with:

| Field | Value |
| :--- | :--- |
| Username | `admin` |
| Password | `Admin@123` |
| Email | `admin@taskflow.local` |

### 2. Start the Backend (`/server`)

```bash
cd server
npm install
npm run dev
```

The API runs on `http://localhost:5000` by default.

### 3. Start the Frontend (`/client`)

```bash
cd client
npm install
npm run dev
```

The app runs on `http://localhost:5173`.

### Production Builds & Type Checks

```bash
# Server
cd server
npm run typecheck
npm run build
npm start

# Client
cd client
npm run typecheck
npm run build
npm run preview
```

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `PORT` | **Yes** | `5000` | HTTP port (`1`–`65535`) |
| `MONGODB_URI` | **Yes** | — | MongoDB connection string (`mongodb://` or `mongodb+srv://`) |
| `CLIENT_URL` | **Yes** | `http://localhost:5173` | Explicit CORS allowed origin(s), comma-separated (wildcard `*` rejected) |
| `JSON_BODY_LIMIT` | No | `10kb` | Maximum JSON/URL-encoded request payload size |
| `JWT_SECRET` | **Yes** | — | Signing secret for `HS256` JWTs (minimum 32 characters) |
| `JWT_EXPIRES_IN` | No | `1d` | JWT expiration window (e.g. `15m`, `1h`, `1d`) |
| `BCRYPT_SALT_ROUNDS` | No | `12` | `bcrypt` cost factor (`10`–`15`) |
| `AUTH_RATE_LIMIT_WINDOW_MS` | No | `900000` | Auth rate-limit window in milliseconds |
| `AUTH_RATE_LIMIT_MAX_REQUESTS` | No | `20` | Max login/register requests per window per IP |
| `ADMIN_NAME` | No | `Admin` | Display name of the seeded admin account |
| `ADMIN_USERNAME` | No | `admin` | Admin login username |
| `ADMIN_EMAIL` | No | `admin@taskflow.local` | Admin login email |
| `ADMIN_PASSWORD` | No | `Admin@123` | Admin login password (minimum 8 characters) |

### Client (`client/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_BASE_URL` | No | `http://localhost:5000/api` | Base URL for the Express REST API |
| `VITE_APP_NAME` | No | `TaskFlow` | Application display name |
| `VITE_REQUEST_TIMEOUT_MS` | No | `15000` | Axios HTTP timeout in milliseconds |

---

## API Endpoints

All responses use a standardized JSON envelope:
- Success: `{ "success": true, "message?": "...", "data": ..., "meta?": { "page", "limit", "total", "totalPages" } }`
- Error: `{ "success": false, "message": "...", "errors?": [{ "field", "message" }] }`

### Health
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server & database readiness check (`200` healthy / `503` degraded) |

### Authentication & Users
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/register` | Public (Rate-limited) | Register a new account and return JWT + user |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Authenticate credentials and return JWT + user |
| `POST` | `/api/auth/logout` | Bearer JWT | Acknowledge client logout |
| `GET` | `/api/auth/me` | Bearer JWT | Get current authenticated user profile |
| `PATCH` | `/api/auth/me` | Bearer JWT | Update current user's display name |
| `GET` | `/api/users` | Bearer JWT | Paginated user directory lookup (`?search=&page=&limit=`) |

### Dashboard
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/dashboard/summary` | Bearer JWT | Aggregated counts (projects, tasks by status, overdue), tasks assigned to user, and recent activities across accessible projects |

### Projects & Team Members
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/projects` | Bearer JWT | Paginated accessible projects (`?search=&status=&page=&limit=`) |
| `POST` | `/api/projects` | Bearer JWT | Create a new project (owner auto-added to members) |
| `GET` | `/api/projects/:id` | Bearer JWT (Member) | Get project details and member list |
| `PATCH` | `/api/projects/:id` | Bearer JWT (Owner) | Update project title, description, status, or due date |
| `DELETE` | `/api/projects/:id` | Bearer JWT (Owner) | Delete project and cascade-delete child tasks/comments/history |
| `POST` | `/api/projects/:id/members` | Bearer JWT (Owner) | Add a team member by `userId` or `email` |
| `DELETE` | `/api/projects/:id/members/:userId` | Bearer JWT (Owner) | Remove a non-owner member (unassigns their project tasks) |
| `GET` | `/api/projects/:projectId/tasks` | Bearer JWT (Member) | Paginated tasks scoped to a specific project |

### Tasks, Comments & History
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/tasks` | Bearer JWT | Paginated tasks across accessible projects (`?projectId=&status=&priority=&assignee=&assignedToMe=&overdue=&search=&page=&limit=`) |
| `POST` | `/api/tasks` | Bearer JWT (Member) | Create a task (assignee must be a project member) |
| `GET` | `/api/tasks/:id` | Bearer JWT (Member) | Get single task details |
| `PATCH` | `/api/tasks/:id` | Bearer JWT (Member) | Update task fields (logs status history if status changes) |
| `PATCH` | `/api/tasks/:id/status` | Bearer JWT (Member) | Quick-update task status and record history entry |
| `DELETE` | `/api/tasks/:id` | Bearer JWT (Member) | Delete task and associated comments/history |
| `GET` | `/api/tasks/:taskId/comments` | Bearer JWT (Member) | Paginated comments for a task with author info |
| `POST` | `/api/tasks/:taskId/comments` | Bearer JWT (Member) | Add a comment to a task |
| `GET` | `/api/tasks/:taskId/history` | Bearer JWT (Member) | Paginated task status change & activity log |
