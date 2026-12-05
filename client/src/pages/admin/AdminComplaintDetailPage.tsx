import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Building2, CheckCircle, UserPlus } from 'lucide-react';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { ConfirmModal } from '../../components/ConfirmModal';
import { LocationViewerMap } from '../../components/LocationMap';
import { DetailSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { VisualProgressTracker } from '../../components/VisualProgressTracker';
import { useNotifications } from '../../context/NotificationsContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import {
  COMPLAINT_STATUSES,
  type Complaint,
  type ComplaintStatus,
  type MaintenanceStaff,
} from '../../types';
import { AdminLayout } from './AdminLayout';

export function AdminComplaintDetailPage() {
  const { id } = useParams();
  const { lastLiveEventAt } = useNotifications();
  const { showToast } = useToast();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [staffList, setStaffList] = useState<MaintenanceStaff[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [assigning, setAssigning] = useState(false);

  const [status, setStatus] = useState<ComplaintStatus>('Pending');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [confirmRejectOpen, setConfirmRejectOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    try {
      const [cData, sData] = await Promise.all([
        apiRequest<{ complaint: Complaint }>(`/api/complaints/${id}`),
        apiRequest<{ staff: MaintenanceStaff[] }>('/api/admin/staff'),
      ]);
      setComplaint(cData.complaint);
      setStatus(cData.complaint.status);
      setAdminRemarks(cData.complaint.adminRemarks || '');
      setResolutionNotes(cData.complaint.resolutionNotes || '');
      setStaffList(sData.staff);
      if (cData.complaint.assignment?.staffId) {
        setSelectedStaffId(String(cData.complaint.assignment.staffId));
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData, lastLiveEventAt]);

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !selectedStaffId) return;
    setAssigning(true);
    try {
      const data = await apiRequest<{ complaint: Complaint }>(
        `/api/complaints/${id}/assign`,
        {
          method: 'POST',
          body: JSON.stringify({
            staffId: Number(selectedStaffId),
            notes: assignNotes,
          }),
        }
      );
      setComplaint(data.complaint);
      setStatus(data.complaint.status);
      setAssignNotes('');
      showToast(
        'Staff Assigned',
        'success',
        'Maintenance technician and student have been notified.'
      );
    } catch (err) {
      showToast(
        'Assignment Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to assign staff.'
      );
    } finally {
      setAssigning(false);
    }
  };

  const performStatusUpdate = async () => {
    if (!id) return;
    setUpdatingStatus(true);
    try {
      const data = await apiRequest<{ complaint: Complaint }>(
        `/api/complaints/${id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status,
            adminRemarks,
            resolutionNotes,
          }),
        }
      );
      setComplaint(data.complaint);
      setConfirmRejectOpen(false);
      showToast(
        'Status Updated',
        'success',
        `Complaint marked as ${data.complaint.status}.`
      );
    } catch (err) {
      showToast(
        'Update Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to update status.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'Rejected' && complaint?.status !== 'Rejected') {
      setConfirmRejectOpen(true);
      return;
    }
    void performStatusUpdate();
  };

  return (
    <AdminLayout
      title={complaint ? `Manage ${complaint.complaintCode}` : 'Complaint Detail'}
      subtitle="Inspect evidence, view GPS map pin, assign staff, and update status"
    >
      <div className="space-y-6">
        <Link
          to="/admin/complaints"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F294A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Complaints
        </Link>

        {loading || !complaint ? (
          <DetailSkeleton />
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

                  <div className="grid sm:grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                    <div>
                      <p className="text-slate-500">Reported By</p>
                      <p className="font-bold text-[#0F294A]">
                        {complaint.student.name}
                      </p>
                      <p className="text-slate-600">
                        {complaint.student.studentId || 'No Roll ID'} ·{' '}
                        {complaint.student.email}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Campus Location</p>
                      <p className="font-bold text-[#0F294A] inline-flex items-center gap-1">
                        <Building2 className="h-3.5 w-3.5 text-sky-600" />
                        {complaint.building}, Floor {complaint.floor}, Room{' '}
                        {complaint.roomNumber}
                      </p>
                      <p className="text-slate-600">
                        Category: {complaint.category}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {complaint.description}
                  </p>

                  {complaint.images.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-2">
                        Uploaded Complaint Images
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
                              alt="Complaint upload"
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {complaint.completionImages.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 mb-2">
                        Staff Completion Images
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
                              alt="Completion upload"
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-3">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Complaint GPS Location & OpenStreetMap
                  </h3>
                  <LocationViewerMap
                    location={complaint.location}
                    label={`${complaint.complaintCode} · ${complaint.building}`}
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <form
                  onSubmit={handleAssign}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
                >
                  <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
                    <UserPlus className="h-4 w-4 text-sky-600" />
                    Assign Maintenance Staff
                  </h3>

                  {staffList.length === 0 ? (
                    <p className="text-xs text-orange-700 bg-orange-50 border border-orange-200 rounded-xl p-3">
                      No maintenance staff accounts exist yet.{' '}
                      <Link
                        to="/admin/staff"
                        className="font-bold underline text-[#0F294A]"
                      >
                        Add Maintenance Staff
                      </Link>{' '}
                      first to assign tickets.
                    </p>
                  ) : (
                    <>
                      <select
                        required
                        value={selectedStaffId}
                        onChange={(e) => setSelectedStaffId(e.target.value)}
                        aria-label="Select maintenance technician"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      >
                        <option value="">Select technician...</option>
                        {staffList.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} — {s.specialty} ({s.activeWorkload} active)
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={assignNotes}
                        onChange={(e) => setAssignNotes(e.target.value)}
                        placeholder="Assignment instructions for technician..."
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                      />
                      <button
                        type="submit"
                        disabled={assigning || !selectedStaffId}
                        className="w-full py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163a66] disabled:opacity-60 text-white text-xs font-semibold"
                      >
                        {assigning ? 'Assigning...' : 'Assign Staff Member'}
                      </button>
                    </>
                  )}
                </form>

                <form
                  onSubmit={handleStatusSubmit}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
                >
                  <h3 className="text-sm font-bold text-[#0F294A] flex items-center gap-2">
                    <CheckCircle className="h-4 w-4 text-emerald-600" />
                    Update Status & Remarks
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Complaint Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) =>
                        setStatus(e.target.value as ComplaintStatus)
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      {COMPLAINT_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Admin Remarks (Visible to Student)
                    </label>
                    <textarea
                      rows={3}
                      value={adminRemarks}
                      onChange={(e) => setAdminRemarks(e.target.value)}
                      placeholder="Add official update or verification remarks..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Resolution Summary Notes
                    </label>
                    <textarea
                      rows={2}
                      value={resolutionNotes}
                      onChange={(e) => setResolutionNotes(e.target.value)}
                      placeholder="Optional final resolution summary..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={updatingStatus}
                    className="w-full py-2.5 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    {updatingStatus ? 'Saving Update...' : 'Save Status & Notify'}
                  </button>
                </form>

                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Complaint Audit History
                  </h3>
                  <ComplaintTimeline updates={complaint.updates || []} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmRejectOpen}
        title="Reject Complaint?"
        message={`Are you sure you want to mark ${complaint?.complaintCode || 'this complaint'} as Rejected? The student will be notified immediately.`}
        confirmLabel="Yes, Reject Complaint"
        variant="danger"
        loading={updatingStatus}
        onConfirm={() => void performStatusUpdate()}
        onCancel={() => setConfirmRejectOpen(false)}
      />
    </AdminLayout>
  );
}
