import { Router, type Response } from 'express';
import {
  hashPassword,
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from '../auth.js';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_STATUSES,
  USER_ROLES,
} from '../constants.js';
import { getDb } from '../db.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('admin'));

/**
 * GET /api/admin/stats
 * Returns KPI metrics and Recharts-ready datasets computed from real DB rows.
 */
adminRouter.get('/stats', (_req: AuthenticatedRequest, res: Response) => {
  const db = getDb();

  const summary = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN priority IN ('High', 'Urgent') AND status NOT IN ('Resolved', 'Rejected') THEN 1 ELSE 0 END) AS high_priority
       FROM complaints`
    )
    .get() as {
    total: number;
    pending: number | null;
    in_progress: number | null;
    resolved: number | null;
    rejected: number | null;
    high_priority: number | null;
  };

  const categoryRows = db
    .prepare(
      `SELECT
        category,
        COUNT(*) AS count,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_count,
        AVG(
          CASE WHEN status = 'Resolved' AND resolved_at IS NOT NULL
          THEN (julianday(resolved_at) - julianday(created_at)) * 24.0
          ELSE NULL END
        ) AS avg_resolution_hours
       FROM complaints
       GROUP BY category`
    )
    .all() as Array<{
    category: string;
    count: number;
    resolved_count: number;
    avg_resolution_hours: number | null;
  }>;

  const categoryMap = new Map(categoryRows.map((r) => [r.category, r]));
  const byCategory = COMPLAINT_CATEGORIES.map((category) => {
    const found = categoryMap.get(category);
    const total = found?.count ?? 0;
    const resolved = found?.resolved_count ?? 0;
    return {
      category,
      count: total,
      resolved,
      resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
      avgResolutionHours:
        found?.avg_resolution_hours !== null &&
        found?.avg_resolution_hours !== undefined
          ? Number(found.avg_resolution_hours.toFixed(1))
          : 0,
    };
  });

  const statusRows = db
    .prepare(
      `SELECT status, COUNT(*) AS count FROM complaints GROUP BY status`
    )
    .all() as Array<{ status: string; count: number }>;
  const statusMap = new Map(statusRows.map((r) => [r.status, r.count]));
  const byStatus = COMPLAINT_STATUSES.map((status) => ({
    status,
    count: statusMap.get(status) ?? 0,
  }));

  const monthlyTrends = db
    .prepare(
      `SELECT
        strftime('%Y-%m', created_at) AS month,
        COUNT(*) AS submitted,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved
       FROM complaints
       GROUP BY strftime('%Y-%m', created_at)
       ORDER BY month ASC
       LIMIT 12`
    )
    .all() as Array<{ month: string; submitted: number; resolved: number }>;

  const resolutionOverview = db
    .prepare(
      `SELECT
        COUNT(*) AS resolved_total,
        AVG(
          CASE WHEN resolved_at IS NOT NULL
          THEN (julianday(resolved_at) - julianday(created_at)) * 24.0
          ELSE NULL END
        ) AS avg_hours
       FROM complaints
       WHERE status = 'Resolved'`
    )
    .get() as { resolved_total: number; avg_hours: number | null };

  const totalCount = summary.total || 0;
  const resolvedCount = summary.resolved || 0;

  const userCounts = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM users WHERE role = 'student') AS total_students,
        (SELECT COUNT(*) FROM maintenance_staff ms JOIN users u ON u.id = ms.user_id WHERE u.is_active = 1) AS active_staff`
    )
    .get() as { total_students: number; active_staff: number };

  const recentRows = db
    .prepare(
      `SELECT c.id, c.complaint_code, c.title, c.category, c.priority, c.status, c.building, c.created_at, u.name AS student_name
       FROM complaints c
       JOIN users u ON u.id = c.student_id
       ORDER BY c.created_at DESC, c.id DESC
       LIMIT 5`
    )
    .all() as Array<{
    id: number;
    complaint_code: string;
    title: string;
    category: string;
    priority: string;
    status: string;
    building: string;
    created_at: string;
    student_name: string;
  }>;

  res.json({
    kpis: {
      totalComplaints: totalCount,
      pendingComplaints: summary.pending || 0,
      inProgressComplaints: summary.in_progress || 0,
      resolvedComplaints: resolvedCount,
      rejectedComplaints: summary.rejected || 0,
      highPriorityComplaints: summary.high_priority || 0,
      totalStudents: userCounts.total_students || 0,
      activeStaff: userCounts.active_staff || 0,
      resolutionRate:
        totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0,
      avgResolutionHours:
        resolutionOverview.avg_hours !== null
          ? Number(resolutionOverview.avg_hours.toFixed(1))
          : 0,
    },
    byCategory,
    byStatus,
    monthlyTrends,
    recentComplaints: recentRows.map((r) => ({
      id: r.id,
      complaintCode: r.complaint_code,
      title: r.title,
      category: r.category,
      priority: r.priority,
      status: r.status,
      building: r.building,
      createdAt: r.created_at,
      studentName: r.student_name,
    })),
  });
});

/**
 * GET /api/admin/users
 * Lists all users with optional role filter.
 */
adminRouter.get('/users', (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const { role } = req.query;
  const hasRoleFilter =
    typeof role === 'string' &&
    (USER_ROLES as readonly string[]).includes(role);

  const rows = (
    hasRoleFilter
      ? db
          .prepare(
            `SELECT u.id, u.name, u.email, u.role, u.student_id, u.department, u.phone, u.is_active, u.created_at,
                    (SELECT COUNT(*) FROM complaints c WHERE c.student_id = u.id) AS complaint_count
             FROM users u
             WHERE u.role = ?
             ORDER BY u.created_at DESC`
          )
          .all(role)
      : db
          .prepare(
            `SELECT u.id, u.name, u.email, u.role, u.student_id, u.department, u.phone, u.is_active, u.created_at,
                    (SELECT COUNT(*) FROM complaints c WHERE c.student_id = u.id) AS complaint_count
             FROM users u
             ORDER BY u.created_at DESC`
          )
          .all()
  ) as Array<{
    id: number;
    name: string;
    email: string;
    role: string;
    student_id: string | null;
    department: string | null;
    phone: string | null;
    is_active: number;
    created_at: string;
    complaint_count: number;
  }>;

  res.json({
    users: rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      studentId: u.student_id,
      department: u.department,
      phone: u.phone,
      isActive: Boolean(u.is_active),
      createdAt: u.created_at,
      complaintCount: u.complaint_count,
    })),
  });
});

/**
 * PATCH /api/admin/users/:id
 * Allows authorized administrators to activate/deactivate accounts or change roles.
 */
adminRouter.patch('/users/:id', (req: AuthenticatedRequest, res: Response) => {
  const targetUserId = Number(req.params.id);
  const { isActive, role } = req.body ?? {};

  if (!Number.isInteger(targetUserId) || targetUserId <= 0) {
    res.status(400).json({ error: 'Invalid user ID.' });
    return;
  }

  const db = getDb();
  const target = db
    .prepare('SELECT id, role, is_active FROM users WHERE id = ?')
    .get(targetUserId) as
    | { id: number; role: string; is_active: number }
    | undefined;

  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (targetUserId === req.user!.sub && isActive === false) {
    res
      .status(400)
      .json({ error: 'You cannot deactivate your own admin account.' });
    return;
  }

  const nextActive =
    typeof isActive === 'boolean' ? (isActive ? 1 : 0) : target.is_active;
  const nextRole =
    typeof role === 'string' &&
    (USER_ROLES as readonly string[]).includes(role)
      ? role
      : target.role;

  db.prepare(
    `UPDATE users SET is_active = ?, role = ?, updated_at = datetime('now') WHERE id = ?`
  ).run(nextActive, nextRole, targetUserId);

  if (nextRole === 'staff') {
    const existingStaff = db
      .prepare('SELECT id FROM maintenance_staff WHERE user_id = ?')
      .get(targetUserId);
    if (!existingStaff) {
      db.prepare(
        `INSERT INTO maintenance_staff (user_id, employee_code, specialty)
         VALUES (?, ?, 'General Maintenance')`
      ).run(targetUserId, `STF-${String(targetUserId).padStart(4, '0')}`);
    }
  }

  res.json({ ok: true });
});

/**
 * GET /api/admin/staff
 * Lists maintenance staff along with active assignment workload.
 */
adminRouter.get('/staff', (_req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        ms.id,
        ms.user_id,
        ms.employee_code,
        ms.specialty,
        ms.availability_status,
        ms.created_at,
        u.name,
        u.email,
        u.phone,
        u.is_active,
        (
          SELECT COUNT(*) FROM assignments a
          JOIN complaints c ON c.id = a.complaint_id
          WHERE a.staff_id = ms.id
            AND a.status IN ('Assigned', 'In Progress', 'Completed for Review')
            AND c.status NOT IN ('Resolved', 'Rejected')
        ) AS active_workload
       FROM maintenance_staff ms
       JOIN users u ON u.id = ms.user_id
       ORDER BY ms.id DESC`
    )
    .all() as Array<{
    id: number;
    user_id: number;
    employee_code: string;
    specialty: string;
    availability_status: string;
    created_at: string;
    name: string;
    email: string;
    phone: string | null;
    is_active: number;
    active_workload: number;
  }>;

  res.json({
    staff: rows.map((s) => ({
      id: s.id,
      userId: s.user_id,
      employeeCode: s.employee_code,
      specialty: s.specialty,
      availabilityStatus: s.availability_status,
      createdAt: s.created_at,
      name: s.name,
      email: s.email,
      phone: s.phone,
      isActive: Boolean(s.is_active),
      activeWorkload: s.active_workload,
    })),
  });
});

/**
 * POST /api/admin/staff
 * Creates a new maintenance staff user and profile.
 */
adminRouter.post('/staff', (req: AuthenticatedRequest, res: Response) => {
  const { name, email, password, phone, specialty, employeeCode } =
    req.body ?? {};

  if (
    typeof name !== 'string' ||
    name.trim().length < 2 ||
    typeof email !== 'string' ||
    !email.includes('@') ||
    typeof password !== 'string' ||
    password.length < 6
  ) {
    res.status(400).json({
      error:
        'Please provide staff name, valid email, and password (min 6 characters).',
    });
    return;
  }

  const db = getDb();
  const normalizedEmail = email.trim().toLowerCase();
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail);
  if (existing) {
    res
      .status(409)
      .json({ error: 'A user with this email already exists.' });
    return;
  }

  const userRes = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, department, phone, is_active)
       VALUES (?, ?, ?, 'staff', 'Campus Maintenance', ?, 1)`
    )
    .run(
      name.trim(),
      normalizedEmail,
      hashPassword(password),
      typeof phone === 'string' && phone.trim() ? phone.trim() : null
    );

  const userId = Number(userRes.lastInsertRowid);
  const code =
    typeof employeeCode === 'string' && employeeCode.trim()
      ? employeeCode.trim().toUpperCase()
      : `STF-${String(userId).padStart(4, '0')}`;

  const staffRes = db
    .prepare(
      `INSERT INTO maintenance_staff (user_id, employee_code, specialty, availability_status)
       VALUES (?, ?, ?, 'Available')`
    )
    .run(
      userId,
      code,
      typeof specialty === 'string' && specialty.trim()
        ? specialty.trim()
        : 'General Maintenance'
    );

  res.status(201).json({
    staff: {
      id: Number(staffRes.lastInsertRowid),
      userId,
      name: name.trim(),
      email: normalizedEmail,
      employeeCode: code,
      specialty:
        typeof specialty === 'string' && specialty.trim()
          ? specialty.trim()
          : 'General Maintenance',
      availabilityStatus: 'Available',
      isActive: true,
      activeWorkload: 0,
    },
  });
});
