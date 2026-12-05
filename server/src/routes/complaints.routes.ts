import { Router, type Response } from 'express';
import {
  requireAuth,
  requireRole,
  type AuthenticatedRequest,
} from '../auth.js';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../constants.js';
import { getDb } from '../db.js';
import { emitRoleEvent, emitUserEvent } from '../realtime.js';
import {
  createNotification,
  notifyAllAdmins,
} from '../services/notification.service.js';
import { imageUpload } from '../upload.js';

export const complaintsRouter = Router();

interface RawComplaintRow {
  id: number;
  complaint_code: string;
  student_id: number;
  student_name: string;
  student_email: string;
  student_code: string | null;
  student_department: string | null;
  student_phone: string | null;
  title: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  building: string;
  floor: string;
  room_number: string;
  latitude: number | null;
  longitude: number | null;
  gps_accuracy: number | null;
  location_timestamp: string | null;
  location_source: string;
  location_note: string | null;
  images_json: string;
  completion_images_json: string;
  admin_remarks: string | null;
  resolution_notes: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
  assigned_staff_id: number | null;
  assigned_staff_name: string | null;
  assigned_staff_specialty: string | null;
  assigned_staff_code: string | null;
  assignment_status: string | null;
  assignment_notes: string | null;
  assigned_at: string | null;
}

function parseJsonArray(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatComplaintRow(row: RawComplaintRow) {
  return {
    id: row.id,
    complaintCode: row.complaint_code,
    studentId: row.student_id,
    student: {
      id: row.student_id,
      name: row.student_name,
      email: row.student_email,
      studentId: row.student_code,
      department: row.student_department,
      phone: row.student_phone,
    },
    title: row.title,
    description: row.description,
    category: row.category,
    priority: row.priority,
    status: row.status,
    building: row.building,
    floor: row.floor,
    roomNumber: row.room_number,
    location: {
      latitude: row.latitude,
      longitude: row.longitude,
      accuracy: row.gps_accuracy,
      timestamp: row.location_timestamp,
      source: row.location_source,
      note: row.location_note,
    },
    images: parseJsonArray(row.images_json),
    completionImages: parseJsonArray(row.completion_images_json),
    adminRemarks: row.admin_remarks,
    resolutionNotes: row.resolution_notes,
    resolvedAt: row.resolved_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    assignment: row.assigned_staff_id
      ? {
          staffId: row.assigned_staff_id,
          staffName: row.assigned_staff_name,
          specialty: row.assigned_staff_specialty,
          employeeCode: row.assigned_staff_code,
          status: row.assignment_status,
          notes: row.assignment_notes,
          assignedAt: row.assigned_at,
        }
      : null,
  };
}

const BASE_COMPLAINT_SELECT = `
  SELECT
    c.*,
    u.name AS student_name,
    u.email AS student_email,
    u.student_id AS student_code,
    u.department AS student_department,
    u.phone AS student_phone,
    a.staff_id AS assigned_staff_id,
    su.name AS assigned_staff_name,
    ms.specialty AS assigned_staff_specialty,
    ms.employee_code AS assigned_staff_code,
    a.status AS assignment_status,
    a.notes AS assignment_notes,
    a.assigned_at AS assigned_at
  FROM complaints c
  JOIN users u ON u.id = c.student_id
  LEFT JOIN assignments a ON a.id = (
    SELECT a2.id FROM assignments a2
    WHERE a2.complaint_id = c.id AND a2.status != 'Reassigned'
    ORDER BY a2.id DESC LIMIT 1
  )
  LEFT JOIN maintenance_staff ms ON ms.id = a.staff_id
  LEFT JOIN users su ON su.id = ms.user_id
`;

function generateComplaintCode(): string {
  const db = getDb();
  const year = new Date().getFullYear();
  const prefix = `CC-${year}-`;
  const row = db
    .prepare(
      `SELECT complaint_code FROM complaints
       WHERE complaint_code LIKE ?
       ORDER BY id DESC LIMIT 1`
    )
    .get(`${prefix}%`) as { complaint_code: string } | undefined;

  let nextNum = 1;
  if (row?.complaint_code) {
    const tail = Number(row.complaint_code.split('-').pop());
    if (Number.isFinite(tail)) {
      nextNum = tail + 1;
    }
  }
  return `${prefix}${String(nextNum).padStart(4, '0')}`;
}

function buildFilterClauses(
  req: AuthenticatedRequest
): { whereSql: string; params: Array<string | number> } {
  const clauses: string[] = [];
  const params: Array<string | number> = [];
  const db = getDb();

  if (req.user!.role === 'student') {
    clauses.push('c.student_id = ?');
    params.push(req.user!.sub);
  } else if (req.user!.role === 'staff') {
    const staffRow = db
      .prepare('SELECT id FROM maintenance_staff WHERE user_id = ?')
      .get(req.user!.sub) as { id: number } | undefined;

    if (!staffRow) {
      clauses.push('1 = 0');
    } else {
      clauses.push('a.staff_id = ?');
      params.push(staffRow.id);
    }
  }

  const { search, category, priority, status, dateFrom, dateTo } = req.query;

  if (typeof search === 'string' && search.trim()) {
    const q = `%${search.trim()}%`;
    clauses.push(
      '(c.complaint_code LIKE ? OR c.title LIKE ? OR u.name LIKE ? OR COALESCE(u.student_id, \'\') LIKE ? OR c.building LIKE ?)'
    );
    params.push(q, q, q, q, q);
  }

  if (
    typeof category === 'string' &&
    category !== 'All' &&
    (COMPLAINT_CATEGORIES as readonly string[]).includes(category)
  ) {
    clauses.push('c.category = ?');
    params.push(category);
  }

  if (
    typeof priority === 'string' &&
    priority !== 'All' &&
    (COMPLAINT_PRIORITIES as readonly string[]).includes(priority)
  ) {
    clauses.push('c.priority = ?');
    params.push(priority);
  }

  if (
    typeof status === 'string' &&
    status !== 'All' &&
    (COMPLAINT_STATUSES as readonly string[]).includes(status)
  ) {
    clauses.push('c.status = ?');
    params.push(status);
  }

  if (typeof dateFrom === 'string' && dateFrom.trim()) {
    clauses.push('date(c.created_at) >= date(?)');
    params.push(dateFrom.trim());
  }

  if (typeof dateTo === 'string' && dateTo.trim()) {
    clauses.push('date(c.created_at) <= date(?)');
    params.push(dateTo.trim());
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return { whereSql, params };
}

function getComplaintDetail(complaintId: number) {
  const db = getDb();
  const row = db
    .prepare(`${BASE_COMPLAINT_SELECT} WHERE c.id = ?`)
    .get(complaintId) as RawComplaintRow | undefined;

  if (!row) return null;

  const updates = db
    .prepare(
      `SELECT cu.*, u.name AS actor_name
       FROM complaint_updates cu
       JOIN users u ON u.id = cu.actor_id
       WHERE cu.complaint_id = ?
       ORDER BY cu.created_at ASC, cu.id ASC`
    )
    .all(complaintId) as Array<{
    id: number;
    complaint_id: number;
    actor_id: number;
    actor_name: string;
    actor_role: string;
    old_status: string | null;
    new_status: string | null;
    comment: string;
    images_json: string;
    created_at: string;
  }>;

  return {
    ...formatComplaintRow(row),
    updates: updates.map((u) => ({
      id: u.id,
      complaintId: u.complaint_id,
      actorId: u.actor_id,
      actorName: u.actor_name,
      actorRole: u.actor_role,
      oldStatus: u.old_status,
      newStatus: u.new_status,
      comment: u.comment,
      images: parseJsonArray(u.images_json),
      createdAt: u.created_at,
    })),
  };
}

function canAccessComplaint(
  user: { sub: number; role: string },
  complaintId: number
): boolean {
  const db = getDb();
  if (user.role === 'admin') return true;
  if (user.role === 'student') {
    const row = db
      .prepare('SELECT id FROM complaints WHERE id = ? AND student_id = ?')
      .get(complaintId, user.sub);
    return Boolean(row);
  }
  if (user.role === 'staff') {
    const row = db
      .prepare(
        `SELECT a.id FROM assignments a
         JOIN maintenance_staff ms ON ms.id = a.staff_id
         WHERE a.complaint_id = ? AND ms.user_id = ? AND a.status != 'Reassigned'
         LIMIT 1`
      )
      .get(complaintId, user.sub);
    return Boolean(row);
  }
  return false;
}

/**
 * POST /api/complaints
 * Students submit a new complaint with optional image uploads and real GPS/manual location.
 */
complaintsRouter.post(
  '/',
  requireAuth,
  requireRole('student'),
  imageUpload.array('images', 5),
  async (req: AuthenticatedRequest, res: Response) => {
    const {
      title,
      description,
      category,
      priority,
      building,
      floor,
      roomNumber,
      latitude,
      longitude,
      gpsAccuracy,
      locationTimestamp,
      locationSource,
      locationNote,
    } = req.body ?? {};

    if (
      typeof title !== 'string' ||
      title.trim().length < 4 ||
      typeof description !== 'string' ||
      description.trim().length < 10
    ) {
      res.status(400).json({
        error:
          'Please enter a descriptive title (min 4 chars) and detailed description (min 10 chars).',
      });
      return;
    }

    if (
      typeof category !== 'string' ||
      !(COMPLAINT_CATEGORIES as readonly string[]).includes(category)
    ) {
      res.status(400).json({ error: 'Please select a valid complaint category.' });
      return;
    }

    const safePriority =
      typeof priority === 'string' &&
      (COMPLAINT_PRIORITIES as readonly string[]).includes(priority)
        ? priority
        : 'Medium';

    if (
      typeof building !== 'string' ||
      !building.trim() ||
      typeof floor !== 'string' ||
      !floor.trim() ||
      typeof roomNumber !== 'string' ||
      !roomNumber.trim()
    ) {
      res.status(400).json({
        error: 'Building, floor, and room number are required.',
      });
      return;
    }

    // Validate real GPS coordinates strictly; never generate fallback coordinates.
    let parsedLat: number | null = null;
    let parsedLng: number | null = null;
    let parsedAccuracy: number | null = null;
    let parsedLocTime: string | null = null;
    let parsedLocSource: 'gps' | 'adjusted' | 'manual' | 'none' = 'none';

    const hasLat = latitude !== undefined && latitude !== '' && latitude !== null;
    const hasLng =
      longitude !== undefined && longitude !== '' && longitude !== null;

    if (hasLat && hasLng) {
      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (
        !Number.isFinite(latNum) ||
        !Number.isFinite(lngNum) ||
        latNum < -90 ||
        latNum > 90 ||
        lngNum < -180 ||
        lngNum > 180
      ) {
        res.status(400).json({ error: 'Invalid GPS coordinates supplied.' });
        return;
      }
      parsedLat = latNum;
      parsedLng = lngNum;

      if (
        gpsAccuracy !== undefined &&
        gpsAccuracy !== '' &&
        gpsAccuracy !== null
      ) {
        const acc = Number(gpsAccuracy);
        if (Number.isFinite(acc) && acc >= 0) {
          parsedAccuracy = acc;
        }
      }

      parsedLocTime =
        typeof locationTimestamp === 'string' && locationTimestamp.trim()
          ? locationTimestamp.trim()
          : new Date().toISOString();

      if (
        locationSource === 'gps' ||
        locationSource === 'adjusted' ||
        locationSource === 'manual'
      ) {
        parsedLocSource = locationSource;
      } else {
        parsedLocSource = 'gps';
      }
    } else if (
      locationSource === 'manual' ||
      (typeof locationNote === 'string' && locationNote.trim())
    ) {
      parsedLocSource = 'manual';
      parsedLocTime = new Date().toISOString();
    }

    const uploadedFiles = (req.files as Express.Multer.File[] | undefined) || [];
    const imageUrls = uploadedFiles.map((f) => `/uploads/${f.filename}`);

    const db = getDb();
    const complaintCode = generateComplaintCode();

    const insertResult = db
      .prepare(
        `INSERT INTO complaints (
          complaint_code, student_id, title, description, category, priority,
          status, building, floor, room_number, latitude, longitude,
          gps_accuracy, location_timestamp, location_source, location_note,
          images_json
        ) VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        complaintCode,
        req.user!.sub,
        title.trim(),
        description.trim(),
        category,
        safePriority,
        building.trim(),
        floor.trim(),
        roomNumber.trim(),
        parsedLat,
        parsedLng,
        parsedAccuracy,
        parsedLocTime,
        parsedLocSource,
        typeof locationNote === 'string' && locationNote.trim()
          ? locationNote.trim()
          : null,
        JSON.stringify(imageUrls)
      );

    const complaintId = Number(insertResult.lastInsertRowid);

    db.prepare(
      `INSERT INTO complaint_updates (
        complaint_id, actor_id, actor_role, old_status, new_status, comment, images_json
      ) VALUES (?, ?, 'student', NULL, 'Pending', ?, ?)`
    ).run(
      complaintId,
      req.user!.sub,
      'Complaint submitted by student.',
      JSON.stringify(imageUrls)
    );

    const detail = getComplaintDetail(complaintId);

    await createNotification({
      userId: req.user!.sub,
      complaintId,
      title: `Complaint ${complaintCode} Submitted`,
      message: `Your ${category} complaint "${title.trim()}" has been registered and is pending review.`,
      type: 'info',
    });

    await notifyAllAdmins({
      complaintId,
      title: `New ${safePriority} Priority Complaint (${complaintCode})`,
      message: `${req.user!.name} reported "${title.trim()}" at ${building.trim()}, Floor ${floor.trim()}, Room ${roomNumber.trim()}.`,
      type: safePriority === 'Urgent' || safePriority === 'High' ? 'warning' : 'info',
    });

    emitRoleEvent('admin', 'complaint_created', detail);

    res.status(201).json({ complaint: detail });
  }
);

/**
 * GET /api/complaints
 * Lists complaints scoped by the authenticated user's role.
 */
complaintsRouter.get(
  '/',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { whereSql, params } = buildFilterClauses(req);
    const rows = db
      .prepare(
        `${BASE_COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC, c.id DESC`
      )
      .all(...params) as unknown as RawComplaintRow[];

    res.json({ complaints: rows.map(formatComplaintRow) });
  }
);

/**
 * GET /api/complaints/export/csv
 * Admin-only CSV report export respecting active filters.
 */
complaintsRouter.get(
  '/export/csv',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const { whereSql, params } = buildFilterClauses(req);
    const rows = db
      .prepare(
        `${BASE_COMPLAINT_SELECT} ${whereSql} ORDER BY c.created_at DESC, c.id DESC`
      )
      .all(...params) as unknown as RawComplaintRow[];

    const escapeCsv = (val: unknown): string => {
      let str = val === null || val === undefined ? '' : String(val);
      if (/^[=+\-@]/.test(str)) {
        str = `'${str}`;
      }
      if (/[",\n\r]/.test(str)) {
        return `"${str.replaceAll('"', '""')}"`;
      }
      return str;
    };

    const headers = [
      'Complaint ID',
      'Title',
      'Category',
      'Priority',
      'Status',
      'Student Name',
      'Student ID',
      'Student Email',
      'Building',
      'Floor',
      'Room',
      'Latitude',
      'Longitude',
      'Location Source',
      'Assigned Staff',
      'Admin Remarks',
      'Created At',
      'Resolved At',
    ];

    const lines = [headers.map(escapeCsv).join(',')];
    for (const r of rows) {
      lines.push(
        [
          r.complaint_code,
          r.title,
          r.category,
          r.priority,
          r.status,
          r.student_name,
          r.student_code ?? '',
          r.student_email,
          r.building,
          r.floor,
          r.room_number,
          r.latitude ?? '',
          r.longitude ?? '',
          r.location_source,
          r.assigned_staff_name ?? 'Unassigned',
          r.admin_remarks ?? '',
          r.created_at,
          r.resolved_at ?? '',
        ]
          .map(escapeCsv)
          .join(',')
      );
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="campuscare-complaints-${new Date().toISOString().slice(0, 10)}.csv"`
    );
    res.send(lines.join('\r\n'));
  }
);

/**
 * GET /api/complaints/:id
 * Returns complaint details + timeline + location for authorized users only.
 */
complaintsRouter.get(
  '/:id',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    const complaintId = Number(req.params.id);
    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    if (!canAccessComplaint(req.user!, complaintId)) {
      res
        .status(403)
        .json({ error: 'You are not authorized to view this complaint.' });
      return;
    }

    const detail = getComplaintDetail(complaintId);
    if (!detail) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    res.json({ complaint: detail });
  }
);

/**
 * PATCH /api/complaints/:id/status
 * Admin-only endpoint to update complaint status and remarks.
 */
complaintsRouter.patch(
  '/:id/status',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const complaintId = Number(req.params.id);
    const { status, adminRemarks, resolutionNotes } = req.body ?? {};

    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    if (
      typeof status !== 'string' ||
      !(COMPLAINT_STATUSES as readonly string[]).includes(status)
    ) {
      res.status(400).json({ error: 'Invalid complaint status.' });
      return;
    }

    const db = getDb();
    const existing = db
      .prepare('SELECT * FROM complaints WHERE id = ?')
      .get(complaintId) as
      | {
          id: number;
          complaint_code: string;
          student_id: number;
          status: string;
          title: string;
          admin_remarks: string | null;
          resolution_notes: string | null;
          resolved_at: string | null;
        }
      | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const resolvedAt =
      status === 'Resolved'
        ? existing.resolved_at || new Date().toISOString()
        : null;

    db.prepare(
      `UPDATE complaints
       SET status = ?,
           admin_remarks = ?,
           resolution_notes = ?,
           resolved_at = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      status,
      typeof adminRemarks === 'string'
        ? adminRemarks.trim() || null
        : existing.admin_remarks,
      typeof resolutionNotes === 'string'
        ? resolutionNotes.trim() || null
        : existing.resolution_notes,
      resolvedAt,
      complaintId
    );

    if (status === 'Resolved') {
      db.prepare(
        `UPDATE assignments
         SET status = 'Verified', updated_at = datetime('now')
         WHERE complaint_id = ? AND status != 'Reassigned'`
      ).run(complaintId);
    }

    const commentText =
      typeof adminRemarks === 'string' && adminRemarks.trim()
        ? adminRemarks.trim()
        : `Status updated from ${existing.status} to ${status}.`;

    db.prepare(
      `INSERT INTO complaint_updates (
        complaint_id, actor_id, actor_role, old_status, new_status, comment
      ) VALUES (?, ?, 'admin', ?, ?, ?)`
    ).run(complaintId, req.user!.sub, existing.status, status, commentText);

    const detail = getComplaintDetail(complaintId);

    const notifType =
      status === 'Resolved'
        ? 'success'
        : status === 'Rejected'
          ? 'error'
          : 'info';

    await createNotification({
      userId: existing.student_id,
      complaintId,
      title: `Complaint ${existing.complaint_code} is now ${status}`,
      message: `${commentText}`,
      type: notifType,
    });

    emitUserEvent(existing.student_id, 'complaint_updated', detail);
    emitRoleEvent('admin', 'complaint_updated', detail);

    if (detail?.assignment?.staffId) {
      const staffUser = db
        .prepare('SELECT user_id FROM maintenance_staff WHERE id = ?')
        .get(detail.assignment.staffId) as { user_id: number } | undefined;
      if (staffUser) {
        emitUserEvent(staffUser.user_id, 'complaint_updated', detail);
      }
    }

    res.json({ complaint: detail });
  }
);

/**
 * POST /api/complaints/:id/assign
 * Admin-only endpoint to assign a complaint to a maintenance staff member.
 */
complaintsRouter.post(
  '/:id/assign',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const complaintId = Number(req.params.id);
    const { staffId, notes } = req.body ?? {};
    const parsedStaffId = Number(staffId);

    if (!Number.isInteger(complaintId) || !Number.isInteger(parsedStaffId)) {
      res
        .status(400)
        .json({ error: 'Valid complaint ID and staff ID are required.' });
      return;
    }

    const db = getDb();
    const complaint = db
      .prepare('SELECT * FROM complaints WHERE id = ?')
      .get(complaintId) as
      | {
          id: number;
          complaint_code: string;
          student_id: number;
          status: string;
          title: string;
        }
      | undefined;

    if (!complaint) {
      res.status(404).json({ error: 'Complaint not found.' });
      return;
    }

    const staff = db
      .prepare(
        `SELECT ms.id, ms.user_id, ms.specialty, u.name
         FROM maintenance_staff ms
         JOIN users u ON u.id = ms.user_id
         WHERE ms.id = ? AND u.is_active = 1`
      )
      .get(parsedStaffId) as
      | { id: number; user_id: number; specialty: string; name: string }
      | undefined;

    if (!staff) {
      res
        .status(404)
        .json({ error: 'Active maintenance staff member not found.' });
      return;
    }

    db.prepare(
      `UPDATE assignments
       SET status = 'Reassigned', updated_at = datetime('now')
       WHERE complaint_id = ? AND status != 'Reassigned'`
    ).run(complaintId);

    db.prepare(
      `INSERT INTO assignments (complaint_id, staff_id, assigned_by, status, notes)
       VALUES (?, ?, ?, 'Assigned', ?)`
    ).run(
      complaintId,
      staff.id,
      req.user!.sub,
      typeof notes === 'string' && notes.trim() ? notes.trim() : null
    );

    const newStatus =
      complaint.status === 'Pending' ? 'In Progress' : complaint.status;

    db.prepare(
      `UPDATE complaints
       SET status = ?, updated_at = datetime('now')
       WHERE id = ?`
    ).run(newStatus, complaintId);

    const comment = `Assigned to ${staff.name} (${staff.specialty}).${
      typeof notes === 'string' && notes.trim() ? ` Note: ${notes.trim()}` : ''
    }`;

    db.prepare(
      `INSERT INTO complaint_updates (
        complaint_id, actor_id, actor_role, old_status, new_status, comment
      ) VALUES (?, ?, 'admin', ?, ?, ?)`
    ).run(complaintId, req.user!.sub, complaint.status, newStatus, comment);

    const detail = getComplaintDetail(complaintId);

    await createNotification({
      userId: staff.user_id,
      complaintId,
      title: `New Task Assigned: ${complaint.complaint_code}`,
      message: `You have been assigned "${complaint.title}". ${
        typeof notes === 'string' && notes.trim() ? `Admin note: ${notes.trim()}` : ''
      }`,
      type: 'info',
    });

    await createNotification({
      userId: complaint.student_id,
      complaintId,
      title: `Staff Assigned to ${complaint.complaint_code}`,
      message: `Your complaint has been assigned to ${staff.name} (${staff.specialty}) and is now ${newStatus}.`,
      type: 'info',
    });

    emitUserEvent(staff.user_id, 'complaint_updated', detail);
    emitUserEvent(complaint.student_id, 'complaint_updated', detail);
    emitRoleEvent('admin', 'complaint_updated', detail);

    res.json({ complaint: detail });
  }
);

/**
 * POST /api/complaints/:id/staff-update
 * Maintenance staff assigned to this complaint can update progress, upload
 * completion photos, and mark the work ready for admin review.
 */
complaintsRouter.post(
  '/:id/staff-update',
  requireAuth,
  requireRole('staff'),
  imageUpload.array('images', 5),
  async (req: AuthenticatedRequest, res: Response) => {
    const complaintId = Number(req.params.id);
    const { remarks, markReadyForReview } = req.body ?? {};

    if (!Number.isInteger(complaintId) || complaintId <= 0) {
      res.status(400).json({ error: 'Invalid complaint ID.' });
      return;
    }

    if (!canAccessComplaint(req.user!, complaintId)) {
      res
        .status(403)
        .json({ error: 'You are not assigned to this complaint.' });
      return;
    }

    if (typeof remarks !== 'string' || remarks.trim().length < 3) {
      res
        .status(400)
        .json({ error: 'Please provide work progress remarks (min 3 chars).' });
      return;
    }

    const db = getDb();
    const complaint = db
      .prepare('SELECT * FROM complaints WHERE id = ?')
      .get(complaintId) as {
      id: number;
      complaint_code: string;
      student_id: number;
      status: string;
      completion_images_json: string;
    };

    const uploadedFiles = (req.files as Express.Multer.File[] | undefined) || [];
    const newImages = uploadedFiles.map((f) => `/uploads/${f.filename}`);
    const existingCompletion = parseJsonArray(complaint.completion_images_json);
    const mergedCompletion = [...existingCompletion, ...newImages];

    const ready =
      markReadyForReview === true ||
      markReadyForReview === 'true' ||
      markReadyForReview === '1';

    const staffRow = db
      .prepare('SELECT id FROM maintenance_staff WHERE user_id = ?')
      .get(req.user!.sub) as { id: number };

    db.prepare(
      `UPDATE assignments
       SET status = ?, updated_at = datetime('now')
       WHERE complaint_id = ? AND staff_id = ? AND status != 'Reassigned'`
    ).run(
      ready ? 'Completed for Review' : 'In Progress',
      complaintId,
      staffRow.id
    );

    const nextComplaintStatus =
      complaint.status === 'Pending' ? 'In Progress' : complaint.status;

    db.prepare(
      `UPDATE complaints
       SET status = ?,
           completion_images_json = ?,
           resolution_notes = CASE WHEN ? THEN ? ELSE resolution_notes END,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      nextComplaintStatus,
      JSON.stringify(mergedCompletion),
      ready ? 1 : 0,
      remarks.trim(),
      complaintId
    );

    const updateComment = ready
      ? `[Marked Resolved for Admin Review] ${remarks.trim()}`
      : remarks.trim();

    db.prepare(
      `INSERT INTO complaint_updates (
        complaint_id, actor_id, actor_role, old_status, new_status, comment, images_json
      ) VALUES (?, ?, 'staff', ?, ?, ?, ?)`
    ).run(
      complaintId,
      req.user!.sub,
      complaint.status,
      nextComplaintStatus,
      updateComment,
      JSON.stringify(newImages)
    );

    const detail = getComplaintDetail(complaintId);

    await createNotification({
      userId: complaint.student_id,
      complaintId,
      title: ready
        ? `Work Completed on ${complaint.complaint_code}`
        : `Progress Update on ${complaint.complaint_code}`,
      message: `${req.user!.name}: ${remarks.trim()}`,
      type: ready ? 'success' : 'info',
    });

    await notifyAllAdmins({
      complaintId,
      title: ready
        ? `${complaint.complaint_code} Ready for Admin Review`
        : `Staff Update on ${complaint.complaint_code}`,
      message: `${req.user!.name} updated ${complaint.complaint_code}: ${remarks.trim()}`,
      type: ready ? 'success' : 'info',
    });

    emitUserEvent(complaint.student_id, 'complaint_updated', detail);
    emitRoleEvent('admin', 'complaint_updated', detail);

    res.json({ complaint: detail });
  }
);
