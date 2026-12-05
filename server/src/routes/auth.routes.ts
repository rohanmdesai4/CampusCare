import { Router, type Response } from 'express';
import {
  hashPassword,
  requireAuth,
  signToken,
  verifyPassword,
  type AuthenticatedRequest,
} from '../auth.js';
import { getDb } from '../db.js';
import type { UserRole } from '../constants.js';

export const authRouter = Router();

interface DbUser {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  student_id: string | null;
  department: string | null;
  phone: string | null;
  is_active: number;
  created_at: string;
}

function sanitizeUser(user: DbUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    studentId: user.student_id,
    department: user.department,
    phone: user.phone,
    isActive: Boolean(user.is_active),
    createdAt: user.created_at,
  };
}

/**
 * POST /api/auth/register
 * Public student registration endpoint. Always enforces role = 'student'.
 */
authRouter.post('/register', (req, res: Response) => {
  if (req.body?.role !== undefined && req.body.role !== 'student') {
    res.status(403).json({
      error: 'Public registration is restricted to student accounts only.',
    });
    return;
  }

  const { name, email, password, studentId, department, phone } = req.body ?? {};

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
        'Please provide a valid full name, email address, and password (minimum 6 characters).',
    });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = getDb();

  const existing = db
    .prepare('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail);
  if (existing) {
    res
      .status(409)
      .json({ error: 'An account with this email already exists.' });
    return;
  }

  const result = db
    .prepare(
      `INSERT INTO users (name, email, password_hash, role, student_id, department, phone, is_active)
       VALUES (?, ?, ?, 'student', ?, ?, ?, 1)`
    )
    .run(
      name.trim(),
      normalizedEmail,
      hashPassword(password),
      typeof studentId === 'string' && studentId.trim() ? studentId.trim() : null,
      typeof department === 'string' && department.trim()
        ? department.trim()
        : null,
      typeof phone === 'string' && phone.trim() ? phone.trim() : null
    );

  const created = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as DbUser;

  const token = signToken({
    id: created.id,
    email: created.email,
    role: created.role,
    name: created.name,
  });

  res.status(201).json({
    token,
    user: sanitizeUser(created),
  });
});

/**
 * POST /api/auth/login
 * Authenticates student, admin, or maintenance staff accounts.
 */
authRouter.post('/login', (req, res: Response) => {
  const { email, password, expectedRole } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const db = getDb();
  const user = db
    .prepare('SELECT * FROM users WHERE email = ?')
    .get(normalizedEmail) as DbUser | undefined;

  if (!user || !verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (!user.is_active) {
    res.status(403).json({
      error:
        'Your account has been deactivated. Please contact campus administration.',
    });
    return;
  }

  if (expectedRole && user.role !== expectedRole) {
    res.status(403).json({
      error: `This portal is for ${expectedRole} accounts. Please use the ${user.role} login option.`,
    });
    return;
  }

  const token = signToken({
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  let staffProfile = null;
  if (user.role === 'staff') {
    staffProfile =
      db
        .prepare('SELECT * FROM maintenance_staff WHERE user_id = ?')
        .get(user.id) ?? null;
  }

  res.json({
    token,
    user: sanitizeUser(user),
    staffProfile,
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
authRouter.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const user = db
    .prepare('SELECT * FROM users WHERE id = ?')
    .get(req.user!.sub) as DbUser | undefined;

  if (!user || !user.is_active) {
    res.status(404).json({ error: 'User account not found or inactive.' });
    return;
  }

  let staffProfile = null;
  if (user.role === 'staff') {
    staffProfile =
      db
        .prepare('SELECT * FROM maintenance_staff WHERE user_id = ?')
        .get(user.id) ?? null;
  }

  res.json({
    user: sanitizeUser(user),
    staffProfile,
  });
});

/**
 * PUT /api/auth/profile
 * Allows authenticated users to update their own profile details or password.
 */
authRouter.put(
  '/profile',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    if (req.body?.role !== undefined) {
      res.status(403).json({
        error: 'Role changes are prohibited. Contact an administrator.',
      });
      return;
    }

    const { name, studentId, department, phone, currentPassword, newPassword } =
      req.body ?? {};
    const db = getDb();

    const user = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(req.user!.sub) as DbUser | undefined;

    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }

    if (typeof name === 'string' && name.trim().length < 2) {
      res
        .status(400)
        .json({ error: 'Name must be at least 2 characters long.' });
      return;
    }

    let updatedPasswordHash = user.password_hash;
    if (newPassword) {
      if (typeof newPassword !== 'string' || newPassword.length < 6) {
        res
          .status(400)
          .json({ error: 'New password must be at least 6 characters long.' });
        return;
      }
      if (
        typeof currentPassword !== 'string' ||
        !verifyPassword(currentPassword, user.password_hash)
      ) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      updatedPasswordHash = hashPassword(newPassword);
    }

    db.prepare(
      `UPDATE users
       SET name = ?,
           student_id = ?,
           department = ?,
           phone = ?,
           password_hash = ?,
           updated_at = datetime('now')
       WHERE id = ?`
    ).run(
      typeof name === 'string' && name.trim() ? name.trim() : user.name,
      studentId !== undefined
        ? typeof studentId === 'string' && studentId.trim()
          ? studentId.trim()
          : null
        : user.student_id,
      department !== undefined
        ? typeof department === 'string' && department.trim()
          ? department.trim()
          : null
        : user.department,
      phone !== undefined
        ? typeof phone === 'string' && phone.trim()
          ? phone.trim()
          : null
        : user.phone,
      updatedPasswordHash,
      user.id
    );

    const updated = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(user.id) as unknown as DbUser;

    res.json({ user: sanitizeUser(updated) });
  }
);
