# Decisions / notes

Challenge Scope: 6-hour take-home, end-to-end ML workflow platform  
Stack: Bun + Hono + React + TypeScript + Prisma + Zod + Airflow + Docker  
Goal: Ship a working MVP with clear decisions and trade-offs documented

---

## Key Architecture Decisions

### 1. REST over tRPC

Decision: REST API (Hono)  
Why: Airflow integration uses HTTP REST API, simpler for inter-service communication  
Trade-off: Manual type safety on frontend (mitigated by shared Zod schemas)

### 2. Async Jobs with Polling

Decision: POST /jobs returns immediately, frontend polls every 2s  
Why: Inference takes 2-10 min; can't block HTTP request (30s timeout)  
Trade-off: More complex frontend (polling), but matches real-world ML workflows  
Upgrade path: WebSocket in Phase 2

### 3. Event Sourcing from Day 1

Decision: JobEvents table for audit trail  
Why: Essential for debugging, provides full history  
Trade-off: Slight DB overhead, but easy to add now, hard later

### 4. Local Docker Volumes (not S3)

Decision: Docker volumes for file storage  
Why: Zero AWS setup, works offline, fast iteration  
Upgrade path: Abstract storage interface for S3 in Phase 2

### 5. PostgreSQL + Prisma

Decision: PostgreSQL with Prisma ORM  
Why: Type-safe queries, automatic migrations, production-grade  
Trade-off: Requires running PostgreSQL container

### 6. React Query for Server State

Decision: React Query with 2s polling interval  
Why: Built-in polling, caching, and refetch strategies  
Trade-off: Higher bandwidth than WebSocket, but simpler implementation

### 7. Zustand for Client State

Decision: Zustand for form state  
Why: Minimal boilerplate, simple API  
Trade-off: Two state libraries (React Query + Zustand), but clear separation

### 8. Airflow LocalExecutor

Decision: Single-machine Airflow with LocalExecutor  
Why: Zero configuration for MVP  
Trade-off: Can only run one task at a time  
Upgrade path: CeleryExecutor in Phase 2

---

## Defensive Coding Patterns

### Validation Strategy: 3-Layer

1. Frontend: React Hook Form + Zod (immediate feedback)
2. Backend: Zod validation on all inputs (never trust client)
3. Database: Prisma types (compile-time safety)

### Error Handling Pattern

```typescript
try {
  const result = await operation();
  return c.json(result);
} catch (error) {
  const message = error instanceof Error ? error.message : 'Unknown error';
  console.error('Operation failed:', { error: message, context: ... });
  return c.json({ error: message }, 500);
}
```

### No Hardcoded Values

All magic numbers/strings in `constants.ts`:

- `DEFAULT_BATCH_SIZE = 32`
- `POLL_INTERVAL_MS = 2000`
- `AIRFLOW_DAG_ID = 'helical_inference'`

---

## Testing Strategy

### Backend (TDD for Critical Paths)

- Job creation validation (Zod schemas)
- Database operations (CRUD)
- Error handling paths

### Frontend (Manual QA)

- Form submission + validation
- Job list polling
- Status display
- Error messages

Rationale: 6-hour constraint prioritizes shipping working software. Phase 2: Add E2E tests (Playwright).

---

## Phase 2 Roadmap

### Must-Have (Production)

- [ ] JWT authentication + refresh tokens
- [ ] S3 integration (replace /data volume)
- [ ] Exponential backoff for Airflow retries
- [ ] Prometheus metrics + health checks
- [ ] Multi-model comparison (dynamic DAGs)
- [ ] E2E tests

### Nice-to-Have (Enterprise)

- [ ] OAuth2 + multi-tenant RBAC
- [ ] WebSocket for real-time updates
- [ ] CeleryExecutor + multi-worker setup
- [ ] Advanced scheduling (priority queues)
- [ ] Full monitoring stack (Grafana, ELK)

---

## Known Limitations (MVP)

- Auth: No real authentication (single-user POC)
- Storage: Single machine (no redundancy)
- Concurrency: 1 job at a time (LocalExecutor)
- Monitoring: Basic logging only
- Scaling: Cannot handle >5 concurrent users

All limitations documented with clear upgrade paths in DESIGN.md.

---

## Success Criteria

- [x] `docker-compose up` starts all services
- [x] Frontend accessible at http://localhost:5173
- [x] Backend API at http://localhost:3000/health
- [x] Airflow UI at http://localhost:8080
- [x] Can create job from UI
- [x] Job status updates via polling
