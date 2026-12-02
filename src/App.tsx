/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useEffect } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ConfirmDialog, ToastContainer } from './components/common/FeedbackOverlays';
import { AppShell } from './components/layout/AppShell';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CareerDataProvider, useCareerData } from './context/CareerDataContext';
import { ThemeProvider } from './context/ThemeContext';
import AuthPage from './pages/AuthPage';
import AchievementsPage from './pages/AchievementsPage';
import DashboardPage from './pages/DashboardPage';
import DiscoveryPage from './pages/DiscoveryPage';
import InterviewPage from './pages/InterviewPage';
import LandingPage from './pages/LandingPage';
import LearningPage from './pages/LearningPage';
import OnboardingPage from './pages/OnboardingPage';
import OpportunitiesPage from './pages/OpportunitiesPage';
import PortfolioPage from './pages/PortfolioPage';
import ProfilePage from './pages/ProfilePage';
import ProjectsPage from './pages/ProjectsPage';
import ResumePage from './pages/ResumePage';
import RoadmapPage from './pages/RoadmapPage';
import { AdminConsolePage, MentorWorkspacePage } from './pages/RoleWorkspacesPage';
import SkillGapPage from './pages/SkillGapPage';
import type { UserRole } from './types/career';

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
            </BrowserRouter>
          </CareerDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
