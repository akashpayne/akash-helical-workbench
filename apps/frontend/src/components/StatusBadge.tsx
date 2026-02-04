import clsx from 'clsx';
import type { Job } from '../api/client';

interface Props {
  status: Job['status'];
}

export function StatusBadge({ status }: Props) {
  const styles = clsx('inline-flex items-center rounded-full px-3 py-1 text-sm font-medium', {
    'bg-blue-100 text-blue-800': status === 'SUBMITTED',
    'bg-yellow-100 text-yellow-800': status === 'RUNNING',
    'bg-green-100 text-green-800': status === 'SUCCESS',
    'bg-red-100 text-red-800': status === 'FAILED',
  });

  return <span className={styles}>{status}</span>;
}
