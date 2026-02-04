import { AIRFLOW_DAG_ID } from '../constants';

const AIRFLOW_API = process.env.AIRFLOW_API_URL || 'http://localhost:8080/api/v1';
const AIRFLOW_USERNAME = process.env.AIRFLOW_ADMIN_USERNAME || 'admin';
const AIRFLOW_PASSWORD = process.env.AIRFLOW_ADMIN_PASSWORD || 'airflow';

const getAuthHeaders = (): Record<string, string> => {
  const credentials = Buffer.from(`${AIRFLOW_USERNAME}:${AIRFLOW_PASSWORD}`).toString('base64');
  return {
    'Content-Type': 'application/json',
    Authorization: `Basic ${credentials}`,
  };
};

interface TriggerConfig {
  jobId: string;
  dataPath: string;
  modelId: string;
  modelName: string;
  batchSize: number;
}

export const triggerAirflowDAG = async (config: TriggerConfig): Promise<string> => {
  const url = `${AIRFLOW_API}/dags/${AIRFLOW_DAG_ID}/dagRuns`;
  const dagRunId = `${config.jobId}-${Date.now()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      dag_run_id: dagRunId,
      conf: config,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Airflow trigger failed: ${response.status} - ${text.slice(0, 200)}`);
  }

  return dagRunId;
};

export const getDAGRunStatus = async (dagRunId: string) => {
  const url = `${AIRFLOW_API}/dags/${AIRFLOW_DAG_ID}/dagRuns/${dagRunId}`;

  const response = await fetch(url, {
    headers: getAuthHeaders(),
  });
  if (!response.ok) return null;

  return response.json();
};
