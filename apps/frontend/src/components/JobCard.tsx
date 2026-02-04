import { Link } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { StatusBadge } from './StatusBadge';
import type { Job } from '../api/client';

interface Props {
  job: Job;
}

export function JobCard({ job }: Props) {
  return (
    <Link
      to={`/jobs/${job.id}`}
      className="block rounded-lg border border-gray-200 p-4 hover:border-blue-400 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h3 className="font-semibold text-gray-900">{job.inputFileName}</h3>
          <p className="mt-1 text-sm text-gray-600">{job.model?.name || job.modelId}</p>
          <p className="mt-1 text-xs text-gray-500">
            {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
          </p>
        </div>
        <StatusBadge status={job.status} />
      </div>
    </Link>
  );
}
