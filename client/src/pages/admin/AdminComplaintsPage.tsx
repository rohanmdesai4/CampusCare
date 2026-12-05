import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Download, MapPin, Search } from 'lucide-react';
import { TableSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useNotifications } from '../../context/NotificationsContext';
import { useToast } from '../../context/ToastContext';
import { apiDownloadCsv, apiRequest } from '../../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  type Complaint,
} from '../../types';
import { AdminLayout } from './AdminLayout';

const PRIORITY_RANK: Record<string, number> = {
  Urgent: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

export function AdminComplaintsPage() {
  const { lastLiveEventAt } = useNotifications();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [priority, setPriority] = useState('All');
  const [status, setStatus] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<
    'newest' | 'oldest' | 'priority' | 'status'
  >('newest');

  const buildQueryString = useCallback(() => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category !== 'All') params.set('category', category);
    if (priority !== 'All') params.set('priority', priority);
    if (status !== 'All') params.set('status', status);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    return params.toString();
  }, [search, category, priority, status, dateFrom, dateTo]);

  const loadComplaints = useCallback(async () => {
    try {
      const qs = buildQueryString();
      const data = await apiRequest<{ complaints: Complaint[] }>(
        `/api/complaints${qs ? `?${qs}` : ''}`
      );
      setComplaints(data.complaints);
    } finally {
      setLoading(false);
    }
  }, [buildQueryString]);

  useEffect(() => {
    void loadComplaints();
  }, [loadComplaints, lastLiveEventAt]);

  const sortedComplaints = useMemo(() => {
    const copy = [...complaints];
    if (sortBy === 'oldest') {
      copy.sort((a, b) => a.id - b.id);
    } else if (sortBy === 'priority') {
      copy.sort(
        (a, b) =>
          (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0)
      );
    } else if (sortBy === 'status') {
      copy.sort((a, b) => a.status.localeCompare(b.status));
    } else {
      copy.sort((a, b) => b.id - a.id);
    }
    return copy;
  }, [complaints, sortBy]);

  const handleExportCsv = async () => {
    try {
      const qs = buildQueryString();
      await apiDownloadCsv(
        `/api/complaints/export/csv${qs ? `?${qs}` : ''}`,
        `campuscare-complaints-${new Date().toISOString().slice(0, 10)}.csv`
      );
      showToast('Report Exported', 'success', 'CSV complaint report downloaded.');
    } catch (err) {
      showToast(
        'Export Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to export CSV.'
      );
    }
  };

  return (
    <AdminLayout
      title="All Campus Complaints"
      subtitle="Search, filter, sort, assign maintenance staff, inspect GPS pins, and export reports"
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Complaint ID, student name, student ID, title, or building..."
                aria-label="Search complaints"
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs">
                <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as
                        | 'newest'
                        | 'oldest'
                        | 'priority'
                        | 'status'
                    )
                  }
                  aria-label="Sort complaints"
                  className="bg-transparent font-semibold text-slate-700 focus:outline-none"
                >
                  <option value="newest">Sort: Newest First</option>
                  <option value="oldest">Sort: Oldest First</option>
                  <option value="priority">Sort: Priority High → Low</option>
                  <option value="status">Sort: Status</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#163a66] text-white text-xs font-semibold shrink-0 transition-colors"
              >
                <Download className="h-4 w-4 text-sky-300" />
                Export CSV Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="All">All Categories</option>
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value)}
              aria-label="Filter by priority"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="All">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              aria-label="Filter by status"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              <option value="All">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="From date"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="To date"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Results */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <TableSkeleton rows={6} />
          ) : sortedComplaints.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No complaints found matching your filters.
            </div>
          ) : (
            <>
              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {sortedComplaints.map((c) => (
                  <div key={c.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F294A]">
                        {c.complaintCode}
                      </span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="text-sm font-bold text-slate-900">
                      {c.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {c.student.name} · {c.building}, Floor {c.floor}, Room{' '}
                      {c.roomNumber}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <PriorityBadge priority={c.priority} />
                      <Link
                        to={`/admin/complaints/${c.id}`}
                        className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 text-xs font-semibold"
                      >
                        Manage →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                    <tr>
                      <th className="px-5 py-3 font-semibold">ID</th>
                      <th className="px-5 py-3 font-semibold">Complaint</th>
                      <th className="px-5 py-3 font-semibold">Student</th>
                      <th className="px-5 py-3 font-semibold">Location</th>
                      <th className="px-5 py-3 font-semibold">
                        Assigned Staff
                      </th>
                      <th className="px-5 py-3 font-semibold">Priority</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 font-semibold text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedComplaints.map((c) => (
                      <tr
                        key={c.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#0F294A] whitespace-nowrap">
                          {c.complaintCode}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900 line-clamp-1">
                            {c.title}
                          </p>
                          <p className="text-xs text-slate-500">{c.category}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs">
                          <p className="font-semibold text-slate-800">
                            {c.student.name}
                          </p>
                          <p className="text-slate-500">
                            {c.student.studentId || c.student.email}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          <div>
                            {c.building}, Floor {c.floor}, Room {c.roomNumber}
                          </div>
                          {c.location.latitude !== null && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-sky-600 font-medium">
                              <MapPin className="h-3 w-3" />
                              GPS Pin
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-700">
                          {c.assignment?.staffName || (
                            <span className="text-slate-400">Unassigned</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <PriorityBadge priority={c.priority} />
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={c.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to={`/admin/complaints/${c.id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold"
                          >
                            Manage
                          </Link>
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
    </AdminLayout>
  );
}
