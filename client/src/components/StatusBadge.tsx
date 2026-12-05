import type { ComplaintPriority, ComplaintStatus } from '../types';

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const styles: Record<ComplaintStatus, string> = {
    Pending: 'bg-orange-50 text-orange-700 border-orange-200',
    'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
    Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Rejected: 'bg-red-50 text-red-700 border-red-200',
  };

  const dots: Record<ComplaintStatus, string> = {
    Pending: 'bg-orange-500',
    'In Progress': 'bg-sky-500',
    Resolved: 'bg-emerald-500',
    Rejected: 'bg-red-500',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[status]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dots[status]}`} />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: ComplaintPriority }) {
  const styles: Record<ComplaintPriority, string> = {
    Low: 'bg-slate-100 text-slate-700 border-slate-200',
    Medium: 'bg-sky-50 text-sky-700 border-sky-200',
    High: 'bg-orange-50 text-orange-700 border-orange-200',
    Urgent: 'bg-red-50 text-red-700 border-red-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${styles[priority]}`}
    >
      {priority}
    </span>
  );
}
