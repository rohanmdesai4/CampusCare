import React from 'react';
import { ClipboardCheck, LayoutDashboard } from 'lucide-react';
import {
  DashboardLayout,
  type NavItem,
} from '../../components/DashboardLayout';

const STAFF_NAV: NavItem[] = [
  { to: '/staff', label: 'Assigned Tasks', icon: LayoutDashboard, end: true },
  { to: '/staff/complaints', label: 'Work Queue', icon: ClipboardCheck },
];

export function StaffLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={STAFF_NAV}>
      {children}
    </DashboardLayout>
  );
}
