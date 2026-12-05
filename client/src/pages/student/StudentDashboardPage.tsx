import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  PlusCircle,
  Search,
  Wrench,
} from 'lucide-react';
import { DashboardSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationsContext';
import { apiRequest } from '../../lib/api';
import type { Complaint } from '../../types';
import { StudentLayout } from './StudentLayout';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const { lastLiveEventAt } = useNotifications();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickTrack, setQuickTrack] = useState('');

  const loadComplaints = useCallback(async () => {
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
    void loadComplaints();
  }, [loadComplaints, lastLiveEventAt]);

  const total = complaints.length;
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const inProgress = complaints.filter(
    (c) => c.status === 'In Progress'
  ).length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;

  const filteredRecent = complaints.filter((c) => {
    if (!quickTrack.trim()) return true;
    const q = quickTrack.trim().toLowerCase();
    return (
      c.complaintCode.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      c.category.toLowerCase().includes(q)
    );
  });

  return (
    <StudentLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Student'}`}
      subtitle="Track your campus maintenance requests and submit new issues"
    >
      {loading ? (
        <DashboardSkeleton cards={4} />
      ) : (
        <div className="space-y-6">
          {/* Hero Action Banner */}
          <div className="bg-gradient-to-r from-[#0F294A] via-[#133560] to-[#163A66] rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                Student Maintenance Desk
              </p>
              <h2 className="text-lg sm:text-xl font-bold mt-1">
                Spot a Campus Maintenance Issue?
              </h2>
              <p className="text-sm text-slate-200 mt-1">
                Attach photos, building details, and GPS/map pin for rapid
                dispatch.
              </p>
            </div>
            <Link
              to="/student/new-complaint"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0EA5E9] hover:bg-sky-400 text-white text-sm font-semibold shadow-sm shrink-0 transition-all hover:-translate-y-0.5"
            >
              <PlusCircle className="h-4 w-4" />
              Submit New Complaint
            </Link>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Total Complaints',
                value: total,
                icon: FileText,
                color: 'bg-sky-50 text-sky-600',
              },
              {
                label: 'Pending Complaints',
                value: pending,
                icon: Clock,
                color: 'bg-orange-50 text-orange-600',
              },
              {
                label: 'In Progress Complaints',
                value: inProgress,
                icon: Wrench,
                color: 'bg-indigo-50 text-indigo-600',
              },
              {
                label: 'Resolved Complaints',
                value: resolved,
                icon: CheckCircle2,
                color: 'bg-emerald-50 text-emerald-600',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow"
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

          {/* Recent Complaint Activity & Quick Tracking */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#0F294A]">
                  Recent Complaint Activity & Tracking
                </h3>
                <p className="text-xs text-slate-500">
                  Click any complaint to view the 5-stage visual progress
                  timeline
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={quickTrack}
                    onChange={(e) => setQuickTrack(e.target.value)}
                    placeholder="Track ID or title..."
                    aria-label="Track complaint by ID or title"
                    className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <Link
                  to="/student/complaints"
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700 whitespace-nowrap"
                >
                  View All →
                </Link>
              </div>
            </div>

            {complaints.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <div className="h-12 w-12 rounded-2xl bg-sky-50 text-sky-600 flex items-center justify-center mx-auto">
                  <FileText className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-slate-700">
                  You haven&apos;t submitted any complaints yet.
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Click &ldquo;Submit New Complaint&rdquo; whenever you spot an
                  electrical, plumbing, Wi-Fi, classroom, or facility issue.
                </p>
                <Link
                  to="/student/new-complaint"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] text-white text-xs font-semibold"
                >
                  <PlusCircle className="h-3.5 w-3.5" />
                  Submit First Complaint
                </Link>
              </div>
            ) : filteredRecent.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No complaints match &ldquo;{quickTrack}&rdquo;.
              </div>
            ) : (
              <>
                {/* Mobile Card List */}
                <div className="md:hidden divide-y divide-slate-100">
                  {filteredRecent.slice(0, 6).map((c) => (
                    <Link
                      key={c.id}
                      to={`/student/complaints/${c.id}`}
                      className="block p-4 hover:bg-slate-50 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F294A]">
                          {c.complaintCode}
                        </span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="text-sm font-bold text-slate-900">
                        {c.title}
                      </p>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {c.category} · {c.building}
                        </span>
                        <PriorityBadge priority={c.priority} />
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                      <tr>
                        <th className="px-5 py-3 font-semibold">
                          Complaint ID
                        </th>
                        <th className="px-5 py-3 font-semibold">Issue</th>
                        <th className="px-5 py-3 font-semibold">Location</th>
                        <th className="px-5 py-3 font-semibold">Priority</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        <th className="px-5 py-3 font-semibold">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredRecent.slice(0, 6).map((c) => (
                        <tr
                          key={c.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0F294A] whitespace-nowrap">
                            <Link
                              to={`/student/complaints/${c.id}`}
                              className="hover:text-sky-600 underline decoration-slate-300"
                            >
                              {c.complaintCode}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5">
                            <Link
                              to={`/student/complaints/${c.id}`}
                              className="font-semibold text-slate-900 hover:text-sky-600 block"
                            >
                              {c.title}
                            </Link>
                            <span className="text-xs text-slate-500">
                              {c.category}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-600">
                            <div>
                              {c.building}, Floor {c.floor}, Room {c.roomNumber}
                            </div>
                            {c.location.latitude !== null && (
                              <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 font-medium mt-0.5">
                                <MapPin className="h-3 w-3" />
                                Map Pin Attached
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <PriorityBadge priority={c.priority} />
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={c.status} />
                          </td>
                          <td className="px-5 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                            {new Date(c.createdAt).toLocaleDateString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
