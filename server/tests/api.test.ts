import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';
import { closeDatabase, initDatabase } from '../src/db.js';

let server: ReturnType<ReturnType<typeof createApp>['listen']>;
let baseUrl = '';
let tempDir = '';

before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'campuscare-test-'));
  process.env.UPLOAD_DIR = path.join(tempDir, 'uploads');
  const dbPath = path.join(tempDir, 'test.db');
  initDatabase(dbPath);
  const app = createApp();
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
  closeDatabase();
  if (tempDir) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('End-to-end CampusCare workflows: auth, RBAC, GPS, uploads, staff assignment, resolution, notifications, and analytics', async () => {
  // 1. Health check
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const healthData = (await healthRes.json()) as { ok: boolean };
  assert.equal(healthData.ok, true);

  // 2. Public registration role-tampering check & Student A/B registration
  const adminRegAttempt = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Fake Admin',
      email: 'fakeadmin@college.edu',
      password: 'Password123',
      role: 'admin',
    }),
  });
  assert.equal(adminRegAttempt.status, 403);

  const staffRegAttempt = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Fake Staff',
      email: 'fakestaff@college.edu',
      password: 'Password123',
      role: 'staff',
    }),
  });
  assert.equal(staffRegAttempt.status, 403);

  const stuARes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Alpha',
      email: 'alpha@college.edu',
      password: 'Password123',
      studentId: 'CS101',
      department: 'Computer Science',
    }),
  });
  assert.equal(stuARes.status, 201);
  const stuA = (await stuARes.json()) as { token: string; user: { id: number; role: string } };
  assert.equal(stuA.user.role, 'student');

  const stuBRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Student Beta',
      email: 'beta@college.edu',
      password: 'Password123',
      studentId: 'CS102',
    }),
  });
  assert.equal(stuBRes.status, 201);
  const stuB = (await stuBRes.json()) as { token: string; user: { id: number } };

  // 3. Admin Login tests (invalid password, unknown email, student on admin portal, valid admin)
  const adminWrongPassRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@campuscare.edu',
      password: 'WrongPassword!',
      expectedRole: 'admin',
    }),
  });
  assert.equal(adminWrongPassRes.status, 401);
  const wrongPassBody = (await adminWrongPassRes.json()) as { error: string };
  assert.equal(wrongPassBody.error, 'Invalid email or password.');

  const adminUnknownEmailRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'missing-admin@campuscare.edu',
      password: 'Admin@123',
      expectedRole: 'admin',
    }),
  });
  assert.equal(adminUnknownEmailRes.status, 401);

  const studentOnAdminPortalRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alpha@college.edu',
      password: 'Password123',
      expectedRole: 'admin',
    }),
  });
  assert.equal(studentOnAdminPortalRes.status, 403);

  const studentLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'alpha@college.edu',
      password: 'Password123',
      expectedRole: 'student',
    }),
  });
  assert.equal(studentLoginRes.status, 200);

  const adminLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@campuscare.edu',
      password: 'Admin@123',
      expectedRole: 'admin',
    }),
  });
  assert.equal(adminLoginRes.status, 200);
  const admin = (await adminLoginRes.json()) as { token: string; user: { role: string } };
  assert.equal(admin.user.role, 'admin');

  // 4. RBAC check: Student cannot access admin endpoints
  const forbiddenAdminRes = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${stuA.token}` },
  });
  assert.equal(forbiddenAdminRes.status, 403);

  // 5. Admin creates Maintenance Staff
  const staffCreateRes = await fetch(`${baseUrl}/api/admin/staff`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${admin.token}`,
    },
    body: JSON.stringify({
      name: 'Tech Ramesh',
      email: 'ramesh@campuscare.edu',
      password: 'StaffPass123',
      specialty: 'Electrical',
      employeeCode: 'ELEC-01',
    }),
  });
  assert.equal(staffCreateRes.status, 201);
  const createdStaff = (await staffCreateRes.json()) as {
    staff: { id: number; employeeCode: string };
  };
  assert.equal(createdStaff.staff.employeeCode, 'ELEC-01');

  // Profile update role-escalation attempt must be rejected
  const profileTamperRes = await fetch(`${baseUrl}/api/auth/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${stuA.token}`,
    },
    body: JSON.stringify({ name: 'Student Alpha', role: 'admin' }),
  });
  assert.equal(profileTamperRes.status, 403);

  // Staff login
  const staffLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'ramesh@campuscare.edu',
      password: 'StaffPass123',
      expectedRole: 'staff',
    }),
  });
  assert.equal(staffLoginRes.status, 200);
  const staffAuth = (await staffLoginRes.json()) as { token: string };

  // Staff cannot log in as Admin, access Admin APIs, or create admin/staff accounts
  const staffOnAdminPortalRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'ramesh@campuscare.edu',
      password: 'StaffPass123',
      expectedRole: 'admin',
    }),
  });
  assert.equal(staffOnAdminPortalRes.status, 403);

  const staffAdminStatsRes = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${staffAuth.token}` },
  });
  assert.equal(staffAdminStatsRes.status, 403);

  const staffCreateUserRes = await fetch(`${baseUrl}/api/admin/staff`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${staffAuth.token}`,
    },
    body: JSON.stringify({
      name: 'Unauthorized',
      email: 'unauth@campuscare.edu',
      password: 'Password123',
    }),
  });
  assert.equal(staffCreateUserRes.status, 403);

  // 6. Student A submits complaint with valid image + real GPS coordinates
  const form = new FormData();
  form.append('title', 'Lab 204 Projector Power Issue');
  form.append('category', 'Electrical');
  form.append('priority', 'High');
  form.append('building', 'Block A');
  form.append('floor', '2nd Floor');
  form.append('roomNumber', '204');
  form.append(
    'description',
    'Main overhead projector socket sparks when switched on.'
  );
  form.append('latitude', '12.9716');
  form.append('longitude', '77.5946');
  form.append('gpsAccuracy', '12');
  form.append('locationSource', 'gps');
  // 1x1 valid PNG buffer
  const pngBytes = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64'
  );
  form.append('images', new Blob([pngBytes], { type: 'image/png' }), 'issue.png');

  const createCompRes = await fetch(`${baseUrl}/api/complaints`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${stuA.token}` },
    body: form,
  });
  assert.equal(createCompRes.status, 201);
  const createdComp = (await createCompRes.json()) as {
    complaint: {
      id: number;
      complaintCode: string;
      images: string[];
      location: { latitude: number; longitude: number; source: string };
    };
  };
  assert.match(createdComp.complaint.complaintCode, /^CC-\d{4}-0001$/);
  assert.equal(createdComp.complaint.images.length, 1);
  assert.equal(createdComp.complaint.location.latitude, 12.9716);
  assert.equal(createdComp.complaint.location.source, 'gps');

  const complaintId = createdComp.complaint.id;

  // 7. RBAC: Student B cannot view Student A's complaint
  const stuBViewRes = await fetch(`${baseUrl}/api/complaints/${complaintId}`, {
    headers: { Authorization: `Bearer ${stuB.token}` },
  });
  assert.equal(stuBViewRes.status, 403);

  // 8. RBAC: Unassigned or Staff before assignment cannot view complaint
  const staffBeforeAssignRes = await fetch(
    `${baseUrl}/api/complaints/${complaintId}`,
    {
      headers: { Authorization: `Bearer ${staffAuth.token}` },
    }
  );
  assert.equal(staffBeforeAssignRes.status, 403);

  // 9. Admin assigns complaint to Tech Ramesh
  const assignRes = await fetch(
    `${baseUrl}/api/complaints/${complaintId}/assign`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        staffId: createdStaff.staff.id,
        notes: 'Check MCB breaker in Room 204',
      }),
    }
  );
  assert.equal(assignRes.status, 200);
  const assignedData = (await assignRes.json()) as {
    complaint: { status: string; assignment: { staffName: string } };
  };
  assert.equal(assignedData.complaint.status, 'In Progress');
  assert.equal(assignedData.complaint.assignment.staffName, 'Tech Ramesh');

  // 10. Now assigned Staff can view and submit completion update
  const staffForm = new FormData();
  staffForm.append('remarks', 'Replaced faulty socket and tested load.');
  staffForm.append('markReadyForReview', 'true');
  staffForm.append(
    'images',
    new Blob([pngBytes], { type: 'image/png' }),
    'fixed.png'
  );

  const staffUpdateRes = await fetch(
    `${baseUrl}/api/complaints/${complaintId}/staff-update`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${staffAuth.token}` },
      body: staffForm,
    }
  );
  assert.equal(staffUpdateRes.status, 200);
  const staffUpdated = (await staffUpdateRes.json()) as {
    complaint: {
      completionImages: string[];
      assignment: { status: string };
    };
  };
  assert.equal(staffUpdated.complaint.completionImages.length, 1);
  assert.equal(
    staffUpdated.complaint.assignment.status,
    'Completed for Review'
  );

  // 11. Admin marks complaint Resolved
  const resolveRes = await fetch(
    `${baseUrl}/api/complaints/${complaintId}/status`,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${admin.token}`,
      },
      body: JSON.stringify({
        status: 'Resolved',
        adminRemarks: 'Verified repair in Room 204.',
        resolutionNotes: 'Socket replaced and tested safely.',
      }),
    }
  );
  assert.equal(resolveRes.status, 200);
  const resolved = (await resolveRes.json()) as {
    complaint: { status: string; resolvedAt: string | null };
  };
  assert.equal(resolved.complaint.status, 'Resolved');
  assert.ok(resolved.complaint.resolvedAt);

  // 12. Student A receives notifications & can read them
  const notifRes = await fetch(`${baseUrl}/api/notifications`, {
    headers: { Authorization: `Bearer ${stuA.token}` },
  });
  assert.equal(notifRes.status, 200);
  const notifData = (await notifRes.json()) as {
    notifications: Array<{ title: string }>;
    unreadCount: number;
  };
  assert.ok(notifData.notifications.length >= 3);
  assert.ok(notifData.unreadCount >= 3);

  // 13. Admin dashboard stats & CSV export
  const statsRes = await fetch(`${baseUrl}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(statsRes.status, 200);
  const statsData = (await statsRes.json()) as {
    kpis: { totalComplaints: number; resolvedComplaints: number };
  };
  assert.equal(statsData.kpis.totalComplaints, 1);
  assert.equal(statsData.kpis.resolvedComplaints, 1);

  const csvRes = await fetch(`${baseUrl}/api/complaints/export/csv`, {
    headers: { Authorization: `Bearer ${admin.token}` },
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes(createdComp.complaint.complaintCode));
  assert.ok(csvText.includes('Lab 204 Projector Power Issue'));
});
