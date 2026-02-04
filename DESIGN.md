# Design Document

Written answers to three scaling challenges for the Helical Workbench platform.

---

## 1. Multiple Users

**Question:** How can many users be onboarded to the platform with limited overhead using off-the-shelf components?

### Short Answer

Use a managed identity provider (Auth0, Clerk, or Supabase Auth) and add a `userId` foreign key to the jobs table. For data isolation, PostgreSQL Row-Level Security works well but isn't strictly necessary at small scale—a `WHERE userId = ?` clause in queries is simpler and achieves the same result.

### Longer Reasoning

The question implies we want low overhead, which means avoiding building auth ourselves. The main decision is _which_ managed provider:

- **Auth0**: Most mature, good enterprise features (SSO, SAML), free tier covers ~7k MAU. Slight learning curve.
- **Clerk**: Better developer experience, easier to integrate, but costs scale faster.
- **Supabase Auth**: Good if you're already using Supabase; tightly integrated with their RLS.
- **Keycloak**: Self-hosted option if there are compliance requirements around data residency.

For a research platform where users likely have institutional accounts, Auth0's enterprise SSO support is valuable—one SAML integration lets an entire university onboard without individual account creation.

### What I'd Actually Build First

For an MVP with <100 users, I'd honestly start simpler: magic link authentication (email a login link, no password). This takes a day to implement, has no password security concerns, and researchers are used to it from tools like Notion. Graduate to Auth0 when enterprise SSO becomes a requirement.

The "limited overhead" framing suggests we shouldn't over-engineer. Multi-tenancy via RLS is elegant but adds operational complexity (debugging queries becomes harder, migrations need more care). Until there's a real security requirement, filtering by `userId` in the application layer is fine.

---

## 2. Multi-Model Comparison

**Question:** A user wants to run the same data through 3 models and compare. How would you extend or use your DAG?

### Short Answer

The simplest approach: trigger 3 separate DAG runs (one per model) with the same input data, and build a comparison view in the frontend that fetches results from all three jobs.

### Why Not a Single Fancy DAG?

The instinct is to build a sophisticated fan-out/fan-in DAG with dynamic task mapping. But this adds complexity:

- New DAG to maintain
- New "ComparisonJob" entity in the database
- Aggregation logic to handle partial failures
- More complex status tracking

Meanwhile, the current architecture already supports running multiple jobs. The missing piece is purely UI: a way to select multiple models at submission time and a view that shows results side-by-side.

### What I'd Build

**Phase 1 (hours):** Modify the job launcher to accept multiple model selections. On submit, create N jobs (one per model) with a shared `comparisonGroupId`. The job list filters by this ID to show related jobs together. Results view renders each job's output in columns.

**Phase 2 (if needed):** If users need a single "comparison succeeded/failed" status, introduce a lightweight `ComparisonGroup` entity that tracks child job IDs and derives its status from theirs. Still trigger separate DAGs.

**Phase 3 (if scale demands):** Move to a single DAG with dynamic task mapping only if we're running hundreds of comparisons and the overhead of multiple DAG triggers becomes a bottleneck. This is an optimization, not a starting point.

### Resource Reality

Three models running in parallel need three GPUs (or serial execution on one). With the current LocalExecutor, they'd run sequentially anyway. The fancy parallel DAG only matters once we've migrated to CeleryExecutor or KubernetesExecutor with a GPU worker pool—which is a separate infrastructure project.

---

## 3. Failure Handling: OOM Resilience

**Question:** A job fails mid-inference due to an OOM. How do you make your architecture more resilient?

### Short Answer

Catch the error, classify it as OOM (via pattern matching on the error message), automatically retry with a smaller batch size, and surface what happened to the user.

### The Key Insight

OOM is not a bug—it's a resource constraint. The same job will succeed with a smaller batch size. This makes it different from most errors: it's recoverable without code changes or user intervention.

### What I'd Implement

**Detection:** Parse error output for known OOM signatures ("CUDA out of memory", "RuntimeError: CUDA error: out of memory"). Airflow's `on_failure_callback` provides a hook for this.

**Automatic Retry:** If OOM is detected and batch size > minimum threshold (say, 4), halve the batch size and re-trigger the DAG. Update job status to "Retrying (OOM: reducing batch size from 32 to 16)". Cap at 3 retry attempts.

**User Communication:** This is the part that's easy to neglect. The job detail view should show:

- Original parameters vs. actual parameters used
- Retry history with timestamps
- Clear explanation: "Job succeeded after automatic retry with reduced batch size"

Without this visibility, users will be confused when their batch_size=32 job somehow completed with batch_size=8.

**Logging:** Every retry is an event worth recording. Aggregate OOM rates tell us if our default batch sizes are too aggressive for our GPU capacity.

### What I Wouldn't Build (Yet)

- **Checkpointing mid-inference:** Valuable for multi-hour jobs, but significant implementation effort. Would only add this if users are routinely processing datasets large enough to warrant it.
- **Proactive memory estimation:** Sounds good in theory, but memory usage depends on model internals, input data characteristics, and GPU architecture in ways that are hard to predict accurately. Reactive retry is more reliable.
- **Automatic GPU scaling:** If OOM keeps happening, spin up a bigger GPU. This is a cloud cost optimization that requires infrastructure (spot instances, auto-scaling groups) beyond the current Docker Compose setup.

### Operational Reality

The most common cause of repeated OOMs in practice is actually simpler: someone left a previous job's tensors in GPU memory. A pre-inference step that clears GPU memory (`torch.cuda.empty_cache()`) prevents this class of issues entirely.

---

## Summary

| Challenge              | Pragmatic Solution                                    | Over-Engineering to Avoid                  |
| ---------------------- | ----------------------------------------------------- | ------------------------------------------ |
| Multiple users         | Magic links → Auth0 when SSO needed; filter by userId | RLS before you have security requirements  |
| Multi-model comparison | N separate jobs + comparison UI                       | Complex fan-out DAG with new entities      |
| OOM resilience         | Detect, retry with smaller batch, communicate clearly | Predictive memory estimation, auto-scaling |

The theme across all three: start with the simplest solution that works, add complexity only when you hit a concrete limitation. A senior engineer's job is often knowing what _not_ to build.
