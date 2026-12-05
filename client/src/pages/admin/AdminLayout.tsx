import React from 'react';
import {
  ClipboardList,
  LayoutDashboard,
  Settings,
  Users,
  Wrench,
} from 'lucide-react';
import {
  DashboardLayout,
  type NavSection,
} from '../../components/DashboardLayout';

const ADMIN_NAV_SECTIONS: NavSection[] = [
  {
    section: 'Overview',
    items: [
      {
        to: '/admin/dashboard',
        label: 'Analytics Dashboard',
        icon: LayoutDashboard,
        end: true,
      },
    ],
  },
  {
    section: 'Operations',
    items: [
      {
        to: '/admin/complaints',
        label: 'All Complaints',
        icon: ClipboardList,
      },
    ],
  },
  {
    section: 'Directory',
    items: [
      { to: '/admin/staff', label: 'Maintenance Staff', icon: Wrench },
      { to: '/admin/users', label: 'Student & User Accounts', icon: Users },
    ],
  },
  {
    section: 'System',
    items: [
      {
        to: '/admin/settings',
        label: 'Profile & Settings',
        icon: Settings,
      },
    ],
  },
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
    <DashboardLayout
      title={title}
      subtitle={subtitle}
      navSections={ADMIN_NAV_SECTIONS}
    >
      {children}
    </DashboardLayout>
  );
}
