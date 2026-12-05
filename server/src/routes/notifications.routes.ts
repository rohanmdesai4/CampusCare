import { Router, type Response } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../auth.js';
import { getDb } from '../db.js';

export const notificationsRouter = Router();

notificationsRouter.use(requireAuth);

notificationsRouter.get('/', (req: AuthenticatedRequest, res: Response) => {
  const db = getDb();
  const items = db
    .prepare(
      `SELECT id, user_id, complaint_id, title, message, type, is_read, email_sent, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 50`
    )
    .all(req.user!.sub) as Array<{
    id: number;
    user_id: number;
    complaint_id: number | null;
    title: string;
    message: string;
    type: string;
    is_read: number;
    email_sent: number;
    created_at: string;
  }>;

  const unreadRow = db
    .prepare(
      'SELECT COUNT(*) AS unread FROM notifications WHERE user_id = ? AND is_read = 0'
    )
    .get(req.user!.sub) as { unread: number };

  res.json({
    notifications: items.map((n) => ({
      id: n.id,
      complaintId: n.complaint_id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: Boolean(n.is_read),
      emailSent: Boolean(n.email_sent),
      createdAt: n.created_at,
    })),
    unreadCount: unreadRow.unread,
  });
});

notificationsRouter.patch(
  '/read-all',
  (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    db.prepare(
      'UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0'
    ).run(req.user!.sub);
    res.json({ ok: true });
  }
);

notificationsRouter.patch(
  '/:id/read',
  (req: AuthenticatedRequest, res: Response) => {
    const notificationId = Number(req.params.id);
    if (!Number.isInteger(notificationId) || notificationId <= 0) {
      res.status(400).json({ error: 'Invalid notification ID.' });
      return;
    }

    const db = getDb();
    db.prepare(
      'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?'
    ).run(notificationId, req.user!.sub);

    res.json({ ok: true });
  }
);
