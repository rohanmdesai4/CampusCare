import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useNotifications } from '../../context/NotificationsContext';
import { apiRequest } from '../../lib/api';
import type { AdminStats } from '../../types';
import { AdminLayout } from './AdminLayout';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#EA580C',
  'In Progress': '#0EA5E9',
  Resolved: '#16A34A',
  Rejected: '#DC2626',
};

export function AdminDashboardPage() {
  const { lastLiveEventAt } = useNotifications();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStats = useCallback(async () => {
    try {
      const data = await apiRequest<AdminStats>('/api/admin/stats');
      setStats(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats, lastLiveEventAt]);

  return (
    <AdminLayout
      title="Administrator Analytics Dashboard"
      subtitle="Campus-wide overview of students, complaints, maintenance staff, and resolution trends"
    >
      {loading || !stats ? (
        <DashboardSkeleton cards={5} />
      ) : (
        <div className="space-y-6">
          {/* 5 Required KPI Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {[
              {
                label: 'Total Students',
                value: stats.kpis.totalStudents,
                icon: GraduationCap,
                color: 'bg-indigo-50 text-indigo-600',
              },
              {
                label: 'Total Complaints',
                value: stats.kpis.totalComplaints,
                icon: FileSpreadsheet,
                color: 'bg-[#0F294A] text-sky-300',
              },
              {
                label: 'Pending Complaints',
                value: stats.kpis.pendingComplaints,
                icon: Clock,
                color: 'bg-orange-50 text-orange-600',
              },
              {
                label: 'Resolved Complaints',
                value: stats.kpis.resolvedComplaints,
                icon: CheckCircle2,
                color: 'bg-emerald-50 text-emerald-600',
              },
              {
                label: 'Active Staff',
                value: stats.kpis.activeStaff,
                icon: Wrench,
                color: 'bg-sky-50 text-sky-600',
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs hover:shadow-sm transition-shadow"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500">
                      {kpi.label}
                    </span>
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${kpi.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <p className="text-2xl sm:text-3xl font-extrabold text-[#0F294A] mt-3">
                    {kpi.value}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Resolution KPI Summary Bar */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-6">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  In Progress
                </p>
                <p className="text-2xl font-extrabold text-sky-600">
                  {stats.kpis.inProgressComplaints}
                </p>
              </div>
              <div className="h-8 w-px bg-slate-200 hidden sm:block" />
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  High Priority Open
                </p>
                <p className="text-2xl font-extrabold text-red-600">
                  {stats.kpis.highPriorityComplaints}
                </p>
              </div>
              <div className="h-8 w-px bg-slate-200 hidden sm:block" />
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Overall Resolution Rate
                </p>
                <p className="text-2xl font-extrabold text-emerald-600">
                  {stats.kpis.resolutionRate}%
                </p>
              </div>
              <div className="h-8 w-px bg-slate-200 hidden sm:block" />
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Avg Resolution Time
                </p>
                <p className="text-2xl font-extrabold text-[#0F294A]">
                  {stats.kpis.avgResolutionHours} hrs
                </p>
              </div>
            </div>
            <Link
              to="/admin/complaints"
              className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163a66] text-white text-xs font-semibold transition-colors"
            >
              Manage All Complaints →
            </Link>
          </div>

          {/* 4 Interactive Charts */}
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F294A] mb-1">
                Complaints by Category
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Distribution across campus issue categories
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.byCategory}
                    margin={{ top: 10, right: 10, left: -16, bottom: 36 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="category"
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#475569' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="count"
                      name="Total Complaints"
                      fill="#0F294A"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F294A] mb-1">
                Complaints by Status
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Current workflow breakdown
              </p>
              <div className="h-72">
                {stats.kpis.totalComplaints === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No complaints recorded yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.byStatus}
                        dataKey="count"
                        nameKey="status"
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={94}
                        paddingAngle={3}
                      >
                        {stats.byStatus.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || '#64748B'}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F294A] mb-1">
                Monthly Complaint Trends
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Submitted vs. Resolved volume by month
              </p>
              <div className="h-72">
                {stats.monthlyTrends.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Monthly trend data will appear once complaints are created.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={stats.monthlyTrends}
                      margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#475569' }}
                      />
                      <Tooltip />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="submitted"
                        name="Submitted"
                        stroke="#0EA5E9"
                        fill="#BAE6FD"
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        name="Resolved"
                        stroke="#16A34A"
                        fill="#BBF7D0"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <h3 className="text-sm font-bold text-[#0F294A] mb-1">
                Resolution Statistics by Category
              </h3>
              <p className="text-xs text-slate-500 mb-4">
                Resolution rate (%) compared across categories
              </p>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={stats.byCategory}
                    margin={{ top: 10, right: 10, left: -16, bottom: 36 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="category"
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      tick={{ fontSize: 10, fill: '#475569' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#475569' }}
                    />
                    <Tooltip />
                    <Bar
                      dataKey="resolutionRate"
                      name="Resolution Rate (%)"
                      fill="#16A34A"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Recent Complaint Submissions */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0F294A]">
                  Recent Complaint Submissions
                </h3>
                <p className="text-xs text-slate-500">
                  Latest tickets requiring triage or dispatch
                </p>
              </div>
              <Link
                to="/admin/complaints"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                View All →
              </Link>
            </div>

            {stats.recentComplaints.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No complaints have been submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {stats.recentComplaints.map((r) => (
                  <Link
                    key={r.id}
                    to={`/admin/complaints/${r.id}`}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0F294A]">
                          {r.complaintCode}
                        </span>
                        <span className="text-xs text-sky-700 font-semibold">
                          {r.category}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-slate-900 mt-0.5">
                        {r.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        {r.studentName} · {r.building} ·{' '}
                        {new Date(r.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PriorityBadge priority={r.priority} />
                      <StatusBadge status={r.status} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
