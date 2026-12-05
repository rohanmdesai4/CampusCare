import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  MapPin,
  Search,
  Wrench,
} from 'lucide-react';
import { DashboardSkeleton } from '../../components/Skeleton';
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
  const [search, setSearch] = useState('');
  const [taskFilter, setTaskFilter] = useState<
    'All' | 'Pending' | 'In Progress' | 'Completed'
  >('All');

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

  const totalAssigned = complaints.length;
  const pendingTasks = complaints.filter(
    (c) =>
      c.status !== 'Resolved' &&
      c.status !== 'Rejected' &&
      c.assignment?.status === 'Assigned'
  ).length;
  const inProgressTasks = complaints.filter(
    (c) =>
      c.status !== 'Resolved' &&
      c.status !== 'Rejected' &&
      c.assignment?.status === 'In Progress'
  ).length;
  const completedTasks = complaints.filter(
    (c) =>
      c.status === 'Resolved' ||
      c.assignment?.status === 'Completed for Review' ||
      c.assignment?.status === 'Verified'
  ).length;

  const filtered = complaints.filter((c) => {
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hit =
        c.complaintCode.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.building.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (taskFilter === 'Pending') {
      return (
        c.status !== 'Resolved' &&
        c.status !== 'Rejected' &&
        c.assignment?.status === 'Assigned'
      );
    }
    if (taskFilter === 'In Progress') {
      return (
        c.status !== 'Resolved' &&
        c.status !== 'Rejected' &&
        c.assignment?.status === 'In Progress'
      );
    }
    if (taskFilter === 'Completed') {
      return (
        c.status === 'Resolved' ||
        c.assignment?.status === 'Completed for Review' ||
        c.assignment?.status === 'Verified'
      );
    }
    return true;
  });

  return (
    <StaffLayout
      title={`Technician Portal — ${user?.name || 'Staff'}`}
      subtitle={
        staffProfile
          ? `${staffProfile.specialty} · Employee Code: ${staffProfile.employee_code}`
          : 'View assigned campus maintenance work orders'
      }
    >
      {loading ? (
        <DashboardSkeleton cards={4} />
      ) : (
        <div className="space-y-6">
          {/* 4 Staff KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Assigned Complaints',
                value: totalAssigned,
                icon: ClipboardList,
                color: 'bg-[#0F294A] text-sky-300',
              },
              {
                label: 'Pending Tasks',
                value: pendingTasks,
                icon: Clock,
                color: 'bg-orange-50 text-orange-600',
              },
              {
                label: 'In Progress Tasks',
                value: inProgressTasks,
                icon: Wrench,
                color: 'bg-sky-50 text-sky-600',
              },
              {
                label: 'Completed Tasks',
                value: completedTasks,
                icon: CheckCircle2,
                color: 'bg-emerald-50 text-emerald-600',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      {card.label}
                    </span>
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#0F294A] mt-3">
                    {card.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['All', 'Pending', 'In Progress', 'Completed'] as const).map(
                (tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setTaskFilter(tab)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                      taskFilter === tab
                        ? 'bg-[#0F294A] text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                )
              )}
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID, title, building..."
                aria-label="Search assigned tasks"
                className="w-full sm:w-64 pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-[#0F294A]">
                Assigned Maintenance Work Queue ({filtered.length})
              </h2>
            </div>

            {filtered.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-500">
                {complaints.length === 0
                  ? 'No maintenance tasks are currently assigned to you.'
                  : 'No assigned tasks match your current filter.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filtered.map((c) => (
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
                              Task: {c.assignment.status}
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
      )}
    </StaffLayout>
  );
}
