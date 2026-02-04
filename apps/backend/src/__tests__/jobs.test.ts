import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { createPrismaClient } from '../lib/prisma';
import { CreateJobSchema } from '../schemas';

const prisma = createPrismaClient();
const TEST_MODEL_ID = 'test-model-uuid-0001';

describe('Job Validation', () => {
  it('rejects empty model ID', () => {
    const result = CreateJobSchema.safeParse({
      modelId: '',
      fileName: 'data.h5ad',
    });
    expect(result.success).toBe(false);
  });

  it('accepts valid model ID', () => {
    const result = CreateJobSchema.safeParse({
      modelId: 'geneformer-v1',
      fileName: 'data.h5ad',
    });
    expect(result.success).toBe(true);
  });

  it('accepts valid input with defaults', () => {
    const result = CreateJobSchema.safeParse({
      modelId: 'scgpt-v1',
      fileName: 'data.h5ad',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.batchSize).toBe(32);
    }
  });

  it('validates batch size bounds', () => {
    const tooLow = CreateJobSchema.safeParse({
      modelId: 'scgpt-v1',
      fileName: 'data.h5ad',
      batchSize: 0,
    });
    expect(tooLow.success).toBe(false);

    const tooHigh = CreateJobSchema.safeParse({
      modelId: 'scgpt-v1',
      fileName: 'data.h5ad',
      batchSize: 1000,
    });
    expect(tooHigh.success).toBe(false);
  });
});

describe('Job Database Operations', () => {
  beforeAll(async () => {
    await prisma.foundationModel.upsert({
      where: { id: TEST_MODEL_ID },
      update: {},
      create: {
        id: TEST_MODEL_ID,
        name: 'Test Model',
        inputFormat: 'h5ad',
        gpuMemoryGb: 16,
      },
    });
  });

  afterAll(async () => {
    await prisma.jobEvent.deleteMany();
    await prisma.job.deleteMany();
    await prisma.foundationModel.deleteMany();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    await prisma.jobEvent.deleteMany();
    await prisma.job.deleteMany();
  });

  it('creates job with SUBMITTED status', async () => {
    const job = await prisma.job.create({
      data: {
        modelId: TEST_MODEL_ID,
        inputFileName: 'test.h5ad',
        parameters: { batchSize: 32 },
      },
    });

    expect(job.status).toBe('SUBMITTED');
    expect(job.inputFileName).toBe('test.h5ad');
  });

  it('creates job event on insert', async () => {
    const job = await prisma.job.create({
      data: {
        modelId: TEST_MODEL_ID,
        inputFileName: 'test.h5ad',
        parameters: {},
      },
    });

    await prisma.jobEvent.create({
      data: {
        jobId: job.id,
        eventType: 'created',
        eventData: { source: 'test' },
      },
    });

    const events = await prisma.jobEvent.findMany({ where: { jobId: job.id } });
    expect(events).toHaveLength(1);
    expect(events[0].eventType).toBe('created');
  });
});
