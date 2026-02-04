# Helical Workbench

A web application for running foundation model inference on single-cell biological data. Take-home assessment.

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Make (optional, for convenience commands)
- Bun, Node.js

### Quick Setup (Using Make)

```bash
git clone <repo>
cd helical-workbench
cp .env.example .env  # Copy environment variables template (optional, defaults are provided)
make setup    # Install deps, start services, push schema, seed data
```

### Manual Setup

```bash
git clone <repo>
cd helical-workbench
cp .env.example .env  # Copy environment variables template (optional, defaults are provided)
docker compose up
```

Note: All environment variables have defaults in `docker-compose.yml`, so creating a `.env` file is optional. However, for PROD, copy `.env.example` to `.env` and edit.

Access:

- Frontend: http://localhost:5173
- Backend: http://localhost:3000
- Airflow: http://localhost:8080 (admin/airflow)

### First Run

```bash
# Using Make
make seed

# Or manually
curl -X POST http://localhost:3000/api/models/seed
docker compose exec backend bun run db:seed
```

### Common Make Commands

```bash
make help          # Show all available commands
make up            # Start all services
make down          # Stop all services
make logs          # View logs from all services
make seed          # Seed foundation models
make test          # Run backend tests
make lint          # Run linters
make format        # Format code
make clean         # Remove containers, volumes, and generated files
make db-reset      # Reset database and reseed
```

## API Reference

### Jobs

```bash
# Create job
POST /api/jobs
{
  "modelId": "abc123",
  "fileName": "data.h5ad",
  "batchSize": 32
}

# Get job
GET /api/jobs/:id

# List jobs
GET /api/jobs?limit=20&offset=0

# Update status (called by Airflow)
PATCH /api/jobs/:id/status
{
  "status": "SUCCESS",
  "resultsPath": "/data/results/{jobId}/embeddings.json"
}
```

### Models

```bash
# List
GET /api/models

# Seed
POST /api/models/seed
```

### Health

```bash
# Backend health
GET /health
```

## Project Structure

```
helical-workbench/
├── apps/
│   ├── backend/ # Hono API
│   │   ├── src/
│   │   ├── prisma/ # Database schema
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   └── frontend/ # React + Vite
│       ├── src/
│       ├── Dockerfile
│       └── package.json
│
├── infra/
│   ├── airflow/ # Airflow DAGs & config
│   └── postgres/ # Database init
│
├── docker compose.yml
├── DESIGN.md # Architecture decisions
├── NOTES.md # Implementation notes
└── README.md
```

## Development

### BE

```bash
cd apps/backend

bun install
bun run dev
bun test

# Database
bun run db:push # migrations
bun run db:seed
```

### Frontend

```bash
cd apps/frontend
bun install
bun run dev
bun run build
bun run lint
bun run format
```

## Architecture

### Technology Stack

- Backend: Hono + Bun + TypeScript
- Frontend: React + React Query + Vite + TailwindCSS
- Database: PostgreSQL + Prisma
- Orchestration: Airflow (LocalExecutor)
- Validation: Zod schemas
- Form State: React Hook Form
- UI: React Icons

### Key Features

- Defensive / error handling
- DB based job tracking
- Async job execution via Airflow
- Real-time job status polling
- TailwindCSS
- Docker Compose / make one-command setup

### Design Decisions

- REST API: Simpler Airflow integration than tRPC
- Polling over WebSocket(ws): MVP simplicity, upgrade path clear (i.e. WS server + emit on status change w/ FE WS hook )
- LocalExecutor: Zero config, works for MVP (e.g. CeleryExecutor or K8sxecutor, bette scaling (gpu limts))
- React Query: Built-in polling + refetch strategies
- Zod: Runtime type validation

see DESIGN.md.

## Database Schema

### Core Tables

- `foundation_models` - Available ML models
- `jobs` - Job submissions with status
- `job_events` - Immutable audit trail

## Data Flow

```
User uploads file + selects model
 V
Frontend POST /api/jobs
V
Backend creates Job (status=SUBMITTED)
V
Backend triggers Airflow DAG (async)
V
Frontend polls /api/jobs/{id} every 2 seconds
V
Airflow: validate → load data → run inference → save results
V
Airflow PATCHes /api/jobs/{id}/status with results
V
Frontend detects status change, displays results
```

## Known limitations (mostly because of MVP)

- Single user (no authentication)
- 1 model per job (not comparison)
- LocalExecutor (1 concurrent job)
- No WebSocket (polling instead)
- Mock inference (Airflow DAG is dummy)
- Basic monitoring (console logs only)

## Phase 2 Roadmap

- JWT authentication + RBAC / or similar
- Multi-model comparison
- OOM detection + batch size reduction
- Prometheus metrics + Grafana dashboards / or similar
- S3 file storage
- CeleryExecutor/k8sExecuter for parallel jobs
- WebSocket real-time updates

## Decisions

Why REST over tRPC?  
Easier Airflow integration. Airflow doesn't have TypeScript client.

Scale? e.g. 1000 users?  
Auth, LocalExecutor tp CeleryExecutor, add WebSocket, implement RBAC.

How to handle OOM failures?  
Batch size reduction on retry. Log to JobEvents. Escalate to larger GPU if needed.

Multi-model comparison?  
Create multiple Job records, trigger 3 DAGs, show side-by-side comparison UI.

See DESIGN.md for detailed answers.

## Environment Variables

All configuration is managed through environment variables. The `docker-compose.yml` file uses `${VARIABLE_NAME:-default}` syntax, which means:

- If a `.env` file exists, values from it will be used
- If a variable is not set, the default value (after `:-`) will be used
- You can override any variable without creating a `.env` file by exporting it in your shell

### Setup

```bash
# Copy the example file (optional - defaults work out of the box)
cp .env.example .env

# Edit .env to customize values
# Or export variables directly:
export POSTGRES_PASSWORD=mysecurepassword
export AIRFLOW__CORE__FERNET_KEY=$(make generate-fernet-key)
```

### Key Variables

- Database: `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `DATABASE_URL`
- Backend: `BACKEND_PORT`, `NODE_ENV`, `AIRFLOW_API_URL`
- Frontend: `VITE_API_URL`
- Airflow: `AIRFLOW__CORE__FERNET_KEY`, `AIRFLOW_ADMIN_USERNAME`, `AIRFLOW_ADMIN_PASSWORD`
- Ports: `POSTGRES_HOST_PORT`, `BACKEND_HOST_PORT`, `FRONTEND_HOST_PORT`, `AIRFLOW_HOST_PORT`

See `.env.example` for all available variables and their defaults.

## Code Quality

- Linting: ESLint + TypeScript strict mode
- Formatting: Prettier (2-space, semi, single quotes)
- Validation: Zod schemas on all inputs
- Testing: Vitest for critical paths (Phase 2)

## Troubleshooting

### Services won't start

```bash
# Check logs
docker compose logs -f

# Rebuild images
docker compose down -v
docker compose build --no-cache
docker compose up
```

### Database connection error

```bash
# Wait for Postgres to be ready
docker compose exec postgres pg_isready

# Reset database
docker compose exec backend bun run db:push
```

### Airflow can't reach backend

```bash
# Check network connectivity
docker compose exec airflow-scheduler curl http://backend:3000/health

# All services must be on same Docker network
docker network ls
```

### Frontend can't reach backend API

```bash
# Check VITE_API_URL environment variable
docker compose logs frontend | grep VITE_API_URL

# Should be http://localhost:3000 on host, http://backend:3000 in container
```
