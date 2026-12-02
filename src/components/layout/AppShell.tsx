import React, { useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Compass,
  FileText,
  FolderGit2,
  Globe,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Mic,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  UserCircle2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCareerData } from '../../context/CareerDataContext';
import { useTheme } from '../../context/ThemeContext';
import { DEMO_IMAGES } from '../../data/demoData';
import type { UserRole } from '../../types/career';
import { CareerAgentWidget } from '../common/CareerAgentWidget';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/discovery', label: 'Career Discovery', icon: Compass },
  { to: '/roadmap', label: 'Career Roadmap', icon: Map },
  { to: '/learning', label: 'Learning Hub', icon: BookOpen },
  { to: '/skill-gap', label: 'Skill Gap Analyzer', icon: BarChart3 },
  { to: '/projects', label: 'Projects & Builder', icon: FolderGit2 },
  { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
  { to: '/resume', label: 'Resume Studio', icon: FileText },
  { to: '/interview', label: 'Mock Interviews', icon: Mic },
  { to: '/achievements', label: 'XP & Badges', icon: Trophy },
  { to: '/portfolio/aarav-sharma', label: 'Public Portfolio', icon: Globe },
];

const ROUTE_TITLES: Record<string, string> = {
  '/dashboard': 'Student Dashboard',
  '/discovery': 'AI Career Discovery',
  '/roadmap': 'AI Career Roadmap',
  '/learning': 'AI Learning & Upskilling',
  '/skill-gap': 'AI Skill Gap Analyzer',
  '/projects': 'AI Project Builder & Showcase',
  '/opportunities': 'Opportunity Discovery & Tracker',
  '/resume': 'AI Resume Builder & Analyzer',
  '/interview': 'AI Interview Preparation Studio',
  '/achievements': 'XP, Badges & Weekly Challenges',
  '/mentor': 'Mentor Workspace',
  '/admin': 'Administrator Console',
  '/profile': 'Profile & Preferences',
  '/onboarding': 'Career Onboarding Wizard',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const { authMode, demoRole, setDemoRole, signOutAll } = useAuth();
  const { profile, effectiveRole, portfolioConfig, readiness, gamification } = useCareerData();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = STUDENT_NAV.map((item) =>
    item.label === 'Public Portfolio'
      ? { ...item, to: `/portfolio/${portfolioConfig.slug}` }
      : item
  );

  const pageTitle =
    ROUTE_TITLES[location.pathname] ??
    (location.pathname.startsWith('/portfolio/') ? 'Public Portfolio' : 'CareerOS Workspace');

  const handleSignOut = async () => {
    await signOutAll();
    navigate('/');
  };

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Workspace navigation" className="flex-1 min-h-0 px-3 py-3 space-y-0.5 overflow-y-auto">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => isMobile && setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-white border border-[#7C5CFC]/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#172238]'
              }`
            }
            title={collapsed && !isMobile ? item.label : undefined}
          >
            <Icon className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
          </NavLink>
        );
      })}

      <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800/80 space-y-1">
        {(effectiveRole === 'mentor' || effectiveRole === 'admin' || authMode === 'demo') && (
          <NavLink
            to="/mentor"
            onClick={() => isMobile && setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE] border border-[#22D3EE]/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#172238]'
              }`
            }
          >
            <Users className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">Mentor View</span>}
          </NavLink>
        )}

        {(effectiveRole === 'admin' || authMode === 'demo') && (
          <NavLink
            to="/admin"
            onClick={() => isMobile && setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#22D3EE]/15 text-[#0891B2] dark:text-[#22D3EE] border border-[#22D3EE]/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#172238]'
              }`
            }
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {(!collapsed || isMobile) && <span className="truncate">Admin Console</span>}
          </NavLink>
        )}

        <NavLink
          to="/profile"
          onClick={() => isMobile && setMobileOpen(false)}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? 'bg-[#7C5CFC]/15 text-[#7C5CFC] dark:text-white border border-[#7C5CFC]/30'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#172238]'
            }`
          }
        >
          <UserCircle2 className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span className="truncate">Profile & Settings</span>}
        </NavLink>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen flex overflow-x-hidden bg-slate-50 text-slate-900 dark:bg-[#0B1020] dark:text-[#F8FAFC]">
      {/* Skip to Main Content Link for Keyboard Accessibility (WCAG 2.4.1) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#7C5CFC] focus:text-white focus:rounded-lg focus:shadow-lg focus:outline-none font-medium text-sm transition-all"
      >
        Skip to main content
      </a>

      {/* Desktop collapsible sidebar */}
      <aside
        className={`hidden lg:flex lg:sticky lg:top-0 lg:h-screen flex-col shrink-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111A2E] transition-[width] duration-200 no-print ${
          collapsed ? 'w-[76px]' : 'w-[256px]'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800/80">
          <Link
            to="/dashboard"
            className="font-display font-bold text-lg tracking-tight text-slate-900 dark:text-white whitespace-nowrap overflow-hidden"
          >
            {collapsed ? 'C' : 'CareerOS'}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#172238] transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {renderNavLinks(false)}

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80">
          {!collapsed && (
            <div className="px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-[#172238] mb-2 space-y-1.5">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Readiness Score</p>
                <div className="flex items-baseline justify-between mt-0.5">
                  <span className="font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                    {readiness.total}/100
                  </span>
                  <span className="text-xs text-[#7C5CFC] dark:text-[#22D3EE] truncate">
                    {readiness.band}
                  </span>
                </div>
              </div>
              <Link
                to="/achievements"
                className="flex items-center justify-between pt-1.5 border-t border-slate-200 dark:border-slate-700/70 text-[11px] text-slate-600 dark:text-slate-300 hover:text-[#7C5CFC] dark:hover:text-[#22D3EE]"
              >
                <span className="font-mono">Lv.{gamification.level} · {gamification.totalXp} XP</span>
                <span>{gamification.unlockedBadgesCount}/{gamification.badges.length} Badges</span>
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#172238] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <button
            type="button"
            aria-label="Close navigation drawer"
            className="fixed inset-0 bg-slate-950/60 cursor-default border-0"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] flex flex-col bg-white dark:bg-[#111A2E] border-r border-slate-200 dark:border-slate-800 z-10 shadow-2xl">
            <div className="h-16 flex items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
              <span className="font-display font-bold text-lg text-slate-900 dark:text-white">
                CareerOS
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNavLinks(true)}
            <div className="p-3 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-slate-100 dark:hover:bg-[#172238]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 flex items-center justify-between gap-4 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-md no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#172238]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Link to="/dashboard" className="hover:text-slate-900 dark:hover:text-white whitespace-nowrap">
                  CareerOS
                </Link>
                <span aria-hidden="true">/</span>
                <span className="truncate text-slate-700 dark:text-slate-200 font-medium">
                  {pageTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {authMode === 'demo' && (
              <div className="hidden sm:flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <label htmlFor="demo-role-select" className="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Demo Mode · Role:
                </label>
                <select
                  id="demo-role-select"
                  value={demoRole}
                  onChange={(e) => {
                    const role = e.target.value as UserRole;
                    setDemoRole(role);
                    if (role === 'mentor') navigate('/mentor');
                    else if (role === 'admin') navigate('/admin');
                    else navigate('/dashboard');
                  }}
                  className="bg-slate-100 dark:bg-[#172238] border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#7C5CFC]"
                >
                  <option value="student">Student</option>
                  <option value="mentor">Mentor</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#172238] transition-colors shrink-0"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <Link
              to="/profile"
              className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-[#172238] transition-colors shrink-0"
            >
              <img
                src={profile.avatarUrl || DEMO_IMAGES.avatarLead}
                alt={profile.fullName}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                width={24}
                height={24}
                className="w-6 h-6 rounded-full object-cover"
              />
              <span className="hidden md:inline text-xs font-medium text-slate-800 dark:text-slate-200 max-w-[120px] truncate">
                {profile.fullName}
              </span>
            </Link>
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 max-w-[1440px] w-full mx-auto focus:outline-none">
          {children}
        </main>
      </div>

      <CareerAgentWidget />
    </div>
  );
}
