import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import { Logo } from './Logo';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}

export interface NavSection {
  section: string;
  items: NavItem[];
}

export function DashboardLayout({
  title,
  subtitle,
  navItems,
  navSections,
  children,
}: {
  title: string;
  subtitle?: string;
  navItems?: NavItem[];
  navSections?: NavSection[];
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } =
    useNotifications();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [closedSections, setClosedSections] = useState<Record<string, boolean>>(
    {}
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  const sections: NavSection[] = navSections
    ? navSections
    : [{ section: 'Menu', items: navItems || [] }];

  const toggleSection = (name: string) => {
    setClosedSections((prev) => ({ ...prev, [name]: !prev[name] }));
  };

  const handleLogout = () => {
    const role = user?.role;
    logout();
    navigate(
      role === 'admin'
        ? '/admin/login'
        : role === 'staff'
          ? '/staff/login'
          : '/login'
    );
  };

  const roleLabel =
    user?.role === 'admin'
      ? 'Administrator'
      : user?.role === 'staff'
        ? 'Maintenance Staff'
        : 'Student';

  const renderSidebar = (isMobile = false) => {
    const compact = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#0F294A] text-white">
        <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between gap-2 h-16">
          <Link to="/" className="focus:outline-none overflow-hidden">
            {compact ? (
              <div className="h-9 w-9 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center font-display font-bold text-sky-300">
                C
              </div>
            ) : (
              <Logo variant="light" />
            )}
          </Link>
          {isMobile ? (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="text-slate-300 hover:text-white p-1.5 rounded-lg"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className="text-slate-300 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
              aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={compact ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {compact ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          )}
        </div>

        <div className="px-3 py-3.5 border-b border-white/10">
          <div
            className={`flex items-center gap-3 bg-white/5 rounded-xl p-2.5 ${
              compact ? 'justify-center' : ''
            }`}
          >
            <div className="h-9 w-9 rounded-full bg-sky-500/20 border border-sky-400/40 flex items-center justify-center text-sky-300 font-bold text-sm shrink-0">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            {!compact && (
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">
                  {user?.name}
                </p>
                <p className="text-[11px] text-sky-300 font-medium">
                  {roleLabel}
                </p>
              </div>
            )}
          </div>
        </div>

        <nav
          aria-label="Portal navigation"
          className="flex-1 px-2.5 py-4 space-y-4 overflow-y-auto"
        >
          {sections.map((grp) => {
            const isClosed = Boolean(closedSections[grp.section]);
            return (
              <div key={grp.section} className="space-y-1">
                {!compact && sections.length > 1 && (
                  <button
                    type="button"
                    onClick={() => toggleSection(grp.section)}
                    className="w-full flex items-center justify-between px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-200"
                  >
                    <span>{grp.section}</span>
                    <ChevronDown
                      className={`h-3 w-3 transition-transform ${
                        isClosed ? '-rotate-90' : ''
                      }`}
                    />
                  </button>
                )}

                {(!isClosed || compact) &&
                  grp.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        end={item.end}
                        title={compact ? item.label : undefined}
                        onClick={() => setSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                            compact ? 'justify-center' : ''
                          } ${
                            isActive
                              ? 'bg-[#0EA5E9] text-white shadow-md shadow-sky-900/30'
                              : 'text-slate-300 hover:text-white hover:bg-white/10'
                          }`
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {!compact && <span>{item.label}</span>}
                      </NavLink>
                    );
                  })}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            title={compact ? 'Sign Out' : undefined}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-200 hover:text-white hover:bg-red-500/20 border border-white/10 transition-colors"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!compact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FA]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-[#0F294A] truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 rounded-full bg-red-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotifOpen(false)}
                />
                <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden animate-fade-up">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
                    <div>
                      <p className="text-sm font-bold text-[#0F294A]">
                        Notifications
                      </p>
                      <p className="text-xs text-slate-500">
                        {unreadCount} unread updates
                      </p>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => void markAllAsRead()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-sm text-slate-500">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            if (!n.isRead) void markAsRead(n.id);
                            if (n.complaintId) {
                              const base =
                                user?.role === 'admin'
                                  ? '/admin/complaints'
                                  : user?.role === 'staff'
                                    ? '/staff/complaints'
                                    : '/student/complaints';
                              navigate(`${base}/${n.complaintId}`);
                              setNotifOpen(false);
                            }
                          }}
                          className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                            !n.isRead ? 'bg-sky-50/50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-semibold text-slate-900">
                              {n.title}
                            </p>
                            {!n.isRead && (
                              <span className="h-2 w-2 rounded-full bg-sky-500 mt-1 shrink-0" />
                            )}
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
