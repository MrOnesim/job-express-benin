# Job Express Bénin

A modern job marketplace platform connecting job seekers with employers in Benin. Built with a scalable monorepo architecture using Turborepo, Next.js, NestJS, and PostgreSQL.

## 🚀 Quick Start

### Prerequisites

- Node.js >= 20.0.0
- npm >= 10.0.0
- PostgreSQL 15+ with PostGIS extension
- Redis 7+

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd job-express-benin

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your configuration

# Generate Prisma client and push schema
npm run db:generate
npm run db:push

# Start development servers
npm run dev
```

### Development URLs

- **Web App**: http://localhost:3000
- **API**: http://localhost:4000
- **Admin Dashboard**: http://localhost:3001
- **API Docs (Swagger)**: http://localhost:4000/api/docs
- **Prisma Studio**: `npm run db:studio`

## 📦 Project Structure

```
job-express-benin/
├── apps/
│   ├── web/          # Next.js 14+ App Router - Public job board
│   ├── api/          # NestJS 10 - Backend API
│   └── admin/        # Next.js 14+ - Admin dashboard
├── packages/
│   ├── shared/       # Shared types, utilities, constants
│   ├── ui/           # Shared React components (shadcn/ui)
│   ├── config/       # Shared ESLint, TypeScript, Tailwind config
│   └── database/     # Prisma schema, migrations, client
├── docker/           # Docker configuration
└── .github/workflows # CI/CD pipelines
```

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| **Monorepo** | Turborepo, npm Workspaces |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript 5 |
| **Backend** | NestJS 10, TypeScript |
| **Database** | PostgreSQL 15+ with PostGIS |
| **ORM** | Prisma 5 |
| **Auth** | Better Auth |
| **Real-time** | Socket.io |
| **Styling** | Tailwind CSS, shadcn/ui |
| **Validation** | Zod |
| **Payments** | Flutterwave, Stripe |
| **Storage** | AWS S3 / Cloudflare R2 |
| **Email** | Resend / SendGrid |
| **Maps** | Google Maps / Mapbox |
| **Deployment** | Docker, Vercel, Railway |

## 📱 Applications

### Web App (`apps/web`)
Public-facing job board for candidates featuring:
- Job search with advanced filters
- Candidate profiles & CV management
- Application tracking
- Real-time chat with employers
- Job alerts & notifications
- Responsive design with dark mode

### API (`apps/api`)
RESTful + WebSocket backend featuring:
- User authentication & authorization (JWT + Refresh tokens)
- Job & application management
- Real-time messaging (Socket.io)
- Payment processing (Flutterwave/Stripe)
- File upload & management
- Admin APIs for platform management
- Swagger/OpenAPI documentation

### Admin Dashboard (`apps/admin`)
Administrative interface featuring:
- Platform analytics & KPIs
- User management (verify, ban, roles)
- Job moderation (approve, reject, feature)
- Transaction monitoring
- Category & skill management
- System settings & configuration

## 🗄 Database Schema

Core models include:
- **Users** (Candidates, Employers, Admins)
- **Profiles** (CandidateProfile, EmployerProfile)
- **Jobs** with geospatial support (PostGIS)
- **Applications** with status workflow
- **Messages/Conversations** for real-time chat
- **Transactions** for payments
- **Ratings** for trust building
- **Notifications** for engagement
- **Categories & Skills** taxonomy

See [SPEC.md](./SPEC.md) for complete schema documentation.

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start all apps in dev mode
npm run dev:web          # Start only web app
npm run dev:api          # Start only API
npm run dev:admin        # Start only admin

# Building
npm run build            # Build all apps
npm run build:web        # Build web app
npm run build:api        # Build API
npm run build:admin      # Build admin

# Database
npm run db:generate      # Generate Prisma client
npm run db:push          # Push schema to database
npm run db:migrate       # Run migrations
npm run db:studio        # Open Prisma Studio
npm run db:seed          # Seed database

# Code Quality
npm run lint             # Lint all packages
npm run format           # Format with Prettier
npm run type-check       # TypeScript type checking

# Testing
npm run test             # Run all tests
npm run test:watch       # Watch mode
npm run test:coverage    # Coverage report

# Docker
npm run docker:up        # Start containers
npm run docker:down      # Stop containers
npm run docker:logs      # View logs
```

## 🐳 Docker Deployment

### Development
```bash
cd docker
docker-compose up -d
```

### Production
```bash
cd docker
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## 🌍 Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Database
DATABASE_URL="postgresql://user:pass@localhost:5432/job_express_benin"

# Auth
JWT_SECRET="your-secret"
BETTER_AUTH_SECRET="your-secret"
BETTER_AUTH_URL="http://localhost:3000"

# API
NEXT_PUBLIC_API_URL="http://localhost:4000"
PORT=4000

# External Services (configure as needed)
REDIS_URL="redis://localhost:6379"
RESEND_API_KEY=""
FLUTTERWAVE_SECRET_KEY=""
AWS_ACCESS_KEY_ID=""
```

## 🧪 Testing

```bash
# Unit & Integration tests
npm run test

# E2E tests (requires running apps)
npm run test:e2e

# Coverage
npm run test:coverage
```

## 📚 API Documentation

Once the API is running, visit:
- **Swagger UI**: http://localhost:4000/api/docs
- **OpenAPI JSON**: http://localhost:4000/api/docs-json

## 🚀 Deployment

### Vercel (Frontend)
1. Connect repository to Vercel
2. Configure environment variables
3. Deploy `apps/web` and `apps/admin` as separate projects

### Railway/Render (Backend)
1. Connect repository
2. Set build command: `npm run build --filter=@job-express/api`
3. Set start command: `npm run start --filter=@job-express/api`
4. Configure environment variables
5. Add PostgreSQL and Redis add-ons

### Docker (Anywhere)
```bash
# Build images
docker build -f docker/Dockerfile.api -t job-express-api ./apps/api
docker build -f docker/Dockerfile.web -t job-express-web ./apps/web
docker build -f docker/Dockerfile.admin -t job-express-admin ./apps/admin

# Run with docker-compose
docker-compose -f docker/docker-compose.prod.yml up -d
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Code Style
- Follow the existing code style
- Run `npm run format` before committing
- Ensure `npm run lint` passes
- Write tests for new features

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Next.js](https://nextjs.org/)
- [NestJS](https://nestjs.com/)
- [Prisma](https://www.prisma.io/)
- [Better Auth](https://www.better-auth.com/)
- [shadcn/ui](https://ui.shadcn.com/)
- [Turborepo](https://turbo.build/repo)
- [Tailwind CSS](https://tailwindcss.com/)

## 📞 Support

For questions or support, please open an issue or contact the team at support@jobexpress.bj