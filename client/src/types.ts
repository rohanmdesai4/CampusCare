export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Cleaning',
  'Classroom',
  'Furniture',
  'Wi-Fi and Internet',
  'Laboratory',
  'Washroom',
  'Other',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type ComplaintPriority = (typeof COMPLAINT_PRIORITIES)[number];

export const COMPLAINT_STATUSES = [
  'Pending',
  'In Progress',
  'Resolved',
  'Rejected',
] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export type UserRole = 'student' | 'admin' | 'staff';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  studentId: string | null;
  department: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  complaintCount?: number;
}

export interface MaintenanceStaff {
  id: number;
  userId: number;
  employeeCode: string;
  specialty: string;
  availabilityStatus: 'Available' | 'Busy' | 'Off Duty';
  createdAt?: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  activeWorkload: number;
}

export interface ComplaintLocation {
  latitude: number | null;
  longitude: number | null;
  accuracy: number | null;
  timestamp: string | null;
  source: 'gps' | 'adjusted' | 'manual' | 'none';
  note: string | null;
}

export interface ComplaintUpdate {
  id: number;
  complaintId: number;
  actorId: number;
  actorName: string;
  actorRole: UserRole;
  oldStatus: string | null;
  newStatus: string | null;
  comment: string;
  images: string[];
  createdAt: string;
}

export interface ComplaintAssignment {
  staffId: number;
  staffName: string | null;
  specialty: string | null;
  employeeCode: string | null;
  status: string | null;
  notes: string | null;
  assignedAt: string | null;
}

export interface Complaint {
  id: number;
  complaintCode: string;
  studentId: number;
  student: {
    id: number;
    name: string;
    email: string;
    studentId: string | null;
    department: string | null;
    phone: string | null;
  };
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  building: string;
  floor: string;
  roomNumber: string;
  location: ComplaintLocation;
  images: string[];
  completionImages: string[];
  adminRemarks: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  assignment: ComplaintAssignment | null;
  updates?: ComplaintUpdate[];
}

export interface AppNotification {
  id: number;
  complaintId: number | null;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  emailSent: boolean;
  createdAt: string;
}

export interface AdminStats {
  kpis: {
    totalComplaints: number;
    pendingComplaints: number;
    inProgressComplaints: number;
    resolvedComplaints: number;
    rejectedComplaints: number;
    highPriorityComplaints: number;
    totalStudents: number;
    activeStaff: number;
    resolutionRate: number;
    avgResolutionHours: number;
  };
  byCategory: Array<{
    category: string;
    count: number;
    resolved: number;
    resolutionRate: number;
    avgResolutionHours: number;
  }>;
  byStatus: Array<{
    status: string;
    count: number;
  }>;
  monthlyTrends: Array<{
    month: string;
    submitted: number;
    resolved: number;
  }>;
  recentComplaints: Array<{
    id: number;
    complaintCode: string;
    title: string;
    category: ComplaintCategory;
    priority: ComplaintPriority;
    status: ComplaintStatus;
    building: string;
    createdAt: string;
    studentName: string;
  }>;
}
