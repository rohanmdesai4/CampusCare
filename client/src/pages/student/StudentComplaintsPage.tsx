import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Search } from 'lucide-react';
import { LoadingSpinner } from '../../components/Logo';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { useNotifications } from '../../context/NotificationsContext';
import { apiRequest } from '../../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  type Complaint,
} from '../../types';
import { StudentLayout } from './StudentLayout';

export function StudentComplaintsPage() {
  const { lastLiveEventAt } = useNotifications();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');

  const fetchComplaints = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (status !== 'All') params.set('status', status);
    if (category !== 'All') params.set('category', category);

    try {
      const data = await apiRequest<{ complaints: Complaint[] }>(
        `/api/complaints?${params.toString()}`
      );
      setComplaints(data.complaints);
    } finally {
      setLoading(false);
    }
  }, [search, status, category]);

  useEffect(() => {
    void fetchComplaints();
  }, [fetchComplaints, lastLiveEventAt]);

  return (
    <StudentLayout
      title="My Complaints & History"
      subtitle="Search and track every maintenance ticket you have submitted"
    >
      <div className="space-y-5">
        {/* Filters */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, title, or building..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="All">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="All">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {/* List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {loading ? (
            <LoadingSpinner label="Loading complaints..." />
          ) : complaints.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No complaints match your current filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <Link
                  key={c.id}
                  to={`/student/complaints/${c.id}`}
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
                        {c.location.latitude !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                            <MapPin className="h-3 w-3" />
                            GPS Pin
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-[#0F294A]">
                        {c.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {c.building} · Floor {c.floor} · Room {c.roomNumber} ·
                        Submitted {new Date(c.createdAt).toLocaleString()}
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
    </StudentLayout>
  );
}
