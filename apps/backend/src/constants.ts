export const JOB_STATUS = {
  SUBMITTED: 'SUBMITTED',
  RUNNING: 'RUNNING',
  SUCCESS: 'SUCCESS',
  FAILED: 'FAILED',
} as const;

export const AIRFLOW_DAG_ID = 'helical_inference';
export const DEFAULT_BATCH_SIZE = 32;
export const MAX_FILE_SIZE_MB = 500;
export const RESULTS_DIR = '/data/results';
export const UPLOADS_DIR = '/data/uploads';
export const POLL_INTERVAL_MS = 2000;
