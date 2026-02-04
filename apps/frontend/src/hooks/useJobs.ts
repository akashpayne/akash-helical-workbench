import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  api,
  type Job,
  type FoundationModel,
  type JobsResponse,
  type CreateJobResponse,
} from '../api/client';
import { POLL_INTERVAL_MS } from '../constants';

const JOBS_QUERY_KEY = 'jobs';
const MODELS_QUERY_KEY = 'models';

export function useModels() {
  return useQuery<FoundationModel[]>({
    queryKey: [MODELS_QUERY_KEY],
    queryFn: () => api.getModels(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useJobs(limit = 20, offset = 0) {
  return useQuery<JobsResponse>({
    queryKey: [JOBS_QUERY_KEY, limit, offset],
    queryFn: () => api.listJobs(limit, offset),
    refetchInterval: POLL_INTERVAL_MS,
    staleTime: 1000,
  });
}

export function useJob(jobId: string | null) {
  return useQuery<Job>({
    queryKey: [JOBS_QUERY_KEY, jobId],
    queryFn: () => api.getJob(jobId!),
    enabled: !!jobId,
    refetchInterval: POLL_INTERVAL_MS,
    staleTime: 1000,
  });
}

/**
 * Submit a job with file upload
 * This is the proper flow:
 * 1. Initialize a job record to get an ID
 * 2. Upload the file using the job ID
 * 3. Submit the job with all parameters
 */
export function useSubmitJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      modelId,
      file,
      batchSize,
    }: {
      modelId: string;
      file: File;
      batchSize: number;
    }): Promise<CreateJobResponse> => {
      // Step 1: Initialize job to get an ID
      const { id: jobId } = await api.createJobRecord();

      // Step 2: Upload the file
      await api.uploadFile(jobId, file);

      // Step 3: Submit the job with all parameters
      return api.submitJob(modelId, file.name, batchSize, jobId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [JOBS_QUERY_KEY] });
    },
  });
}

/**
 * @deprecated Use useSubmitJob instead for proper file upload
 */
export function useCreateJob() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      modelId,
      fileName,
      batchSize,
    }: {
      modelId: string;
      fileName: string;
      batchSize: number;
    }) => api.createJob(modelId, fileName, batchSize),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [JOBS_QUERY_KEY] });
    },
  });
}
