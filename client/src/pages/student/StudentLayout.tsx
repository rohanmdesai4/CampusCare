import React from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  UserCircle,
} from 'lucide-react';
import {
  DashboardLayout,
  type NavItem,
} from '../../components/DashboardLayout';

const STUDENT_NAV: NavItem[] = [
  { to: '/student', label: 'Dashboard', icon: LayoutDashboard, end: true },
  {
    to: '/student/new-complaint',
    label: 'Submit Complaint',
    icon: PlusCircle,
  },
  { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/student/profile', label: 'My Profile', icon: UserCircle },
];

export function StudentLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={STUDENT_NAV}>
      {children}
    </DashboardLayout>
  );
}
