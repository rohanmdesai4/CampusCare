import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, UserCheck } from 'lucide-react';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { LocationViewerMap } from '../../components/LocationMap';
import { DetailSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { VisualProgressTracker } from '../../components/VisualProgressTracker';
import { useNotifications } from '../../context/NotificationsContext';
import { apiRequest } from '../../lib/api';
import type { Complaint } from '../../types';
import { StudentLayout } from './StudentLayout';

export function StudentComplaintDetailPage() {
  const { id } = useParams();
  const { lastLiveEventAt } = useNotifications();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const data = await apiRequest<{ complaint: Complaint }>(
        `/api/complaints/${id}`
      );
      setComplaint(data.complaint);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load complaint.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, lastLiveEventAt]);

  return (
    <StudentLayout
      title={complaint ? complaint.complaintCode : 'Complaint Details'}
      subtitle="Live 5-stage complaint tracking, location map, and resolution updates"
    >
      <div className="space-y-6">
        <Link
          to="/student/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F294A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Complaints
        </Link>

        {loading ? (
          <DetailSkeleton />
        ) : error || !complaint ? (
          <div className="bg-white rounded-2xl p-8 border border-red-200 text-sm text-red-700">
            {error || 'Complaint not found.'}
          </div>
        ) : (
          <div className="space-y-6">
            <VisualProgressTracker complaint={complaint} />

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-[#0F294A]">
                      {complaint.complaintCode}
                    </span>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={complaint.priority} />
                      <StatusBadge status={complaint.status} />
                    </div>
                  </div>

                  <h2 className="text-xl font-extrabold text-[#0F294A]">
                    {complaint.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="font-semibold text-sky-700">
                      Category: {complaint.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {complaint.building}, Floor {complaint.floor}, Room{' '}
                      {complaint.roomNumber}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {complaint.description}
                  </p>

                  {complaint.images.length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-slate-700 mb-2">
                        Submitted Photos
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {complaint.images.map((src) => (
                          <a
                            key={src}
                            href={src}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block h-32 rounded-xl overflow-hidden border border-slate-200"
                          >
                            <img
                              src={src}
                              alt="Complaint evidence"
                              loading="lazy"
                              className="h-full w-full object-cover hover:scale-105 transition-transform"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {complaint.completionImages.length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-emerald-700 mb-2">
                        Completion Photos (Maintenance Team)
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {complaint.completionImages.map((src) => (
                          <a
                            key={src}
                            href={src}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block h-32 rounded-xl overflow-hidden border border-emerald-200"
                          >
                            <img
                              src={src}
                              alt="Completion evidence"
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Location Map */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Reported Location Map
                  </h3>
                  <LocationViewerMap
                    location={complaint.location}
                    label={`${complaint.complaintCode} · ${complaint.building}`}
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                {/* Remarks & Assignment */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Resolution & Assignment Details
                  </h3>

                  {complaint.assignment ? (
                    <div className="p-3.5 rounded-xl bg-sky-50/70 border border-sky-200 text-xs space-y-1">
                      <p className="font-bold text-[#0F294A] flex items-center gap-1.5">
                        <UserCheck className="h-4 w-4 text-sky-600" />
                        Assigned to {complaint.assignment.staffName}
                      </p>
                      <p className="text-slate-600">
                        Specialty: {complaint.assignment.specialty} (
                        {complaint.assignment.employeeCode})
                      </p>
                      <p className="text-slate-600">
                        Work State: {complaint.assignment.status}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Not yet assigned to a maintenance technician.
                    </p>
                  )}

                  <div>
                    <p className="text-xs font-semibold text-slate-600">
                      Admin Remarks
                    </p>
                    <p className="text-sm text-slate-800 mt-1">
                      {complaint.adminRemarks ||
                        'No admin remarks posted yet.'}
                    </p>
                  </div>

                  {complaint.resolutionNotes && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <p className="text-xs font-semibold text-emerald-800">
                        Resolution Notes
                      </p>
                      <p className="text-xs text-emerald-900 mt-1">
                        {complaint.resolutionNotes}
                      </p>
                    </div>
                  )}
                </div>

                {/* History */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Complaint History Timeline
                  </h3>
                  <ComplaintTimeline updates={complaint.updates || []} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
