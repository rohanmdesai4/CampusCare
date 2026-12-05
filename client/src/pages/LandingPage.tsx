import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface PublicStats {
  totalComplaints: number;
  resolvedComplaints: number;
  activeStudents: number;
}

export function LandingPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    message: '',
  });

  useEffect(() => {
    fetch('/api/public/stats')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PublicStats | null) => {
        if (data) setStats(data);
      })
      .catch(() => {
        // Ignore transient public stats errors
      });
  }, []);

  const portalLink =
    user?.role === 'admin'
      ? '/admin/dashboard'
      : user?.role === 'staff'
        ? '/staff'
        : '/student';

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim()) return;
    showToast(
      'Message Received',
      'success',
      'Thank you for reaching out to CampusCare Facilities Support. Our team will respond shortly.'
    );
    setContactForm({ name: '', email: '', message: '' });
  };

  return (
    <div id="home" className="min-h-screen bg-white text-slate-900">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" aria-label="CampusCare Home">
            <Logo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a href="#home" className="hover:text-[#0F294A] transition-colors">
              Home
            </a>
            <a href="#about" className="hover:text-[#0F294A] transition-colors">
              About
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0F294A] transition-colors"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-[#0F294A] transition-colors"
            >
              Features
            </a>
            <a
              href="#benefits"
              className="hover:text-[#0F294A] transition-colors"
            >
              Benefits
            </a>
            <a
              href="#contact"
              className="hover:text-[#0F294A] transition-colors"
            >
              Contact
            </a>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <Link
                to={portalLink}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F294A] hover:bg-[#163a66] text-white text-sm font-semibold shadow-sm transition-all"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3.5 py-2 rounded-xl text-sm font-semibold text-[#0F294A] hover:bg-slate-100 transition-colors"
                >
                  Student Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0EA5E9] hover:bg-sky-600 text-white text-sm font-semibold shadow-sm shadow-sky-500/25 transition-all"
                >
                  Student Registration
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Nav */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3 animate-fade-up">
            <div className="flex flex-col space-y-2 text-sm font-medium text-slate-700">
              {[
                ['#home', 'Home'],
                ['#about', 'About'],
                ['#how-it-works', 'How It Works'],
                ['#features', 'Features'],
                ['#benefits', 'Benefits'],
                ['#contact', 'Contact'],
              ].map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-1.5 hover:text-[#0F294A]"
                >
                  {label}
                </a>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Link
                to="/login"
                className="text-center px-3 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 text-[#0F294A]"
              >
                Student Login
              </Link>
              <Link
                to="/register"
                className="text-center px-3 py-2.5 rounded-xl text-sm font-semibold bg-[#0EA5E9] text-white"
              >
                Student Registration
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#091A32] via-[#0F294A] to-[#163A66] text-white">
        <div className="absolute inset-0 opacity-25 pointer-events-none overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-sky-400 blur-3xl animate-float-slow" />
          <div className="absolute bottom-0 left-10 w-72 h-72 rounded-full bg-sky-500 blur-3xl animate-float-slow" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-sky-300 text-xs font-semibold tracking-wide uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              Smart Campus Complaint & Maintenance Platform
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.25rem] font-extrabold leading-tight tracking-tight">
              Making Every Campus Better,{' '}
              <span className="text-sky-300">One Complaint at a Time.</span>
            </h1>

            <p className="text-slate-200 text-base sm:text-lg max-w-2xl leading-relaxed">
              A unified digital portal connecting students, campus
              administrators, and maintenance teams. Report facility issues with
              real GPS pins, interactive OpenStreetMap views, photo evidence,
              and live 5-stage resolution tracking.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#0EA5E9] hover:bg-sky-400 text-white font-semibold text-sm shadow-lg shadow-sky-500/30 transition-all hover:-translate-y-0.5"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white text-[#0F294A] hover:bg-slate-100 font-semibold text-sm shadow-sm transition-all hover:-translate-y-0.5"
              >
                Student Login
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span>Campus Personnel Portals:</span>
              <Link
                to="/staff/login"
                className="inline-flex items-center gap-1 text-sky-300 hover:text-white underline underline-offset-4"
              >
                <Wrench className="h-3.5 w-3.5" />
                Staff Login
              </Link>
              <span>·</span>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1 text-sky-300 hover:text-white underline underline-offset-4"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin Portal
              </Link>
            </div>

            {/* Live Database Statistics */}
            <div className="grid grid-cols-3 gap-4 pt-6 border-t border-white/10 max-w-lg">
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-2xl sm:text-3xl font-extrabold text-white">
                  {stats ? stats.totalComplaints : '—'}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Total Complaints
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-2xl sm:text-3xl font-extrabold text-emerald-300">
                  {stats ? stats.resolvedComplaints : '—'}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Resolved Complaints
                </p>
              </div>
              <div className="bg-white/5 rounded-2xl p-3.5 border border-white/10">
                <p className="text-2xl sm:text-3xl font-extrabold text-sky-300">
                  {stats ? stats.activeStudents : '—'}
                </p>
                <p className="text-xs text-slate-300 mt-0.5">
                  Active Students
                </p>
              </div>
            </div>
          </div>

          {/* Campus Illustration Card */}
          <div className="lg:col-span-5">
            <div className="relative bg-white/10 backdrop-blur-md border border-white/20 rounded-3xl p-5 sm:p-6 shadow-2xl">
              <svg
                viewBox="0 0 460 340"
                className="w-full h-auto rounded-2xl bg-gradient-to-b from-sky-50 to-slate-100"
                xmlns="http://www.w3.org/2000/svg"
                role="img"
                aria-label="CampusCare Smart Campus Illustration"
              >
                <circle cx="385" cy="58" r="28" fill="#BAE6FD" />
                <circle cx="385" cy="58" r="18" fill="#38BDF8" />
                <path
                  d="M0 275 Q140 250 260 272 T460 262 L460 340 L0 340 Z"
                  fill="#DCFCE7"
                />
                <path
                  d="M0 295 Q180 278 330 295 T460 288 L460 340 L0 340 Z"
                  fill="#BBF7D0"
                />
                <rect
                  x="95"
                  y="115"
                  width="220"
                  height="155"
                  rx="8"
                  fill="#0F294A"
                />
                <polygon points="85,115 205,65 325,115" fill="#163A66" />
                <rect
                  x="193"
                  y="84"
                  width="24"
                  height="24"
                  rx="12"
                  fill="#38BDF8"
                />
                {[0, 1, 2, 3].map((col) =>
                  [0, 1, 2].map((row) => (
                    <rect
                      key={`${col}-${row}`}
                      x={118 + col * 48}
                      y={135 + row * 34}
                      width="28"
                      height="20"
                      rx="3"
                      fill={row === 1 && col === 2 ? '#38BDF8' : '#E2E8F0'}
                    />
                  ))
                )}
                <rect
                  x="184"
                  y="232"
                  width="42"
                  height="38"
                  rx="4"
                  fill="#0EA5E9"
                />
                <rect
                  x="35"
                  y="170"
                  width="68"
                  height="100"
                  rx="6"
                  fill="#1E4B82"
                />
                <rect x="49" y="186" width="16" height="16" rx="2" fill="#BAE6FD" />
                <rect x="73" y="186" width="16" height="16" rx="2" fill="#BAE6FD" />
                <rect x="49" y="212" width="16" height="16" rx="2" fill="#BAE6FD" />
                <rect x="73" y="212" width="16" height="16" rx="2" fill="#BAE6FD" />
                <rect x="355" y="230" width="8" height="40" fill="#78350F" />
                <circle cx="359" cy="212" r="24" fill="#16A34A" />
                <rect x="405" y="240" width="7" height="30" fill="#78350F" />
                <circle cx="408" cy="224" r="18" fill="#22C55E" />
                <g transform="translate(215, 118)">
                  <circle cx="16" cy="52" r="14" fill="#0EA5E9" fillOpacity="0.22" />
                  <path
                    d="M16 4C8.27 4 2 10.27 2 18C2 28.5 16 46 16 46C16 46 30 28.5 30 18C30 10.27 23.73 4 16 4Z"
                    fill="#EA580C"
                    stroke="white"
                    strokeWidth="2.5"
                  />
                  <circle cx="16" cy="18" r="5.5" fill="white" />
                </g>
                <rect
                  x="275"
                  y="148"
                  width="160"
                  height="64"
                  rx="12"
                  fill="white"
                  stroke="#CBD5E1"
                />
                <circle cx="297" cy="172" r="9" fill="#DCFCE7" />
                <path
                  d="M293 172L296 175L302 169"
                  stroke="#16A34A"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <text
                  x="313"
                  y="170"
                  fontSize="10"
                  fontWeight="700"
                  fill="#0F294A"
                >
                  GPS & Map Ready
                </text>
                <text x="313" y="183" fontSize="9" fill="#64748B">
                  Block A · Room 204
                </text>
                <rect
                  x="290"
                  y="193"
                  width="128"
                  height="7"
                  rx="3.5"
                  fill="#E0F2FE"
                />
                <rect
                  x="290"
                  y="193"
                  width="92"
                  height="7"
                  rx="3.5"
                  fill="#0EA5E9"
                />
              </svg>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white/10 rounded-xl p-3 border border-white/10 flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 text-sky-300 shrink-0" />
                  <span>Leaflet + OpenStreetMap Pin</span>
                </div>
                <div className="bg-white/10 rounded-xl p-3 border border-white/10 flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-emerald-300 shrink-0" />
                  <span>Verified Role-Based Access</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 lg:py-20 bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              About CampusCare
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F294A]">
              Modernizing Campus Infrastructure Care
            </h2>
            <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
              CampusCare replaces manual paper registers and scattered emails
              with structured digital complaints, GPS coordinates, photo
              evidence, maintenance dispatch workflows, and real-time audit
              transparency.
            </p>
          </div>

          <div className="mt-12 grid md:grid-cols-3 gap-6">
            {[
              {
                icon: Building2,
                title: 'Built for Real Campuses',
                desc: 'Captures building, floor, room number, and exact GPS or map-pinned coordinates so maintenance teams locate issues immediately.',
              },
              {
                icon: Lock,
                title: 'Privacy & Role Security',
                desc: 'Students view only their complaints, staff view assigned tasks, and administrators oversee campus-wide operations.',
              },
              {
                icon: BarChart3,
                title: 'Actionable Analytics',
                desc: 'Interactive Recharts dashboards expose category bottlenecks, high-priority queues, and resolution turnaround times.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-bold text-[#0F294A]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F294A] mt-2">
              From Issue Report to Verified Resolution
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                title: 'Report with Photos & GPS',
                desc: 'Students select a category, upload issue photos, and detect GPS or pin the location on OpenStreetMap.',
              },
              {
                step: '02',
                title: 'Admin Review & Dispatch',
                desc: 'Administrators receive instant alerts, inspect coordinates, and assign the right maintenance technician.',
              },
              {
                step: '03',
                title: 'On-Site Staff Execution',
                desc: 'Maintenance staff view the location map, update work progress notes, and upload completion photos.',
              },
              {
                step: '04',
                title: 'Verified Closure',
                desc: 'Admins mark the complaint Resolved and students receive live notifications across all 5 tracking stages.',
              },
            ].map((s) => (
              <div
                key={s.step}
                className="relative bg-[#F5F7FA] rounded-2xl p-6 border border-slate-200/70 hover:border-sky-300 transition-colors"
              >
                <span className="inline-flex items-center justify-center h-9 px-3 rounded-lg bg-[#0F294A] text-sky-300 text-xs font-bold">
                  Step {s.step}
                </span>
                <h3 className="text-base font-bold text-[#0F294A] mt-4">
                  {s.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section id="features" className="py-16 lg:py-20 bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              Main Features
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F294A] mt-2">
              Everything Required for Smart Campus Care
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: MapPin,
                title: 'Browser GPS & Interactive Maps',
                desc: 'Detects real coordinates with accuracy telemetry, OpenStreetMap campus search, and drag-to-adjust map pinning.',
              },
              {
                icon: ClipboardList,
                title: 'Comprehensive Categories',
                desc: 'Covers Electrical, Plumbing, Cleaning, Classroom, Furniture, Wi-Fi & Internet, Laboratory, Washroom, and Other.',
              },
              {
                icon: Bell,
                title: 'Real-Time Notifications',
                desc: 'Instant in-app alerts via Server-Sent Events plus optional SMTP email notifications on every status update.',
              },
              {
                icon: Wrench,
                title: 'Maintenance Staff Portal',
                desc: 'Dedicated technician dashboard for viewing assigned tickets, navigating to map pins, and uploading repair proof.',
              },
              {
                icon: BarChart3,
                title: 'Interactive Charts & CSV Export',
                desc: 'Visualizes category, status, monthly trend, and resolution metrics with one-click CSV report downloads.',
              },
              {
                icon: Clock,
                title: '5-Stage Visual Tracking',
                desc: 'Clear progress pipeline from Submitted → Under Review → Assigned → In Progress → Resolved.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs hover:shadow-md transition-all"
                >
                  <div className="h-10 w-10 rounded-xl bg-[#0F294A] text-sky-300 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-[#0F294A]">
                    {f.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="py-16 lg:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              Benefits
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0F294A] mt-2">
              Designed for Students & Administration Alike
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-gradient-to-br from-[#0F294A] to-[#163A66] text-white rounded-3xl p-8 shadow-lg">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-sky-300 text-xs font-semibold mb-4">
                <Users className="h-3.5 w-3.5" />
                For Students
              </div>
              <h3 className="text-2xl font-bold mb-5">
                Fast, Transparent Issue Reporting
              </h3>
              <ul className="space-y-3 text-sm text-slate-200">
                {[
                  'Submit complaints in under a minute with multiple photos.',
                  'Automatic unique Complaint ID (e.g., CC-2026-0001) for tracking.',
                  'One-click GPS capture with interactive OpenStreetMap confirmation.',
                  'Visual 5-stage progress tracker, staff details, and admin remarks.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-sky-400 mt-0.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#F5F7FA] rounded-3xl p-8 border border-slate-200">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 text-[#0F294A] text-xs font-semibold mb-4">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-600" />
                For College Administration
              </div>
              <h3 className="text-2xl font-bold text-[#0F294A] mb-5">
                Centralized Control & Accountability
              </h3>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  'Search, filter, and sort every campus ticket by ID, student, category, priority, or date.',
                  'Inspect exact reported GPS pins and uploaded photos before dispatching teams.',
                  'Manage student accounts, maintenance staff workloads, and role permissions.',
                  'Export CSV reports and monitor monthly trends and resolution speeds.',
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 lg:py-20 bg-[#F5F7FA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-600">
              Contact Facilities Desk
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F294A]">
              Need Help or Campus Onboarding?
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Reach out to the CampusCare maintenance administration desk for
              emergencies, account assistance, or department integrations.
            </p>
            <div className="space-y-3 text-sm text-slate-700 pt-2">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-600">
                  <Mail className="h-4 w-4" />
                </div>
                <span>facilities-helpdesk@campuscare.edu</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-600">
                  <Phone className="h-4 w-4" />
                </div>
                <a
                  href="tel:+919986727511"
                  className="hover:text-[#0F294A] font-medium"
                >
                  +91 9986727511 (24/7 Campus Maintenance)
                </a>
              </div>
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-600">
                  <Building2 className="h-4 w-4" />
                </div>
                <span>Administrative Block, Ground Floor, Room 102</span>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-4"
          >
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) =>
                    setContactForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Enter full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Campus Email
                </label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) =>
                    setContactForm((f) => ({ ...f, email: e.target.value }))
                  }
                  placeholder="student@college.edu"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                required
                value={contactForm.message}
                onChange={(e) =>
                  setContactForm((f) => ({ ...f, message: e.target.value }))
                }
                placeholder="How can our campus support team help?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#163a66] text-white text-sm font-semibold transition-colors"
            >
              Send Inquiry
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0F294A] text-slate-300 py-8 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Logo variant="light" size="sm" />
          <p className="text-xs text-slate-400 text-center">
            CampusCare — Making Every Campus Better, One Complaint at a Time.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
            <Link to="/login" className="hover:text-white">
              Student Login
            </Link>
            <Link to="/register" className="hover:text-white">
              Student Registration
            </Link>
            <Link to="/staff/login" className="text-slate-400 hover:text-white">
              Staff Login
            </Link>
            <Link to="/admin/login" className="text-slate-400 hover:text-white">
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
