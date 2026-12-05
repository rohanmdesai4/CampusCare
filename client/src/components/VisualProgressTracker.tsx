import {
  Check,
  ClipboardCheck,
  FilePlus2,
  SearchCheck,
  UserCheck,
  Wrench,
  XCircle,
} from 'lucide-react';
import type { Complaint } from '../types';

const STEPS = [
  { key: 'submitted', label: 'Submitted', icon: FilePlus2 },
  { key: 'review', label: 'Under Review', icon: SearchCheck },
  { key: 'assigned', label: 'Assigned', icon: UserCheck },
  { key: 'progress', label: 'In Progress', icon: Wrench },
  { key: 'resolved', label: 'Resolved', icon: ClipboardCheck },
] as const;

function computeStageIndex(complaint: Complaint): number {
  if (complaint.status === 'Resolved') return 4;
  const hasStaffWork =
    complaint.assignment?.status === 'In Progress' ||
    complaint.assignment?.status === 'Completed for Review' ||
    complaint.assignment?.status === 'Verified';
  if (hasStaffWork) return 3;
  if (complaint.assignment) return 2;
  if (complaint.status === 'In Progress' || complaint.adminRemarks) return 1;
  // Complaint is submitted and awaiting review
  return 1;
}

export function VisualProgressTracker({
  complaint,
}: {
  complaint: Complaint;
}) {
  const isRejected = complaint.status === 'Rejected';
  const currentIdx = computeStageIndex(complaint);

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-sky-600">
            Live Complaint Tracker
          </p>
          <h3 className="text-base font-bold text-[#0F294A] mt-0.5">
            {complaint.complaintCode} · {complaint.category}
          </h3>
        </div>
        <div className="text-right text-xs text-slate-500">
          <p>
            Submitted:{' '}
            <span className="font-semibold text-slate-700">
              {new Date(complaint.createdAt).toLocaleDateString()}
            </span>
          </p>
          {complaint.assignment?.staffName && (
            <p className="mt-0.5">
              Technician:{' '}
              <span className="font-semibold text-[#0F294A]">
                {complaint.assignment.staffName}
              </span>
            </p>
          )}
        </div>
      </div>

      {isRejected ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-xs text-red-800">
          <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold text-red-900">
              Complaint Marked as Rejected
            </p>
            <p className="mt-0.5">
              {complaint.adminRemarks ||
                'This complaint was closed by administration. Check the timeline below for details.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative pt-1">
          <div className="grid grid-cols-5 gap-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const completed = idx < currentIdx || (idx === 4 && currentIdx === 4);
              const active = idx === currentIdx && currentIdx < 4;

              return (
                <div
                  key={step.key}
                  className="flex flex-col items-center text-center relative"
                >
                  {idx < STEPS.length - 1 && (
                    <div
                      className={`hidden sm:block absolute top-4 left-1/2 w-full h-0.5 -z-0 ${
                        idx < currentIdx ? 'bg-emerald-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                  <div
                    className={`relative z-10 h-8 w-8 sm:h-9 sm:w-9 rounded-full flex items-center justify-center border-2 transition-all ${
                      completed
                        ? 'bg-emerald-500 border-emerald-500 text-white shadow-xs'
                        : active
                          ? 'bg-[#0EA5E9] border-[#0EA5E9] text-white ring-4 ring-sky-100'
                          : 'bg-white border-slate-200 text-slate-400'
                    }`}
                  >
                    {completed ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </div>
                  <span
                    className={`mt-2 text-[11px] sm:text-xs font-semibold leading-tight ${
                      completed
                        ? 'text-emerald-700'
                        : active
                          ? 'text-[#0F294A]'
                          : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
