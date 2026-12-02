/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ConfirmDialog, ToastContainer } from './components/common/FeedbackOverlays';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CareerDataProvider, useCareerData } from './context/CareerDataContext';
import { ThemeProvider } from './context/ThemeContext';
import type { UserRole } from './types/career';

const AppShell = React.lazy(() => import('./components/layout/AppShell').then((m) => ({ default: m.AppShell })));

const LandingPage = React.lazy(() => import('./pages/LandingPage'));
const AuthPage = React.lazy(() => import('./pages/AuthPage'));
const PortfolioPage = React.lazy(() => import('./pages/PortfolioPage'));
const OnboardingPage = React.lazy(() => import('./pages/OnboardingPage'));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage'));
const DiscoveryPage = React.lazy(() => import('./pages/DiscoveryPage'));
const RoadmapPage = React.lazy(() => import('./pages/RoadmapPage'));
const LearningPage = React.lazy(() => import('./pages/LearningPage'));
const SkillGapPage = React.lazy(() => import('./pages/SkillGapPage'));
const ProjectsPage = React.lazy(() => import('./pages/ProjectsPage'));
const OpportunitiesPage = React.lazy(() => import('./pages/OpportunitiesPage'));
const ResumePage = React.lazy(() => import('./pages/ResumePage'));
const InterviewPage = React.lazy(() => import('./pages/InterviewPage'));
const AchievementsPage = React.lazy(() => import('./pages/AchievementsPage'));
const ProfilePage = React.lazy(() => import('./pages/ProfilePage'));
const MentorWorkspacePage = React.lazy(() => import('./pages/RoleWorkspacesPage').then(m => ({ default: m.MentorWorkspacePage })));
const AdminConsolePage = React.lazy(() => import('./pages/RoleWorkspacesPage').then(m => ({ default: m.AdminConsolePage })));

function ProtectedWorkspace({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const { authReady, isAuthenticated, authMode } = useAuth();
  const { effectiveRole } = useCareerData();

  if (!authReady && authMode !== 'demo') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1020] text-slate-300 text-sm">
        Loading CareerOS workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles && authMode !== 'demo' && !allowedRoles.includes(effectiveRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <AppShell>{children}</AppShell>;
}

function PublicOrWorkspacePortfolio() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return (
      <AppShell>
        <PortfolioPage />
      </AppShell>
    );
  }
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1020] text-slate-900 dark:text-slate-100">
      <header className="border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B1020]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="font-display font-bold text-base text-slate-900 dark:text-white">
            CareerOS
          </Link>
          <Link
            to="/auth"
            className="px-3.5 py-1.5 rounded-lg bg-[#7C5CFC] text-white text-xs font-medium hover:bg-[#6A48F5]"
          >
            Build Your Portfolio
          </Link>
        </div>
      </header>
      <main className="p-4 sm:p-8">
        <PortfolioPage />
      </main>
    </div>
  );
}

function AutostartHandler() {
  const navigate = useNavigate();
  const { enterDemoMode } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && window.location.pathname === '/') {
      enterDemoMode('student');
      navigate('/dashboard', { replace: true });
    }
  }, [enterDemoMode, navigate]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <CareerDataProvider>
            <BrowserRouter>
              <AutostartHandler />
              <ToastContainer />
              <ConfirmDialog />
              <React.Suspense
                fallback={
                  <div className="min-h-screen flex items-center justify-center bg-[#0B1020] text-slate-300 text-sm">
                    Loading CareerOS...
                  </div>
                }
              >
                <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route path="/portfolio/:slug" element={<PublicOrWorkspacePortfolio />} />

                <Route
                  path="/onboarding"
                  element={
                    <ProtectedWorkspace>
                      <OnboardingPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedWorkspace>
                      <DashboardPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/discovery"
                  element={
                    <ProtectedWorkspace>
                      <DiscoveryPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/roadmap"
                  element={
                    <ProtectedWorkspace>
                      <RoadmapPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/learning"
                  element={
                    <ProtectedWorkspace>
                      <LearningPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/skill-gap"
                  element={
                    <ProtectedWorkspace>
                      <SkillGapPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/projects"
                  element={
                    <ProtectedWorkspace>
                      <ProjectsPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/opportunities"
                  element={
                    <ProtectedWorkspace>
                      <OpportunitiesPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/resume"
                  element={
                    <ProtectedWorkspace>
                      <ResumePage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/interview"
                  element={
                    <ProtectedWorkspace>
                      <InterviewPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/achievements"
                  element={
                    <ProtectedWorkspace>
                      <AchievementsPage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/mentor"
                  element={
                    <ProtectedWorkspace allowedRoles={['mentor', 'admin']}>
                      <MentorWorkspacePage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedWorkspace allowedRoles={['admin']}>
                      <AdminConsolePage />
                    </ProtectedWorkspace>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedWorkspace>
                      <ProfilePage />
                    </ProtectedWorkspace>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </React.Suspense>
            </BrowserRouter>
          </CareerDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
