import React, { useCallback, useEffect, useState } from 'react';
import { UserPlus, Wrench } from 'lucide-react';
import { LoadingSpinner } from '../../components/Logo';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import type { MaintenanceStaff } from '../../types';
import { AdminLayout } from './AdminLayout';

export function AdminStaffPage() {
  const { showToast } = useToast();
  const [staff, setStaff] = useState<MaintenanceStaff[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    specialty: 'Electrical',
    employeeCode: '',
  });

  const loadStaff = useCallback(async () => {
    try {
      const data = await apiRequest<{ staff: MaintenanceStaff[] }>(
        '/api/admin/staff'
      );
      setStaff(data.staff);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/api/admin/staff', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      showToast(
        'Staff Member Added',
        'success',
        `${form.name} can now log in via the Staff Portal.`
      );
      setForm({
        name: '',
        email: '',
        password: '',
        phone: '',
        specialty: 'Electrical',
        employeeCode: '',
      });
      await loadStaff();
    } catch (err) {
      showToast(
        'Failed to Add Staff',
        'error',
        err instanceof Error ? err.message : 'Check input values.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <AdminLayout
      title="Maintenance Staff Management"
      subtitle="Provision campus technicians and monitor active ticket workloads"
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Add Staff Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-xs space-y-4 h-fit"
        >
          <h2 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-sky-600" />
            Add Maintenance Staff
          </h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Ramesh Kumar"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Staff Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm((f) => ({ ...f, email: e.target.value }))
              }
              placeholder="ramesh.tech@campuscare.edu"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Specialty
              </label>
              <select
                value={form.specialty}
                onChange={(e) =>
                  setForm((f) => ({ ...f, specialty: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option>Electrical</option>
                <option>Plumbing</option>
                <option>IT & Wi-Fi Networking</option>
                <option>Carpentry & Furniture</option>
                <option>Lab Equipment</option>
                <option>Housekeeping & Cleaning</option>
                <option>General Maintenance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Employee Code
              </label>
              <input
                type="text"
                value={form.employeeCode}
                onChange={(e) =>
                  setForm((f) => ({ ...f, employeeCode: e.target.value }))
                }
                placeholder="Auto-generated"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
                placeholder="+91 98765 00000"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                placeholder="Min 6 chars"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full py-2.5 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 disabled:opacity-60 text-white text-sm font-semibold"
          >
            {creating ? 'Creating Staff Account...' : 'Create Staff Account'}
          </button>
        </form>

        {/* Staff Directory */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-[#0F294A]">
              Registered Maintenance Technicians ({staff.length})
            </h2>
          </div>

          {loading ? (
            <LoadingSpinner label="Loading staff directory..." />
          ) : staff.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No maintenance staff added yet. Use the form on the left to add
              technicians.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {staff.map((s) => (
                <div
                  key={s.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                      <Wrench className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[#0F294A]">
                          {s.name}
                        </p>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {s.employeeCode}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {s.specialty} · {s.email}
                        {s.phone ? ` · ${s.phone}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-semibold border border-sky-200">
                      {s.activeWorkload} Active Tasks
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
