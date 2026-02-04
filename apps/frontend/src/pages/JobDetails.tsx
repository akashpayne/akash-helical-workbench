import { useParams, useNavigate } from 'react-router-dom';
import { useJob } from '../hooks/useJobs';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { FiArrowLeft, FiDownload } from 'react-icons/fi';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export function JobDetails() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { data: job, isLoading, error } = useJob(jobId || null);

  if (isLoading) return <LoadingSpinner />;
  if (error)
    return (
      <div className="text-red-600">
        Error: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );
  if (!job) return <div>Job not found</div>;

  return (
    <div>
      <button
        onClick={() => navigate('/jobs')}
        className="mb-6 flex items-center gap-2 text-blue-600 hover:text-blue-700"
      >
        <FiArrowLeft className="h-5 w-5" />
        Back to Jobs
      </button>

      <div className="rounded-lg bg-white p-8 shadow">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{job.inputFileName}</h1>
            <p className="mt-2 text-gray-600">Job ID: {job.id}</p>
          </div>
          <StatusBadge status={job.status} />
        </div>

        <div className="mt-8 grid grid-cols-2 gap-6">
          <div>
            <p className="text-sm font-medium text-gray-600">Model</p>
            <p className="mt-1 text-lg text-gray-900">{job.model?.name || job.modelId}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">Batch Size</p>
            <p className="mt-1 text-lg text-gray-900">{job.parameters.batchSize}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">Created</p>
            <p className="mt-1 text-lg text-gray-900">{new Date(job.createdAt).toLocaleString()}</p>
          </div>
          <div>
            <p className="text-sm font-medium text-gray-600">Status</p>
            <p className="mt-1 text-lg text-gray-900">{job.status}</p>
          </div>
        </div>

        {job.resultsPath && (
          <div className="mt-8 rounded bg-green-50 p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-800">Results Available</p>
                <p className="mt-1 text-gray-700">{job.resultsPath}</p>
              </div>
              <a
                href={`${API_URL}/api/results/${job.id}/embeddings.json`}
                download="embeddings.json"
                className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 transition-colors"
              >
                <FiDownload className="h-4 w-4" />
                Download Results
              </a>
            </div>
          </div>
        )}

        {job.errorMessage && (
          <div className="mt-8 rounded bg-red-50 p-4">
            <p className="text-sm font-medium text-red-800">Error</p>
            <p className="mt-1 text-gray-700">{job.errorMessage}</p>
          </div>
        )}

        {job.events && job.events.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-gray-900">Events</h2>
            <div className="mt-4 space-y-2">
              {job.events.map((event) => (
                <div key={event.id} className="flex justify-between rounded bg-gray-50 p-3 text-sm">
                  <span className="font-medium text-gray-700">{event.eventType}</span>
                  <span className="text-gray-500">
                    {new Date(event.createdAt).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
