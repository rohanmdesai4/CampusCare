import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ImagePlus, Send, Trash2 } from 'lucide-react';
import {
  LocationPickerMap,
  type PickedLocationValue,
} from '../../components/LocationMap';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  type Complaint,
  type ComplaintCategory,
  type ComplaintPriority,
} from '../../types';
import { StudentLayout } from './StudentLayout';

export function SubmitComplaintPage() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Electrical');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [location, setLocation] = useState<PickedLocationValue>({
    latitude: null,
    longitude: null,
    accuracy: null,
    timestamp: null,
    source: 'none',
    note: '',
    confirmed: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    if (files.length + selected.length > 5) {
      showToast('Upload Limit', 'warning', 'You can attach up to 5 images.');
      return;
    }

    const validFiles: File[] = [];
    const newPreviews: string[] = [];
    for (const file of selected) {
      if (!file.type.startsWith('image/')) {
        showToast(
          'Invalid File',
          'error',
          `${file.name} is not a supported image.`
        );
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        showToast(
          'File Too Large',
          'error',
          `${file.name} exceeds the 5 MB image limit.`
        );
        continue;
      }
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    setFiles((prev) => [...prev, ...validFiles]);
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (idx: number) => {
    URL.revokeObjectURL(previews[idx]);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setPreviews((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('category', category);
      formData.append('priority', priority);
      formData.append('building', building);
      formData.append('floor', floor);
      formData.append('roomNumber', roomNumber);
      formData.append('description', description);

      if (location.latitude !== null && location.longitude !== null) {
        formData.append('latitude', String(location.latitude));
        formData.append('longitude', String(location.longitude));
        if (location.accuracy !== null) {
          formData.append('gpsAccuracy', String(location.accuracy));
        }
        if (location.timestamp) {
          formData.append('locationTimestamp', location.timestamp);
        }
        formData.append('locationSource', location.source);
      } else if (location.note.trim()) {
        formData.append('locationSource', 'manual');
      }

      if (location.note.trim()) {
        formData.append('locationNote', location.note.trim());
      }

      for (const file of files) {
        formData.append('images', file);
      }

      const data = await apiRequest<{ complaint: Complaint }>(
        '/api/complaints',
        {
          method: 'POST',
          body: formData,
        }
      );

      showToast(
        `Complaint ${data.complaint.complaintCode} Registered!`,
        'success',
        'Administrators have been notified.'
      );
      navigate(`/student/complaints/${data.complaint.id}`);
    } catch (err) {
      showToast(
        'Submission Failed',
        'error',
        err instanceof Error ? err.message : 'Please check your input.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout
      title="Submit New Complaint"
      subtitle="Provide issue details, upload photos, and optionally detect your GPS location"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 sm:p-8 space-y-6"
      >
        <div className="grid sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Complaint Title *
            </label>
            <input
              type="text"
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Flickering ceiling lights and sparking switchboard"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Complaint Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Priority Level *
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Building / Floor / Room */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Building / Block *
            </label>
            <input
              type="text"
              required
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              placeholder="e.g., Academic Block B"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Floor *
            </label>
            <input
              type="text"
              required
              value={floor}
              onChange={(e) => setFloor(e.target.value)}
              placeholder="e.g., 2nd Floor"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Room / Area Number *
            </label>
            <input
              type="text"
              required
              value={roomNumber}
              onChange={(e) => setRoomNumber(e.target.value)}
              placeholder="e.g., Room 204 / Lab 3"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Detailed Description *
          </label>
          <textarea
            rows={4}
            required
            minLength={10}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe what happened, how long it has persisted, and any safety hazards..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        {/* Live GPS Location & Leaflet Map */}
        <LocationPickerMap value={location} onChange={setLocation} />

        {/* Multiple Image Upload */}
        <div className="space-y-3">
          <label className="block text-xs font-semibold text-slate-700">
            Attach Photos (up to 5 images, max 5 MB each)
          </label>
          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 hover:border-sky-500 bg-slate-50/70 p-6 cursor-pointer transition-colors">
            <ImagePlus className="h-7 w-7 text-sky-600 mb-2" />
            <span className="text-xs font-semibold text-[#0F294A]">
              Click to upload complaint photos
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5">
              PNG, JPG, WEBP, GIF supported
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
          </label>

          {previews.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
              {previews.map((src, idx) => (
                <div
                  key={src}
                  className="relative group rounded-xl overflow-hidden border border-slate-200 h-28 bg-slate-100"
                >
                  <img
                    src={src}
                    alt={`Preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-600 text-white opacity-90 hover:opacity-100 shadow"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition-all"
          >
            <Send className="h-4 w-4" />
            {submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </StudentLayout>
  );
}
