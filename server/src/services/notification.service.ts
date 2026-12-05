import { getDb } from '../db.js';
import { sendNotificationEmail } from '../mailer.js';
import { emitUserEvent } from '../realtime.js';

export interface CreateNotificationInput {
  userId: number;
  complaintId?: number | null;
  title: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'error';
  sendEmail?: boolean;
}

/**
 * Persists a notification in SQLite, emits a real-time SSE event to the
 * recipient, and optionally sends an email if SMTP is configured.
 */
export async function createNotification(
  input: CreateNotificationInput
): Promise<number> {
  const db = getDb();
  const type = input.type || 'info';

  const result = db
    .prepare(
      `INSERT INTO notifications (user_id, complaint_id, title, message, type, is_read, email_sent)
       VALUES (?, ?, ?, ?, ?, 0, 0)`
    )
    .run(
      input.userId,
      input.complaintId ?? null,
      input.title,
      input.message,
      type
    );

  const notificationId = Number(result.lastInsertRowid);
  const created = db
    .prepare('SELECT * FROM notifications WHERE id = ?')
    .get(notificationId);

  emitUserEvent(input.userId, 'notification', created);

  if (input.sendEmail !== false) {
    const recipient = db
      .prepare('SELECT email, name FROM users WHERE id = ?')
      .get(input.userId) as { email: string; name: string } | undefined;

    if (recipient?.email) {
      const sent = await sendNotificationEmail({
        to: recipient.email,
        subject: `[CampusCare] ${input.title}`,
        text: `Hello ${recipient.name},\n\n${input.message}\n\nRegards,\nCampusCare Team`,
      });
      if (sent) {
        db.prepare('UPDATE notifications SET email_sent = 1 WHERE id = ?').run(
          notificationId
        );
      }
    }
  }

  return notificationId;
}

/**
 * Notifies all active administrators (e.g., when a new complaint is filed or
 * marked completed by maintenance staff).
 */
export async function notifyAllAdmins(
  input: Omit<CreateNotificationInput, 'userId'>
): Promise<void> {
  const db = getDb();
  const admins = db
    .prepare("SELECT id FROM users WHERE role = 'admin' AND is_active = 1")
    .all() as Array<{ id: number }>;

  await Promise.all(
    admins.map((admin) =>
      createNotification({
        ...input,
        userId: admin.id,
      })
    )
  );
}
