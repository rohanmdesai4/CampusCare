import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, MapPin, Wrench } from 'lucide-react';
import { LoadingSpinner } from '../../components/Logo';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { apiRequest } from '../../lib/api';
import type { Complaint } from '../../types';
import { StaffLayout } from './StaffLayout';

export function StaffDashboardPage() {
  const { user, staffProfile } = useAuth();
  const { lastLiveEventAt } = useNotifications();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAssigned = useCallback(async () => {
    try {
      const data = await apiRequest<{ complaints: Complaint[] }>(
        '/api/complaints'
      );
      setComplaints(data.complaints);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssigned();
  }, [loadAssigned, lastLiveEventAt]);

  const active = complaints.filter(
    (c) => c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;
  const awaitingReview = complaints.filter(
    (c) => c.assignment?.status === 'Completed for Review' && c.status !== 'Resolved'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;

  return (
    <StaffLayout
      title={`Technician Portal — ${user?.name || 'Staff'}`}
      subtitle={
        staffProfile
          ? `${staffProfile.specialty} · Employee Code: ${staffProfile.employee_code}`
          : 'View assigned campus maintenance work orders'
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Active Assigned Tasks
              </span>
              <Wrench className="h-5 w-5 text-sky-600" />
            </div>
            <p className="text-3xl font-extrabold text-[#0F294A] mt-3">
              {active}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Marked for Admin Review
              </span>
              <Clock className="h-5 w-5 text-orange-600" />
            </div>
            <p className="text-3xl font-extrabold text-[#0F294A] mt-3">
              {awaitingReview}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">
                Verified Resolved
              </span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-extrabold text-[#0F294A] mt-3">
              {resolved}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#0F294A]">
              Assigned Maintenance Complaints
            </h2>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading assigned tasks..." />
          ) : complaints.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No maintenance tasks are currently assigned to you.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <Link
                  key={c.id}
                  to={`/staff/complaints/${c.id}`}
                  className="block p-5 hover:bg-slate-50/80 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-slate-100 text-[#0F294A]">
                          {c.complaintCode}
                        </span>
                        <span className="text-xs font-semibold text-sky-700">
                          {c.category}
                        </span>
                        {c.assignment?.status && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                            Work: {c.assignment.status}
                          </span>
                        )}
                        {c.location.latitude !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <MapPin className="h-3 w-3" />
                            Map Pin Available
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#0F294A]">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {c.building} · Floor {c.floor} · Room {c.roomNumber}
                        {c.assignment?.notes
                          ? ` · Admin Note: ${c.assignment.notes}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={c.priority} />
                      <StatusBadge status={c.status} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </StaffLayout>
  );
}
