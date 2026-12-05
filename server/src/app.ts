import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { requireAuth, type AuthenticatedRequest } from './auth.js';
import { getDb } from './db.js';
import { isEmailConfigured } from './mailer.js';
import { registerSseClient } from './realtime.js';
import { adminRouter } from './routes/admin.routes.js';
import { authRouter } from './routes/auth.routes.js';
import { complaintsRouter } from './routes/complaints.routes.js';
import { notificationsRouter } from './routes/notifications.routes.js';
import { getUploadDir } from './upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST_DIR = path.resolve(__dirname, '..', '..', 'client', 'dist');

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: [
            "'self'",
            'data:',
            'blob:',
            'https://*.tile.openstreetmap.org',
          ],
          connectSrc: ["'self'", 'https://nominatim.openstreetmap.org'],
        },
      },
    })
  );

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || true,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.use('/uploads', express.static(getUploadDir()));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'CampusCare API',
      emailConfigured: isEmailConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/public/stats', (_req, res) => {
    const db = getDb();
    const complaintRow = db
      .prepare(
        `SELECT
          COUNT(*) AS total_complaints,
          SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) AS resolved_complaints
         FROM complaints`
      )
      .get() as {
      total_complaints: number;
      resolved_complaints: number | null;
    };

    const studentRow = db
      .prepare(
        "SELECT COUNT(*) AS active_students FROM users WHERE role = 'student' AND is_active = 1"
      )
      .get() as { active_students: number };

    res.json({
      totalComplaints: complaintRow.total_complaints || 0,
      resolvedComplaints: complaintRow.resolved_complaints || 0,
      activeStudents: studentRow.active_students || 0,
    });
  });

  app.get('/api/events', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const cleanup = registerSseClient(req.user!.sub, req.user!.role, res);
    req.on('close', cleanup);
  });

  app.use('/api/auth', authRouter);
  app.use('/api/complaints', complaintsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api/notifications', notificationsRouter);

  // Serve built React frontend in production if client/dist exists
  if (fs.existsSync(CLIENT_DIST_DIR)) {
    app.use(express.static(CLIENT_DIST_DIR));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
        next();
        return;
      }
      res.sendFile(path.join(CLIENT_DIST_DIR, 'index.html'));
    });
  }

  // Error handler for Multer & unexpected runtime errors
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res
            .status(400)
            .json({ error: 'Each uploaded image must be 5 MB or smaller.' });
          return;
        }
        res.status(400).json({ error: err.message });
        return;
      }
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  return app;
}
