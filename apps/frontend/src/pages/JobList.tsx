import { Link } from 'react-router-dom';
import { useJobs } from '../hooks/useJobs';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { JobCard } from '../components/JobCard';
import { FiPlus } from 'react-icons/fi';

export function JobList() {
  const { data, isLoading, error } = useJobs();

  if (isLoading) return <LoadingSpinner />;
  if (error)
    return (
      <div className="text-red-600">
        Error: {error instanceof Error ? error.message : 'Unknown error'}
      </div>
    );

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Jobs</h1>
        <Link
          to="/launcher"
          className="flex items-center gap-2 rounded bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700"
        >
          <FiPlus className="h-5 w-5" />
          New Job
        </Link>
      </div>

      {data?.jobs.length === 0 ? (
        <div className="rounded border border-dashed border-gray-300 p-8 text-center">
          <p className="text-gray-600">No jobs yet. Create one to get started.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {data?.jobs.map((job) => (
            <JobCard key={job.id} job={job} />
          ))}
        </div>
      )}

      {data && data.total > data.limit && (
        <div className="mt-6 text-center text-sm text-gray-600">
          Showing {data.jobs.length} of {data.total} jobs
        </div>
      )}
    </div>
  );
}
