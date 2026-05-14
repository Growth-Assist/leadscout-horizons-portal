import React, { useEffect } from 'react';
import { Route, Routes, BrowserRouter as Router, Navigate } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext.jsx';
import ProtectedRoute from '@/components/ProtectedRoute.jsx';
import ScrollToTop from '@/components/ScrollToTop.jsx';
import LoginPage from '@/pages/LoginPage.jsx';
import AuthCallbackPage from '@/pages/AuthCallbackPage.jsx';
import MFASetupPage from '@/pages/MFASetupPage.jsx';
import MFAChallengePage from '@/pages/MFAChallengePage.jsx';
import OverviewDashboard from '@/pages/OverviewDashboard.jsx';
import BriefsPage from '@/pages/BriefsPage.jsx';
import BriefDetailPage from '@/pages/BriefDetailPage.jsx';
import ICPProfilePage from '@/pages/ICPProfilePage.jsx';
import ScoringTransparencyPage from '@/pages/ScoringTransparencyPage.jsx';
import AnalyticsPage from '@/pages/AnalyticsPage.jsx';
import ExportsPage from '@/pages/ExportsPage.jsx';
import ClientContextPage from '@/pages/ClientContextPage.jsx';

function App() {
  // Ensure dark mode is applied globally
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="dark bg-background text-foreground min-h-screen">
      <AuthProvider>
        <Router>
          <ScrollToTop />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="/mfa-setup" element={<MFASetupPage />} />
            <Route path="/mfa-challenge" element={<MFAChallengePage />} />
            
            <Route path="/overview" element={
              <ProtectedRoute>
                <OverviewDashboard />
              </ProtectedRoute>
            } />
            <Route path="/briefs" element={
              <ProtectedRoute>
                <BriefsPage />
              </ProtectedRoute>
            } />
            <Route path="/briefs/:companyId" element={
              <ProtectedRoute>
                <BriefDetailPage />
              </ProtectedRoute>
            } />
            <Route path="/icp-profile" element={
              <ProtectedRoute>
                <ICPProfilePage />
              </ProtectedRoute>
            } />
            <Route path="/client-context" element={
              <ProtectedRoute>
                <ClientContextPage />
              </ProtectedRoute>
            } />
            <Route path="/scoring-transparency" element={
              <ProtectedRoute>
                <ScoringTransparencyPage />
              </ProtectedRoute>
            } />
            <Route path="/analytics" element={
              <ProtectedRoute>
                <AnalyticsPage />
              </ProtectedRoute>
            } />
            <Route path="/exports" element={
              <ProtectedRoute>
                <ExportsPage />
              </ProtectedRoute>
            } />
            <Route path="/" element={<Navigate to="/overview" replace />} />
            <Route path="*" element={<Navigate to="/overview" replace />} />
          </Routes>
        </Router>
      </AuthProvider>
    </div>
  );
}

export default App;