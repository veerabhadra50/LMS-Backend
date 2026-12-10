# SM-LMS Backend

Node.js + Express + Supabase + AWS S3

---

## Quick Start

```powershell
# Install dependencies (first time only)
npm install

# Start development server with auto-restart
npm run dev

# Start production server
npm start
```

---

## Project Structure

```
src/
├── server.js                   Entry point — port 5000
├── config/
│   ├── supabase.js             Supabase service-role client
│   ├── s3.js                   AWS S3 client
│   └── logger.js               Winston logger
├── middleware/
│   ├── auth.js                 JWT + session validation
│   ├── validate.js             Joi request validation
│   ├── upload.js               Multer file upload handler
│   └── errorHandler.js         Global error handler
├── routes/
│   ├── auth.routes.js
│   ├── user.routes.js
│   ├── course.routes.js
│   ├── topic.routes.js         Topics and module items
│   ├── batch.routes.js         Batches and enrollments
│   ├── enrollment.routes.js
│   └── analytics.routes.js
├── controllers/                Request handlers (one per route file)
├── services/                   Business logic (one per domain)
└── utils/
    ├── s3Helper.js             Pre-signed URL + server-side upload
    └── response.js             Uniform API response helpers

database/
└── schema.sql                  Full Supabase schema with RLS policies

scripts/
├── setup-database.js           Create all tables + first admin user
├── seed-two-courses.js         Seed 2 courses with all topics and items
├── fix-rls.sql                 Fix RLS infinite recursion bug
├── fix-sessions-rls.sql        Fix session INSERT policy
├── restructure-schema.sql      Add topics / batches / module_items tables
├── apply-s3-cors.js            Apply S3 CORS config via SDK
├── s3-cors.json                S3 CORS rules (local + production)
└── iam-policy.json             AWS IAM policy for S3 bucket
```

---

## Environment Variables

Create `D:\LMS\.env` from `.env.example`:

```env
# Server
PORT=5000
NODE_ENV=development

# Supabase — get from supabase.com → Project Settings → API
SUPABASE_URL=https://xnqezvuqbrzonybxcugq.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
SUPABASE_ANON_KEY=eyJ...

# JWT — generate with:
# node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
JWT_SECRET=your-32-char-secret-here
JWT_EXPIRES_IN=8h

# AWS S3 — get from AWS Console → IAM → Users → Security Credentials
AWS_REGION=ap-south-2
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=sm-lms-files

# Pre-signed URL expiry in seconds
S3_PRESIGN_EXPIRY_VIEW=900
S3_PRESIGN_EXPIRY_UPLOAD=3600

# CORS — comma-separated list of allowed frontend origins
ALLOWED_ORIGINS=http://localhost:3000,https://sm-lms.vercel.app
```

---

## Database Setup

Run these in order in [Supabase SQL Editor](https://supabase.com/dashboard/project/xnqezvuqbrzonybxcugq/sql/new):

| Step | File | What it does |
|---|---|---|
| 1 | `database/schema.sql` | Creates all base tables and RLS |
| 2 | `scripts/fix-rls.sql` | Fixes infinite recursion in RLS policies |
| 3 | `scripts/fix-sessions-rls.sql` | Allows session INSERT |
| 4 | `scripts/restructure-schema.sql` | Adds topics, batches, module_items |

Then run these scripts:

```powershell
# Creates admin user + verifies all tables
node scripts/setup-database.js

# Seeds 2 courses with all topics and 264 module items
node scripts/seed-two-courses.js
```

---

## AWS S3 Setup

```powershell
# Apply CORS config for both local and production
node scripts/apply-s3-cors.js
```

Manual steps:
1. Create private bucket `sm-lms-files` in region `ap-south-2`
2. Block all public access
3. Create IAM user `sm-lms`
4. Attach policy from `scripts/iam-policy.json`
5. Create Access Key — paste in `.env`

---

## API Endpoints

### Auth
| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Authenticated |
| GET | `/api/auth/me` | Authenticated |

### Users (Admin only)
| Method | Endpoint |
|---|---|
| GET | `/api/users` |
| POST | `/api/users` |
| PATCH | `/api/users/:id` |
| DELETE | `/api/users/:id` |
| POST | `/api/users/:id/force-logout` |

### Courses
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/courses` | Admin |
| POST | `/api/courses` | Admin |
| GET | `/api/courses/my` | Learner |

### Topics and Module Items
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/topics?course_id=` | Authenticated |
| POST | `/api/topics` | Admin |
| GET | `/api/topics/:id/items` | Authenticated |
| POST | `/api/topics/:id/items` | Admin |
| POST | `/api/topics/:id/upload` | Admin — server-side S3 upload |
| GET | `/api/topics/items/:id/view-url` | Authenticated |
| PATCH | `/api/topics/items/:id` | Admin |
| DELETE | `/api/topics/items/:id` | Admin |

### Batches
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/batches` | Admin |
| POST | `/api/batches` | Admin |
| POST | `/api/batches/:id/enroll` | Admin |
| POST | `/api/batches/:id/revoke` | Admin |
| GET | `/api/batches/my` | Learner |

### Analytics
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/analytics/dashboard` | Admin |

### Other
| Method | Endpoint | Access |
|---|---|---|
| GET | `/health` | Public |

---

## Default Login Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@scriptmitra.com | Admin@1234 |
| Learner | veerabhadra@scriptmitra.com | Script@123 |

---

## Deploy to Render

1. Push `D:\LMS` to GitHub as `sm-lms-backend`
2. Go to [render.com](https://render.com) → New Web Service
3. Connect GitHub repo
4. Settings:
   - Build command: `npm install`
   - Start command: `node src/server.js`
   - Plan: Free
5. Add all env vars from `.env`
6. Deploy → get URL like `https://sm-lms-backend.onrender.com`
7. Update `ALLOWED_ORIGINS` with your Vercel frontend URL
