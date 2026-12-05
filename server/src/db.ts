import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVER_ROOT = path.resolve(__dirname, '..');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

/**
 * Initializes SQLite database with all 6 CampusCare entities and ensures an
 * initial administrator account exists for secure system access.
 */
export function initDatabase(customDbPath?: string): DatabaseSync {
  const dbPath =
    customDbPath ||
    process.env.DATABASE_PATH ||
    path.resolve(SERVER_ROOT, 'data', 'campuscare.db');

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'admin', 'staff')) DEFAULT 'student',
      student_id TEXT,
      department TEXT,
      phone TEXT,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS maintenance_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      employee_code TEXT NOT NULL UNIQUE,
      specialty TEXT NOT NULL DEFAULT 'General Maintenance',
      availability_status TEXT NOT NULL CHECK(availability_status IN ('Available', 'Busy', 'Off Duty')) DEFAULT 'Available',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_code TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN (
        'Electrical', 'Plumbing', 'Cleaning', 'Classroom',
        'Furniture', 'Wi-Fi and Internet', 'Laboratory', 'Washroom', 'Other'
      )),
      priority TEXT NOT NULL CHECK(priority IN ('Low', 'Medium', 'High', 'Urgent')) DEFAULT 'Medium',
      status TEXT NOT NULL CHECK(status IN ('Pending', 'In Progress', 'Resolved', 'Rejected')) DEFAULT 'Pending',
      building TEXT NOT NULL,
      floor TEXT NOT NULL,
      room_number TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      gps_accuracy REAL,
      location_timestamp TEXT,
      location_source TEXT NOT NULL CHECK(location_source IN ('gps', 'adjusted', 'manual', 'none')) DEFAULT 'none',
      location_note TEXT,
      images_json TEXT NOT NULL DEFAULT '[]',
      completion_images_json TEXT NOT NULL DEFAULT '[]',
      admin_remarks TEXT,
      resolution_notes TEXT,
      resolved_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
      staff_id INTEGER NOT NULL REFERENCES maintenance_staff(id) ON DELETE CASCADE,
      assigned_by INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status TEXT NOT NULL CHECK(status IN ('Assigned', 'In Progress', 'Completed for Review', 'Verified', 'Reassigned')) DEFAULT 'Assigned',
      notes TEXT,
      assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS complaint_updates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
      actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      actor_role TEXT NOT NULL CHECK(actor_role IN ('student', 'admin', 'staff')),
      old_status TEXT,
      new_status TEXT,
      comment TEXT NOT NULL,
      images_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      complaint_id INTEGER REFERENCES complaints(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      is_read INTEGER NOT NULL DEFAULT 0,
      email_sent INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_complaints_student ON complaints(student_id);
    CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
    CREATE INDEX IF NOT EXISTS idx_complaints_category ON complaints(category);
    CREATE INDEX IF NOT EXISTS idx_complaints_created ON complaints(created_at);
    CREATE INDEX IF NOT EXISTS idx_assignments_complaint ON assignments(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_assignments_staff ON assignments(staff_id);
    CREATE INDEX IF NOT EXISTS idx_updates_complaint ON complaint_updates(complaint_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, is_read);
  `);

  bootstrapAdminAccount(db);
  dbInstance = db;
  return db;
}

function bootstrapAdminAccount(db: DatabaseSync): void {
  const existingAdmin = db
    .prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1")
    .get() as { id: number } | undefined;

  if (existingAdmin) return;

  const adminName = process.env.ADMIN_NAME || 'CampusCare Administrator';
  const adminEmail = (
    process.env.ADMIN_EMAIL || 'admin@campuscare.edu'
  ).toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';

  db.prepare(
    `INSERT INTO users (name, email, password_hash, role, department, is_active)
     VALUES (?, ?, ?, 'admin', 'Campus Facilities Administration', 1)`
  ).run(adminName, adminEmail, hashPassword(adminPassword));
}
