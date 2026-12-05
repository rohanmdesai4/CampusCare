import React from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  Users,
  Wrench,
} from 'lucide-react';
import {
  DashboardLayout,
  type NavItem,
} from '../../components/DashboardLayout';

const ADMIN_NAV: NavItem[] = [
  {
    to: '/admin/dashboard',
    label: 'Analytics Dashboard',
    icon: LayoutDashboard,
    end: true,
  },
  { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList },
  { to: '/admin/staff', label: 'Maintenance Staff', icon: Wrench },
  { to: '/admin/users', label: 'Student & User Accounts', icon: Users },
];

export function AdminLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <DashboardLayout title={title} subtitle={subtitle} navItems={ADMIN_NAV}>
      {children}
    </DashboardLayout>
  );
}
