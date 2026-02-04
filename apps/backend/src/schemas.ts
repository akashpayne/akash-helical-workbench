import { z } from 'zod';
import { JOB_STATUS } from './constants';

export const CreateJobSchema = z.object({
  modelId: z.string().min(1, 'Model ID required'),
  fileName: z.string().min(1, 'File name required'),
  batchSize: z.number().int().min(1).max(512).default(32),
  jobId: z.string().uuid().optional(), // Optional: if provided, use existing job (for upload-first flow)
});

export const UpdateJobStatusSchema = z.object({
  status: z.enum([JOB_STATUS.RUNNING, JOB_STATUS.SUCCESS, JOB_STATUS.FAILED]),
  resultsPath: z.string().optional(),
  errorMessage: z.string().optional(),
});

export type CreateJobInput = z.infer<typeof CreateJobSchema>;
export type UpdateJobStatusInput = z.infer<typeof UpdateJobStatusSchema>;
