const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export interface Job {
  id: string;
  status: 'SUBMITTED' | 'RUNNING' | 'SUCCESS' | 'FAILED';
  inputFileName: string;
  resultsPath?: string | null;
  errorMessage?: string | null;
  modelId: string;
  parameters: { batchSize: number };
  createdAt: string;
  updatedAt: string;
  events?: JobEvent[];
  model?: FoundationModel;
}

export interface JobEvent {
  id: string;
  jobId: string;
  eventType: string;
  eventData?: Record<string, unknown>;
  createdAt: string;
}

export interface FoundationModel {
  id: string;
  name: string;
  description: string | null;
  inputFormat: string;
  gpuMemoryGb: number;
  createdAt: string;
}

export interface JobsResponse {
  jobs: Job[];
  total: number;
  limit: number;
  offset: number;
}

export interface UploadResponse {
  success: boolean;
  fileName: string;
  filePath: string;
  size: number;
}

export interface CreateJobResponse {
  id: string;
  status: string;
  dagRunId?: string;
  error?: string;
}

const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    let message = error.error || `HTTP ${response.status}`;

    // Include validation details if available
    if (error.details) {
      const fieldErrors = error.details.fieldErrors;
      if (fieldErrors && Object.keys(fieldErrors).length > 0) {
        const errorMessages = Object.entries(fieldErrors)
          .map(([field, errors]) => `${field}: ${(errors as string[]).join(', ')}`)
          .join('; ');
        message = `${message} - ${errorMessages}`;
      }
    }

    throw new Error(message);
  }
  return response.json();
};

export const api = {
  async getModels(): Promise<FoundationModel[]> {
    const response = await fetch(`${API_URL}/api/models`);
    return handleResponse(response);
  },

  /**
   * Upload a file for a specific job
   */
  async uploadFile(jobId: string, file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_URL}/api/upload/${jobId}`, {
      method: 'POST',
      body: formData,
    });
    return handleResponse(response);
  },

  /**
   * Create a new job record (without file upload)
   * Use this to get a job ID first, then upload the file
   */
  async createJobRecord(): Promise<{ id: string }> {
    // Create a minimal job record to get an ID for file upload
    const response = await fetch(`${API_URL}/api/jobs/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse(response);
  },

  /**
   * Submit a job: upload file first, then create the job with all parameters
   */
  async submitJob(
    modelId: string,
    fileName: string,
    batchSize: number,
    jobId: string
  ): Promise<CreateJobResponse> {
    const response = await fetch(`${API_URL}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId, fileName, batchSize, jobId }),
    });
    return handleResponse(response);
  },

  /**
   * Legacy: Create job without pre-uploaded file (will fail if file doesn't exist)
   * @deprecated Use submitJob with uploadFile instead
   */
  async createJob(modelId: string, fileName: string, batchSize: number): Promise<Job> {
    const response = await fetch(`${API_URL}/api/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId, fileName, batchSize }),
    });
    return handleResponse(response);
  },

  async getJob(jobId: string): Promise<Job> {
    const response = await fetch(`${API_URL}/api/jobs/${jobId}`);
    return handleResponse(response);
  },

  async listJobs(limit = 20, offset = 0): Promise<JobsResponse> {
    const response = await fetch(`${API_URL}/api/jobs?limit=${limit}&offset=${offset}`);
    return handleResponse(response);
  },
};
