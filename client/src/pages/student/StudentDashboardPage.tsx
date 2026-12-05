import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  PlusCircle,
  Wrench,
} from 'lucide-react';
import { LoadingSpinner } from '../../components/Logo';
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

  return (
    <StudentLayout
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Student'}`}
      subtitle="Track your campus maintenance requests and submit new issues"
    >
      <div className="space-y-6">
        {/* Hero Action Banner */}
        <div className="bg-gradient-to-r from-[#0F294A] to-[#163A66] rounded-2xl p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
          <div>
            <h2 className="text-lg sm:text-xl font-bold">
              Spot a Campus Maintenance Issue?
            </h2>
            <p className="text-sm text-slate-200 mt-1">
              Submit photos, building location, and live GPS pin for rapid
              resolution.
            </p>
          </div>
          <Link
            to="/student/new-complaint"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0EA5E9] hover:bg-sky-400 text-white text-sm font-semibold shadow-sm shrink-0 transition-colors"
          >
            <PlusCircle className="h-4 w-4" />
            New Complaint
          </Link>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: 'Total Submitted',
              value: total,
              icon: FileText,
              color: 'bg-sky-50 text-sky-600',
            },
            {
              label: 'Pending Review',
              value: pending,
              icon: Clock,
              color: 'bg-orange-50 text-orange-600',
            },
            {
              label: 'In Progress',
              value: inProgress,
              icon: Wrench,
              color: 'bg-indigo-50 text-indigo-600',
            },
            {
              label: 'Resolved',
              value: resolved,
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
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">
                    {card.label}
                  </span>
                  <div
                    className={`h-9 w-9 rounded-xl flex items-center justify-center ${card.color}`}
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

        {/* Recent Complaints */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0F294A]">
                Recent Complaints
              </h3>
              <p className="text-xs text-slate-500">
                Real-time status of your latest campus reports
              </p>
            </div>
            <Link
              to="/student/complaints"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700"
            >
              View All →
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading your complaints..." />
          ) : complaints.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">
                You haven&apos;t submitted any complaints yet.
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click &ldquo;New Complaint&rdquo; whenever you notice an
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
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Complaint ID</th>
                    <th className="px-5 py-3 font-semibold">Issue</th>
                    <th className="px-5 py-3 font-semibold">Location</th>
                    <th className="px-5 py-3 font-semibold">Priority</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {complaints.slice(0, 6).map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0F294A]">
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
                          {c.building}, Floor {c.floor}, Rm {c.roomNumber}
                        </div>
                        {c.location.latitude !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 font-medium mt-0.5">
                            <MapPin className="h-3 w-3" />
                            GPS Attached
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
