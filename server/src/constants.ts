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

export const USER_ROLES = ['student', 'admin', 'staff'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ASSIGNMENT_STATUSES = [
  'Assigned',
  'In Progress',
  'Completed for Review',
  'Verified',
  'Reassigned',
] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];
