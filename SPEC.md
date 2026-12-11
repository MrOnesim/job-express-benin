# Job Express Bénin - Technical Specification

## Overview

Job Express Bénin is a comprehensive job marketplace platform connecting job seekers with employers in Benin. The platform consists of three main applications:

1. **Web App** (`apps/web`) - Public-facing job board for candidates
2. **API** (`apps/api`) - NestJS backend serving all applications
3. **Admin Dashboard** (`apps/admin`) - Administrative interface for platform management

## Tech Stack

- **Monorepo**: Turborepo with npm workspaces
- **Frontend**: Next.js 14+ (App Router), React 18, TypeScript 5
- **Backend**: NestJS 10, TypeScript
- **Database**: PostgreSQL 15+ with PostGIS for geospatial queries
- **ORM**: Prisma 5
- **Authentication**: Better Auth (email/password, OAuth providers)
- **Real-time**: Socket.io for chat and notifications
- **Styling**: Tailwind CSS, shadcn/ui components
- **Validation**: Zod
- **Payments**: Flutterwave (primary), Stripe (secondary)
- **File Storage**: AWS S3 / Cloudflare R2
- **Email**: Resend / SendGrid
- **Maps**: Google Maps API / Mapbox
- **Deployment**: Docker, Docker Compose, Vercel (frontend), Railway/Render (backend)

## Project Structure

```
job-express-benin/
├── apps/
│   ├── web/          # Next.js 14+ App Router (frontend)
│   ├── api/          # NestJS (backend)
│   └── admin/        # Next.js admin dashboard
├── packages/
│   ├── shared/       # Shared types, utilities, constants
│   ├── ui/           # Shared React components (shadcn/ui based)
│   ├── config/       # Shared config (ESLint, TypeScript, Tailwind)
│   └── database/     # Prisma schema + migrations
├── docker/
│   ├── docker-compose.yml
│   ├── Dockerfile.api
│   ├── Dockerfile.web
│   └── Dockerfile.admin
├── .github/workflows/
├── SPEC.md
├── README.md
├── package.json (root with workspaces)
├── turbo.json (Turborepo config)
└── .env.example
```

## Core Domain Models

### User
- `id`: UUID (CUID)
- `email`: String (unique)
- `password`: String (hashed)
- `firstName`: String
- `lastName`: String
- `phone`: String? (Benin format: +229 XX XX XX XX)
- `avatar`: String? (URL)
- `role`: Enum (CANDIDATE, EMPLOYER, ADMIN, MODERATOR)
- `isVerified`: Boolean
- `isActive`: Boolean
- `lastLoginAt`: DateTime?
- `createdAt`: DateTime
- `updatedAt`: DateTime

### CandidateProfile (extends User)
- `userId`: UUID (One-to-One with User)
- `headline`: String?
- `bio`: String?
- `skills`: String[] (array of skill slugs)
- `experienceLevel`: Enum (ENTRY, JUNIOR, MID, SENIOR, LEAD, EXECUTIVE)
- `educationLevel`: Enum (NONE, HIGH_SCHOOL, BACHELOR, MASTER, PHD, OTHER)
- `preferredJobTypes`: JobType[]
- `preferredLocations`: String[] (cities in Benin)
- `salaryExpectationMin`: Int? (in CFA)
- `salaryExpectationMax`: Int? (in CFA)
- `availability`: Enum (IMMEDIATE, TWO_WEEKS, ONE_MONTH, NEGOTIABLE)
- `cvUrl`: String?
- `linkedinUrl`: String?
- `portfolioUrl`: String?
- `createdAt`: DateTime
- `updatedAt`: DateTime

### EmployerProfile (extends User)
- `userId`: UUID (One-to-One with User)
- `companyName`: String
- `companyDescription`: String?
- `companyWebsite`: String?
- `companyLogo`: String?
- `companySize`: Enum (STARTUP, SMALL, MEDIUM, LARGE, ENTERPRISE)
- `industry`: String
- `address`: String
- `city`: String
- `latitude`: Float? (PostGIS)
- `longitude`: Float? (PostGIS)
- `verifiedAt`: DateTime?
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Job
- `id`: UUID (CUID)
- `employerId`: UUID (FK to User)
- `title`: String
- `slug`: String (unique, SEO-friendly)
- `description`: String (rich text/markdown)
- `requirements`: String
- `responsibilities`: String?
- `jobType`: Enum (FULL_TIME, PART_TIME, CONTRACT, INTERNSHIP, FREELANCE, REMOTE)
- `experienceLevel`: Enum (ENTRY, JUNIOR, MID, SENIOR, LEAD, EXECUTIVE)
- `educationLevel`: Enum (NONE, HIGH_SCHOOL, BACHELOR, MASTER, PHD, OTHER)
- `category`: String (job category slug)
- `skills`: String[] (required skills)
- `salaryMin`: Int? (in CFA)
- `salaryMax`: Int? (in CFA)
- `salaryNegotiable`: Boolean
- `currency`: String (default: "XOF")
- `city`: String
- `latitude`: Float? (PostGIS)
- `longitude`: Float? (PostGIS)
- `remoteOption`: Enum (ON_SITE, HYBRID, REMOTE)
- `applicationDeadline`: DateTime?
- `startsAt`: DateTime?
- `status`: Enum (DRAFT, PUBLISHED, PAUSED, CLOSED, EXPIRED, ARCHIVED)
- `featured`: Boolean
- `viewsCount`: Int (default: 0)
- `applicationsCount`: Int (default: 0)
- `publishedAt`: DateTime?
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Application
- `id`: UUID (CUID)
- `jobId`: UUID (FK to Job)
- `candidateId`: UUID (FK to User)
- `coverLetter`: String?
- `cvUrl`: String?
- `status`: Enum (PENDING, REVIEWING, SHORTLISTED, INTERVIEW_SCHEDULED, INTERVIEWED, OFFERED, HIRED, REJECTED, WITHDRAWN)
- `appliedAt`: DateTime
- `reviewedAt`: DateTime?
- `interviewAt`: DateTime?
- `notes`: String? (employer notes)
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Message (Chat)
- `id`: UUID (CUID)
- `senderId`: UUID (FK to User)
- `receiverId`: UUID (FK to User)
- `jobId`: UUID? (FK to Job, optional)
- `applicationId`: UUID? (FK to Application, optional)
- `content`: String
- `type`: Enum (TEXT, FILE, IMAGE, SYSTEM)
- `fileUrl`: String?
- `fileName`: String?
- `fileSize`: Int?
- `readAt`: DateTime?
- `createdAt`: DateTime

### Conversation
- `id`: UUID (CUID)
- `participants`: UUID[] (array of user IDs, max 2 for direct messages)
- `jobId`: UUID? (FK to Job)
- `applicationId`: UUID? (FK to Application)
- `lastMessageAt`: DateTime
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Transaction
- `id`: UUID (CUID)
- `userId`: UUID (FK to User)
- `jobId`: UUID? (FK to Job)
- `applicationId`: UUID? (FK to Application)
- `type`: Enum (JOB_POSTING, FEATURED_JOB, CANDIDATE_BOOST, SUBSCRIPTION, COMMISSION)
- `amount`: Int (in CFA cents)
- `currency`: String (default: "XOF")
- `status`: Enum (PENDING, PROCESSING, COMPLETED, FAILED, REFUNDED, CANCELLED)
- `provider`: Enum (FLUTTERWAVE, STRIPE, MANUAL)
- `providerTransactionId`: String?
- `providerResponse`: Json?
- `metadata`: Json?
- `completedAt`: DateTime?
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Rating
- `id`: UUID (CUID)
- `fromUserId`: UUID (FK to User)
- `toUserId`: UUID (FK to User)
- `jobId`: UUID? (FK to Job)
- `applicationId`: UUID? (FK to Application)
- `score`: Int (1-5)
- `comment`: String?
- `type`: Enum (EMPLOYER_TO_CANDIDATE, CANDIDATE_TO_EMPLOYER)
- `isPublic`: Boolean
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Notification
- `id`: UUID (CUID)
- `userId`: UUID (FK to User)
- `type`: Enum (JOB_APPLICATION, APPLICATION_STATUS, NEW_MESSAGE, JOB_MATCH, PAYMENT, SYSTEM, REVIEW)
- `title`: String
- `message`: String
- `data`: Json?
- `readAt`: DateTime?
- `createdAt`: DateTime

### SavedJob
- `id`: UUID (CUID)
- `userId`: UUID (FK to User)
- `jobId`: UUID (FK to Job)
- `createdAt`: DateTime

### JobCategory
- `id`: UUID (CUID)
- `slug`: String (unique)
- `name`: String
- `description`: String?
- `icon`: String?
- `parentId`: UUID? (self-referencing for subcategories)
- `order`: Int
- `isActive`: Boolean
- `createdAt`: DateTime
- `updatedAt`: DateTime

### Skill
- `id`: UUID (CUID)
- `slug`: String (unique)
- `name`: String
- `category`: String?
- `isActive`: Boolean
- `createdAt`: DateTime

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-email` - Verify email
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/me` - Update current user

### Users
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user (admin)
- `DELETE /api/users/:id` - Delete user (admin)
- `GET /api/users` - List users (admin, paginated)

### Candidate Profiles
- `GET /api/candidates/profile` - Get own profile
- `PUT /api/candidates/profile` - Update own profile
- `POST /api/candidates/profile/avatar` - Upload avatar
- `GET /api/candidates/:id` - Get candidate profile (public)
- `GET /api/candidates` - Search candidates (employer/admin)

### Employer Profiles
- `GET /api/employers/profile` - Get own profile
- `PUT /api/employers/profile` - Update own profile
- `POST /api/employers/profile/logo` - Upload logo
- `GET /api/employers/:id` - Get employer profile (public)
- `GET /api/employers` - List employers

### Jobs
- `POST /api/jobs` - Create job (employer)
- `GET /api/jobs` - List jobs (with filters, pagination)
- `GET /api/jobs/:id` - Get job details
- `PUT /api/jobs/:id` - Update job (employer)
- `DELETE /api/jobs/:id` - Delete job (employer)
- `POST /api/jobs/:id/publish` - Publish job
- `POST /api/jobs/:id/pause` - Pause job
- `POST /api/jobs/:id/feature` - Feature job (payment required)
- `GET /api/jobs/:id/applications` - List applications (employer)
- `GET /api/jobs/search` - Advanced search
- `GET /api/jobs/recommended` - Recommended jobs for candidate

### Applications
- `POST /api/applications` - Apply to job (candidate)
- `GET /api/applications` - List own applications (candidate)
- `GET /api/applications/:id` - Get application details
- `PUT /api/applications/:id/status` - Update application status (employer)
- `POST /api/applications/:id/withdraw` - Withdraw application (candidate)
- `GET /api/applications/job/:jobId` - List applications for job (employer)

### Messages/Chat
- `GET /api/conversations` - List conversations
- `POST /api/conversations` - Create/start conversation
- `GET /api/conversations/:id` - Get conversation with messages
- `POST /api/conversations/:id/messages` - Send message
- `PUT /api/conversations/:id/read` - Mark as read
- `GET /api/conversations/:id/messages` - Get messages (paginated)

### Transactions/Payments
- `POST /api/transactions/job-posting` - Pay for job posting
- `POST /api/transactions/feature-job` - Pay for featured job
- `POST /api/transactions/candidate-boost` - Pay for candidate boost
- `GET /api/transactions` - List own transactions
- `GET /api/transactions/:id` - Get transaction details
- `POST /api/webhooks/flutterwave` - Flutterwave webhook
- `POST /api/webhooks/stripe` - Stripe webhook

### Ratings
- `POST /api/ratings` - Create rating
- `GET /api/ratings/user/:userId` - Get ratings for user
- `GET /api/ratings/job/:jobId` - Get ratings for job

### Notifications
- `GET /api/notifications` - List notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read
- `DELETE /api/notifications/:id` - Delete notification

### Categories & Skills
- `GET /api/categories` - List job categories
- `GET /api/categories/:id` - Get category
- `GET /api/skills` - List skills
- `GET /api/skills/search` - Search skills

### Admin
- `GET /api/admin/stats` - Platform statistics
- `GET /api/admin/users` - Manage users
- `GET /api/admin/jobs` - Manage jobs
- `GET /api/admin/transactions` - Manage transactions
- `PUT /api/admin/users/:id/verify` - Verify user
- `PUT /api/admin/users/:id/ban` - Ban user
- `PUT /api/admin/jobs/:id/approve` - Approve job
- `PUT /api/admin/jobs/:id/reject` - Reject job

## WebSocket Events

### Connection
- `connection` - Client connects
- `disconnect` - Client disconnects
- `authenticate` - Authenticate socket with JWT

### Chat
- `join_conversation` - Join conversation room
- `leave_conversation` - Leave conversation room
- `new_message` - New message received
- `message_read` - Message read receipt
- `typing_start` - User started typing
- `typing_stop` - User stopped typing

### Notifications
- `new_notification` - Real-time notification
- `notification_read` - Notification read

### Job Updates
- `job_status_changed` - Job status updated
- `new_application` - New application received
- `application_status_changed` - Application status updated

## Frontend Pages (Web App)

### Public
- `/` - Homepage with featured jobs, categories, stats
- `/jobs` - Job listings with filters
- `/jobs/[slug]` - Job detail page
- `/companies` - Company listings
- `/companies/[id]` - Company profile
- `/search` - Advanced search
- `/login` - Login page
- `/register` - Registration page (candidate/employer)
- `/forgot-password` - Password reset request
- `/reset-password` - Password reset form
- `/verify-email` - Email verification

### Candidate Dashboard (Protected)
- `/dashboard` - Overview
- `/dashboard/applications` - My applications
- `/dashboard/applications/[id]` - Application detail
- `/dashboard/profile` - Profile management
- `/dashboard/profile/edit` - Edit profile
- `/dashboard/saved-jobs` - Saved jobs
- `/dashboard/messages` - Messages
- `/dashboard/messages/[conversationId]` - Conversation
- `/dashboard/settings` - Account settings
- `/dashboard/notifications` - Notifications

### Employer Dashboard (Protected)
- `/employer` - Overview with stats
- `/employer/jobs` - My job postings
- `/employer/jobs/create` - Create job
- `/employer/jobs/[id]/edit` - Edit job
- `/employer/jobs/[id]/applications` - Applications for job
- `/employer/jobs/[id]/applications/[appId]` - Application detail
- `/employer/profile` - Company profile
- `/employer/profile/edit` - Edit company profile
- `/employer/messages` - Messages
- `/employer/messages/[conversationId]` - Conversation
- `/employer/billing` - Billing & payments
- `/employer/settings` - Account settings

## Admin Dashboard Pages

- `/admin` - Dashboard with KPIs
- `/admin/users` - User management
- `/admin/users/[id]` - User detail
- `/admin/jobs` - Job moderation
- `/admin/jobs/[id]` - Job detail/moderation
- `/admin/categories` - Category management
- `/admin/skills` - Skill management
- `/admin/transactions` - Transaction management
- `/admin/analytics` - Platform analytics
- `/admin/settings` - Platform settings
- `/admin/reports` - Reports & exports

## Database Schema (Prisma)

See `packages/database/prisma/schema.prisma`

## Environment Variables

See `.env.example`

## Docker Deployment

### Services
- `postgres` - PostgreSQL 15+ with PostGIS
- `redis` - Redis 7+
- `api` - NestJS API (port 4000)
- `web` - Next.js Web (port 3000)
- `admin` - Next.js Admin (port 3001)

### Commands
```bash
# Development
docker-compose -f docker/docker-compose.yml up -d

# Production
docker-compose -f docker/docker-compose.yml -f docker/docker-compose.prod.yml up -d
```

## CI/CD Pipeline

### GitHub Actions Workflows
- `ci.yml` - Continuous Integration (lint, type-check, test, build)
- `cd-staging.yml` - Deploy to staging on merge to main
- `cd-production.yml` - Deploy to production on release tag
- `db-migrate.yml` - Database migrations

## Development Workflow

1. Clone repository
2. Copy `.env.example` to `.env` and configure
3. Run `npm install`
4. Run `npm run db:generate` to generate Prisma client
5. Run `npm run db:push` to sync database schema
6. Run `npm run dev` to start all apps

## Testing Strategy

- Unit tests: Vitest/Jest
- Integration tests: Supertest (API), React Testing Library (Web)
- E2E tests: Playwright
- Test coverage target: >80%

## Security Considerations

- JWT tokens with short expiry + refresh tokens
- Rate limiting on all API endpoints
- Input validation with Zod
- SQL injection prevention via Prisma
- XSS prevention via React's built-in escaping
- CSRF protection for forms
- Secure headers (Helmet.js)
- CORS configuration
- File upload validation (type, size)
- Password hashing with bcrypt (cost 12)
- Two-factor authentication (optional)
- Audit logging for admin actions

## Performance Optimization

- Database indexing on frequently queried fields
- Redis caching for job listings, user sessions
- Pagination for all list endpoints
- Database connection pooling
- Next.js Image optimization
- Static generation where possible
- ISR for job listings
- Code splitting and lazy loading
- CDN for static assets

## Accessibility

- WCAG 2.1 AA compliance
- Semantic HTML
- ARIA labels
- Keyboard navigation
- Focus management
- Color contrast ratios
- Screen reader support

## Internationalization (i18n)

- Primary: French (fr-BJ)
- Secondary: English (en)
- Currency: West African CFA Franc (XOF)
- Date format: DD/MM/YYYY
- Phone format: +229 XX XX XX XX

## Monitoring & Observability

- Sentry for error tracking
- Structured logging (Pino)
- Health check endpoints
- Database query monitoring
- API response time metrics
- Business metrics (applications, hires, revenue)

## Future Enhancements

- AI-powered job matching
- Video interviews integration
- Skills assessment tests
- Mobile app (React Native)
- Employer ATS integration
- Government job portal integration
- Multi-country expansion
- Referral program
- Company reviews
- Salary insights