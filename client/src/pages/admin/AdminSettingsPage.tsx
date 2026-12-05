import React, { useEffect, useState } from 'react';
import { CheckCircle2, Mail, Save, Server, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import { AdminLayout } from './AdminLayout';

interface HealthInfo {
  ok: boolean;
  service: string;
  emailConfigured: boolean;
  timestamp: string;
}

export function AdminSettingsPage() {
  const { user, refreshProfile } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [health, setHealth] = useState<HealthInfo | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: HealthInfo | null) => {
        if (data) setHealth(data);
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          phone,
          department,
          ...(newPassword ? { currentPassword, newPassword } : {}),
        }),
      });
      await refreshProfile();
      setCurrentPassword('');
      setNewPassword('');
      showToast(
        'Settings Saved',
        'success',
        'Administrator profile updated successfully.'
      );
    } catch (err) {
      showToast(
        'Save Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to update settings.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout
      title="Admin Profile & System Settings"
      subtitle="Manage administrator credentials and monitor CampusCare service integrations"
    >
      <div className="grid lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-2 text-[#0F294A]">
            <ShieldCheck className="h-5 w-5 text-sky-600" />
            <h2 className="text-base font-bold">Administrator Account</h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Administrator Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email (Read-only)
              </label>
              <input
                type="email"
                disabled
                value={user?.email || ''}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Department / Office
              </label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Contact Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-[#0F294A]">
              Update Password (Optional)
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  New Password
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163a66] disabled:opacity-60 text-white text-sm font-semibold"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Administrator Settings'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F294A] flex items-center gap-2">
              <Server className="h-4 w-4 text-sky-600" />
              System & Integration Status
            </h2>

            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <span className="font-semibold text-emerald-900">
                  Backend API & SQLite Database
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {health?.ok ? 'Healthy' : 'Checking...'}
                </span>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                  <Mail className="h-4 w-4 text-sky-600" />
                  SMTP Email Integration
                </span>
                <span
                  className={`font-bold ${
                    health?.emailConfigured
                      ? 'text-emerald-700'
                      : 'text-orange-700'
                  }`}
                >
                  {health?.emailConfigured
                    ? 'Configured'
                    : 'Not Configured (In-App Active)'}
                </span>
              </div>

              <p className="text-[11px] text-slate-500 leading-relaxed">
                To enable outgoing SMTP email notifications, configure{' '}
                <code>SMTP_HOST</code>, <code>SMTP_USER</code>, and{' '}
                <code>SMTP_PASS</code> in your server environment variables.
              </p>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
