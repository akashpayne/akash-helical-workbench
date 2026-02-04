import { Hono } from 'hono';
import { existsSync } from 'fs';
import { join } from 'path';
import { db } from '../db';
import { CreateJobSchema, UpdateJobStatusSchema } from '../schemas';
import { triggerAirflowDAG } from '../services/airflow';
import { UPLOADS_DIR, JOB_STATUS } from '../constants';

const jobs = new Hono();

/**
 * Generate a unique ID for file upload
 * This doesn't create a job record - just returns a UUID
 * POST /api/jobs/init
 */
jobs.post('/init', async (c) => {
  const id = crypto.randomUUID();
  return c.json({ id }, 200);
});

jobs.post('/', async (c) => {
  const body = await c.req.json();
  const parsed = CreateJobSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { modelId, fileName, batchSize, jobId: existingJobId } = parsed.data;

  const model = await db.foundationModel.findUnique({ where: { id: modelId } });
  if (!model) {
    return c.json({ error: 'Model not found' }, 404);
  }

  // Create the job with the provided ID (from upload flow) or generate a new one
  const job = await db.job.create({
    data: {
      id: existingJobId || undefined, // Use provided ID if available
      modelId,
      inputFileName: fileName,
      parameters: { batchSize },
    },
  });

  const dataPath = `${UPLOADS_DIR}/${job.id}/${fileName}`;

  // Verify the file exists before triggering Airflow
  if (!existsSync(dataPath)) {
    await db.job.update({
      where: { id: job.id },
      data: { status: JOB_STATUS.FAILED, errorMessage: 'File not found. Please upload the file first.' },
    });
    return c.json(
      { error: 'File not found. Please upload the file first.', id: job.id },
      400
    );
  }

  await db.jobEvent.create({
    data: { jobId: job.id, eventType: 'created', eventData: { fileName } },
  });

  // Trigger Airflow and handle errors properly
  try {
    const dagRunId = await triggerAirflowDAG({
      jobId: job.id,
      dataPath,
      modelId: model.id,
      modelName: model.name,
      batchSize,
    });

    await db.jobEvent.create({
      data: {
        jobId: job.id,
        eventType: 'airflow_triggered',
        eventData: { dagRunId },
      },
    });

    return c.json({ id: job.id, status: job.status, dagRunId }, 201);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown Airflow error';
    console.error(`Airflow trigger failed for job ${job.id}:`, errorMessage);

    // Update job status to FAILED
    await db.job.update({
      where: { id: job.id },
      data: { status: JOB_STATUS.FAILED, errorMessage: `Airflow trigger failed: ${errorMessage}` },
    });

    await db.jobEvent.create({
      data: {
        jobId: job.id,
        eventType: 'airflow_error',
        eventData: { error: errorMessage },
      },
    });

    return c.json(
      { error: `Failed to trigger inference job: ${errorMessage}`, id: job.id },
      500
    );
  }
});

jobs.get('/', async (c) => {
  const limit = parseInt(c.req.query('limit') || '20', 10);
  const offset = parseInt(c.req.query('offset') || '0', 10);

  const [jobsList, total] = await Promise.all([
    db.job.findMany({
      include: { model: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    db.job.count(),
  ]);

  return c.json({ jobs: jobsList, total, limit, offset });
});

jobs.get('/:id', async (c) => {
  const job = await db.job.findUnique({
    where: { id: c.req.param('id') },
    include: { model: true, events: { orderBy: { createdAt: 'asc' } } },
  });

  if (!job) {
    return c.json({ error: 'Job not found' }, 404);
  }

  return c.json(job);
});

jobs.patch('/:id/status', async (c) => {
  const body = await c.req.json();
  const parsed = UpdateJobStatusSchema.safeParse(body);

  if (!parsed.success) {
    return c.json({ error: 'Validation failed', details: parsed.error.flatten() }, 400);
  }

  const { status, resultsPath, errorMessage } = parsed.data;

  const job = await db.job.update({
    where: { id: c.req.param('id') },
    data: { status, resultsPath, errorMessage },
  });

  await db.jobEvent.create({
    data: {
      jobId: job.id,
      eventType: status.toLowerCase(),
      eventData: { resultsPath, errorMessage },
    },
  });

  return c.json(job);
});

export default jobs;
