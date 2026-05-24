# 🐰 Robbit Amaliyot Dasturi — Backend API

NestJS + Prisma + PostgreSQL backend for the Robbit internship platform.

---

## Tech Stack

| Tool | Version |
|------|---------|
| NestJS | ^10 |
| Prisma ORM | ^5 |
| PostgreSQL | 14+ |
| JWT (access + refresh) | argon2 hashing |
| Swagger | OpenAPI 3.0 |
| Helmet + Morgan | Security + logging |
| Throttler | Rate limiting |

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Then edit .env with your DB credentials and secrets
```

### 3. Run database migrations

```bash
npx prisma migrate dev --name init
npx prisma generate
```

### 4. Start the server

```bash
# Development (hot-reload)
npm run start:dev

# Production
npm run build && npm run start:prod
```

### 5. Open Swagger

```
http://localhost:3000/api/docs
```

---

## Environment Variables

```env
DATABASE_URL="postgresql://user:pass@localhost:5432/robbit_db"

JWT_ACCESS_SECRET="min-32-char-secret"
JWT_REFRESH_SECRET="different-min-32-char-secret"
JWT_ACCESS_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# Super admin auto-created on first startup
SUPER_ADMIN_USERNAME="superadmin"
SUPER_ADMIN_EMAIL="admin@robbit.uz"
SUPER_ADMIN_PASSWORD="Admin@1234!"

PORT=3000
NODE_ENV=development
```

---

## API Endpoints

### Auth — `/api/v1/auth`

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/register` | — | Register new student |
| POST | `/login` | — | Login (10 req/15min rate limit) |
| POST | `/refresh` | Refresh JWT | Get new access + refresh tokens |
| POST | `/logout` | Access JWT | Invalidate refresh token |
| GET | `/me` | Access JWT | Get own profile |

### Admin — `/api/v1/admin`

| Method | Path | Required Role | Description |
|--------|------|---------------|-------------|
| GET | `/users` | SUPER_ADMIN, MENTOR | List users (paginate, filter, search) |
| GET | `/users/:id` | SUPER_ADMIN, MENTOR | Get user by ID |
| PATCH | `/users/:id/toggle-active` | SUPER_ADMIN | Activate / deactivate user |
| PATCH | `/users/:id/reset-password` | SUPER_ADMIN | Reset user's password |
| PATCH | `/users/:id/role` | SUPER_ADMIN | Change user's role |
| GET | `/stats` | SUPER_ADMIN | Platform statistics |
| GET | `/branches` | SUPER_ADMIN, MENTOR | List all branches |
| GET | `/branches/:id` | SUPER_ADMIN, MENTOR | Get branch by ID |
| POST | `/branches` | SUPER_ADMIN | Create a branch |
| PATCH | `/branches/:id` | SUPER_ADMIN | Update a branch |
| DELETE | `/branches/:id` | SUPER_ADMIN | Delete branch (if no users) |

---

## Password Rules

- Minimum 8 characters
- At least **1 uppercase** letter
- At least **1 number**
- At least **1 special character** (`!@#$%^&*` etc.)

Username: letters, numbers, and underscores only — no spaces.

---

## Roles

| Role | Access |
|------|--------|
| `STUDENT` | Auth endpoints only (`/me`, `/logout`, `/refresh`) |
| `MENTOR` | + Read-only admin (`/users`, `/branches`, `/stats` N/A) |
| `SUPER_ADMIN` | Full admin access |

---

## Security

- **Helmet** — sets secure HTTP headers
- **Morgan** — request logging (`dev` in dev, `combined` in prod)
- **argon2** — password + refresh token hashing (memory-hard)
- **Rate limiting** — 60 req/min global; 10 req/15min on `/auth/login`
- **JWT rotation** — refresh token hashed in DB; replaced on each refresh

---

## Database Schema

```
User
  id, username (unique), email (unique),
  passwordHash, role (SUPER_ADMIN|MENTOR|STUDENT),
  isActive, refreshToken (hashed),
  branchId (FK → Branch), createdAt, updatedAt

Branch
  id, name (unique), address,
  createdAt, updatedAt
  → users: User[]
```

---

## Project Structure

```
src/
├── auth/
│   ├── decorators/       # @Roles(), @CurrentUser()
│   ├── dto/              # RegisterDto, LoginDto
│   ├── guards/           # JwtAccessGuard, JwtRefreshGuard, RolesGuard
│   ├── strategies/       # jwt-access.strategy, jwt-refresh.strategy
│   ├── auth.controller.ts
│   ├── auth.module.ts
│   └── auth.service.ts
├── admin/
│   ├── dto/              # admin.dto.ts
│   ├── admin.controller.ts
│   ├── admin.module.ts
│   └── admin.service.ts
├── common/
│   ├── filters/          # HttpExceptionFilter
│   └── seed-super-admin.ts
├── prisma/
│   ├── prisma.module.ts
│   └── prisma.service.ts
├── app.module.ts
└── main.ts
prisma/
└── schema.prisma
```
