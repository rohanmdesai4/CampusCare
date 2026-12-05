import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckSquare,
  ImagePlus,
  Send,
  Trash2,
} from 'lucide-react';
import { ComplaintTimeline } from '../../components/ComplaintTimeline';
import { ConfirmModal } from '../../components/ConfirmModal';
import { LocationViewerMap } from '../../components/LocationMap';
import { DetailSkeleton } from '../../components/Skeleton';
import { PriorityBadge, StatusBadge } from '../../components/StatusBadge';
import { VisualProgressTracker } from '../../components/VisualProgressTracker';
import { useNotifications } from '../../context/NotificationsContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import type { Complaint } from '../../types';
import { StaffLayout } from './StaffLayout';

export function StaffComplaintDetailPage() {
  const { id } = useParams();
  const { lastLiveEventAt } = useNotifications();
  const { showToast } = useToast();

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [loading, setLoading] = useState(true);
  const [remarks, setRemarks] = useState('');
  const [markReadyForReview, setMarkReadyForReview] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [confirmCompleteOpen, setConfirmCompleteOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    if (!id) return;
    try {
      const data = await apiRequest<{ complaint: Complaint }>(
        `/api/complaints/${id}`
      );
      setComplaint(data.complaint);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail, lastLiveEventAt]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (files.length + selected.length > 5) {
      showToast('Limit Reached', 'warning', 'Maximum 5 completion photos.');
      return;
    }
    const valid: File[] = [];
    const urls: string[] = [];
    for (const f of selected) {
      if (f.type.startsWith('image/') && f.size <= 5 * 1024 * 1024) {
        valid.push(f);
        urls.push(URL.createObjectURL(f));
      }
    }
    setFiles((p) => [...p, ...valid]);
    setPreviews((p) => [...p, ...urls]);
  };

  const removeFile = (idx: number) => {
    URL.revokeObjectURL(previews[idx]);
    setFiles((p) => p.filter((_, i) => i !== idx));
    setPreviews((p) => p.filter((_, i) => i !== idx));
  };

  const performSubmitUpdate = async () => {
    if (!id) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('remarks', remarks);
      formData.append('markReadyForReview', String(markReadyForReview));
      for (const file of files) {
        formData.append('images', file);
      }

      const data = await apiRequest<{ complaint: Complaint }>(
        `/api/complaints/${id}/staff-update`,
        {
          method: 'POST',
          body: formData,
        }
      );

      setComplaint(data.complaint);
      setRemarks('');
      setMarkReadyForReview(false);
      previews.forEach((u) => URL.revokeObjectURL(u));
      setFiles([]);
      setPreviews([]);
      setConfirmCompleteOpen(false);

      showToast(
        markReadyForReview ? 'Submitted for Admin Review' : 'Progress Logged',
        'success',
        'Student and administrators have been notified.'
      );
    } catch (err) {
      showToast(
        'Update Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to save progress.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (markReadyForReview) {
      setConfirmCompleteOpen(true);
      return;
    }
    void performSubmitUpdate();
  };

  return (
    <StaffLayout
      title={complaint ? `Work Order ${complaint.complaintCode}` : 'Task Detail'}
      subtitle="Inspect complaint location map, submit work remarks, and upload completion photos"
    >
      <div className="space-y-6">
        <Link
          to="/staff"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-[#0F294A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Assigned Tasks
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

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="font-semibold text-sky-700">
                      {complaint.category}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {complaint.building}, Floor {complaint.floor}, Room{' '}
                      {complaint.roomNumber}
                    </span>
                  </div>

                  {complaint.assignment?.notes && (
                    <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-[#0F294A]">
                      <span className="font-bold">Admin Assignment Note: </span>
                      {complaint.assignment.notes}
                    </div>
                  )}

                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {complaint.description}
                  </p>

                  {complaint.images.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-700 mb-2">
                        Student Issue Photos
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
                              alt="Reported issue"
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
                    Issue Location Map
                  </h3>
                  <LocationViewerMap
                    location={complaint.location}
                    label={`${complaint.complaintCode} · ${complaint.building}`}
                  />
                </div>
              </div>

              <div className="lg:col-span-5 space-y-6">
                <form
                  onSubmit={handleSubmitUpdate}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4"
                >
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Update Work Progress
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Work Completion Notes *
                    </label>
                    <textarea
                      rows={3}
                      required
                      minLength={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Describe inspection findings, parts replaced, or repair completion..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Upload Completion Photos (Optional)
                    </label>
                    <label className="flex items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 hover:border-sky-500 bg-slate-50 p-4 cursor-pointer text-xs font-semibold text-[#0F294A]">
                      <ImagePlus className="h-4 w-4 text-sky-600" />
                      Attach Repair Photos
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleFileChange}
                        className="hidden"
                      />
                    </label>

                    {previews.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 mt-3">
                        {previews.map((src, idx) => (
                          <div
                            key={src}
                            className="relative h-20 rounded-lg overflow-hidden border border-slate-200"
                          >
                            <img
                              src={src}
                              alt="Completion preview"
                              className="h-full w-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => removeFile(idx)}
                              aria-label="Remove completion photo"
                              className="absolute top-1 right-1 p-1 rounded bg-red-600 text-white"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markReadyForReview}
                      onChange={(e) => setMarkReadyForReview(e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span className="text-xs font-semibold text-emerald-900 inline-flex items-center gap-1.5">
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                      Mark as Resolved for Admin Review
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-semibold"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {submitting ? 'Submitting Update...' : 'Submit Work Update'}
                  </button>
                </form>

                <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs space-y-4">
                  <h3 className="text-sm font-bold text-[#0F294A]">
                    Work & Status Timeline
                  </h3>
                  <ComplaintTimeline updates={complaint.updates || []} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmCompleteOpen}
        title="Submit Work as Completed?"
        message={`This will mark ${complaint?.complaintCode || 'this task'} as Completed for Admin Review and notify the student and administrators.`}
        confirmLabel="Yes, Submit Completion"
        loading={submitting}
        onConfirm={() => void performSubmitUpdate()}
        onCancel={() => setConfirmCompleteOpen(false)}
      />
    </StaffLayout>
  );
}
