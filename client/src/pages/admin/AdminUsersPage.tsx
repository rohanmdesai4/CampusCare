import { useCallback, useEffect, useState } from 'react';
import { ConfirmModal } from '../../components/ConfirmModal';
import { TableSkeleton } from '../../components/Skeleton';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { apiRequest } from '../../lib/api';
import type { User, UserRole } from '../../types';
import { AdminLayout } from './AdminLayout';

type PendingAction =
  | { kind: 'toggle'; user: User }
  | { kind: 'role'; user: User; nextRole: UserRole }
  | null;

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [roleFilter, setRoleFilter] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [processing, setProcessing] = useState(false);

  const loadUsers = useCallback(async () => {
    try {
      const qs = roleFilter !== 'All' ? `?role=${roleFilter}` : '';
      const data = await apiRequest<{ users: User[] }>(`/api/admin/users${qs}`);
      setUsers(data.users);
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const executeConfirmed = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    try {
      if (pendingAction.kind === 'toggle') {
        const target = pendingAction.user;
        await apiRequest(`/api/admin/users/${target.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !target.isActive }),
        });
        showToast(
          target.isActive ? 'Account Deactivated' : 'Account Activated',
          'success',
          `${target.name} updated.`
        );
      } else {
        const { user: target, nextRole } = pendingAction;
        await apiRequest(`/api/admin/users/${target.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ role: nextRole }),
        });
        showToast(
          'Role Updated',
          'success',
          `${target.name} is now ${nextRole}.`
        );
      }
      setPendingAction(null);
      await loadUsers();
    } catch (err) {
      showToast(
        'Update Failed',
        'error',
        err instanceof Error ? err.message : 'Unable to update account.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AdminLayout
      title="Student & User Account Management"
      subtitle="View registered students, manage access status, and control user roles"
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            {['All', 'student', 'staff', 'admin'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                  roleFilter === r
                    ? 'bg-[#0F294A] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 font-medium">
            Showing {users.length} accounts
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {loading ? (
            <TableSkeleton rows={5} />
          ) : users.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No accounts found for this role filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3 font-semibold">User</th>
                    <th className="px-5 py-3 font-semibold">ID / Dept</th>
                    <th className="px-5 py-3 font-semibold">Role</th>
                    <th className="px-5 py-3 font-semibold">Complaints</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{u.name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        <p>{u.studentId || '—'}</p>
                        <p className="text-slate-400">{u.department || '—'}</p>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          disabled={u.id === currentUser?.id}
                          value={u.role}
                          aria-label={`Change role for ${u.name}`}
                          onChange={(e) =>
                            setPendingAction({
                              kind: 'role',
                              user: u,
                              nextRole: e.target.value as UserRole,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs bg-white disabled:opacity-60"
                        >
                          <option value="student">student</option>
                          <option value="staff">staff</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-xs font-semibold text-slate-700">
                        {u.complaintCount ?? 0}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                            u.isActive
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-red-50 text-red-700 border-red-200'
                          }`}
                        >
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={u.id === currentUser?.id}
                          onClick={() =>
                            setPendingAction({ kind: 'toggle', user: u })
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-40 text-xs font-semibold text-slate-700"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        open={Boolean(pendingAction)}
        title={
          pendingAction?.kind === 'role'
            ? 'Change User Role?'
            : pendingAction?.user.isActive
              ? 'Deactivate User Account?'
              : 'Activate User Account?'
        }
        message={
          pendingAction?.kind === 'role'
            ? `Change ${pendingAction.user.name}'s role from ${pendingAction.user.role} to ${pendingAction.nextRole}?`
            : pendingAction
              ? `Are you sure you want to ${
                  pendingAction.user.isActive ? 'deactivate' : 'activate'
                } ${pendingAction.user.name} (${pendingAction.user.email})?`
              : ''
        }
        confirmLabel="Confirm Change"
        variant={
          pendingAction?.kind === 'toggle' && pendingAction.user.isActive
            ? 'danger'
            : 'primary'
        }
        loading={processing}
        onConfirm={() => void executeConfirmed()}
        onCancel={() => setPendingAction(null)}
      />
    </AdminLayout>
  );
}
