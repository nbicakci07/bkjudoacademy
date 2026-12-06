import React, { Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { ToastContainer } from './components/ToastContainer';
import { RoleLoginModal } from './components/RoleLoginModal';
import { VisitorLandingPage } from './components/VisitorLandingPage';

// Performance: Code-splitting and on-demand lazy loading for management tabs
const DashboardTab = React.lazy(() => import('./tabs/DashboardTab').then(m => ({ default: m.DashboardTab })));
const MembersTab = React.lazy(() => import('./tabs/MembersTab').then(m => ({ default: m.MembersTab })));
const AiWorkoutTab = React.lazy(() => import('./tabs/AiWorkoutTab').then(m => ({ default: m.AiWorkoutTab })));
const PaymentsTab = React.lazy(() => import('./tabs/PaymentsTab').then(m => ({ default: m.PaymentsTab })));
const ScheduleTab = React.lazy(() => import('./tabs/ScheduleTab').then(m => ({ default: m.ScheduleTab })));
const InstructorsTab = React.lazy(() => import('./tabs/InstructorsTab').then(m => ({ default: m.InstructorsTab })));
const BodyMeasurementTab = React.lazy(() => import('./tabs/BodyMeasurementTab').then(m => ({ default: m.BodyMeasurementTab })));
const WhatsappTab = React.lazy(() => import('./tabs/WhatsappTab').then(m => ({ default: m.WhatsappTab })));
const ReportsTab = React.lazy(() => import('./tabs/ReportsTab').then(m => ({ default: m.ReportsTab })));
const BackupTab = React.lazy(() => import('./tabs/BackupTab').then(m => ({ default: m.BackupTab })));
const SettingsTab = React.lazy(() => import('./tabs/SettingsTab').then(m => ({ default: m.SettingsTab })));
const MediaTab = React.lazy(() => import('./tabs/MediaTab').then(m => ({ default: m.MediaTab })));
const ContactMessagesTab = React.lazy(() => import('./tabs/ContactMessagesTab').then(m => ({ default: m.ContactMessagesTab })));

const TabLoadingFallback = () => (
  <div className="flex items-center justify-center p-12 w-full text-slate-400">
    <div className="flex flex-col items-center space-y-3">
      <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs font-medium text-slate-400">Modül Yükleniyor...</span>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { activeTab, setActiveTab, userSession, isVisitorView, isAuthenticated, setIsAuthModalOpen, isLoading } = useApp();

  React.useEffect(() => {
    if (!isVisitorView && !isAuthenticated) {
      setIsAuthModalOpen(true);
    }
  }, [isVisitorView, isAuthenticated, setIsAuthModalOpen]);

  // Enforce tab security for instructor & branch_admin roles
  React.useEffect(() => {
    if (userSession.role === 'instructor') {
      if (activeTab !== 'members' && activeTab !== 'schedule' && activeTab !== 'ai-workout' && activeTab !== 'body') {
        setActiveTab('members');
      }
    } else if (userSession.role === 'branch_admin') {
      if (activeTab === 'settings' || activeTab === 'reports' || activeTab === 'media' || activeTab === 'backup') {
        setActiveTab('dashboard');
      }
    }
  }, [userSession.role, activeTab, setActiveTab]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-100">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs font-semibold text-amber-400">BK Judo Academy Sistem Verileri Yükleniyor...</p>
        </div>
      </div>
    );
  }

  if (isVisitorView) {
    return (
      <>
        <VisitorLandingPage />
        <RoleLoginModal />
        <ToastContainer />
      </>
    );
  }

  // Security Gate: If not visitor view AND not authenticated, render ONLY the Login Gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        <RoleLoginModal />
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen w-full max-w-full overflow-x-hidden">
      <Navbar />

      <div className="flex-1 flex flex-col lg:flex-row w-full min-w-0 max-w-full">
        <Sidebar />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full min-w-0 overflow-x-hidden">
          <Suspense fallback={<TabLoadingFallback />}>
            {activeTab === 'dashboard' && <DashboardTab />}
            {activeTab === 'members' && <MembersTab />}
            {activeTab === 'instructors' && <InstructorsTab />}
            {activeTab === 'schedule' && <ScheduleTab />}
            {activeTab === 'payments' && <PaymentsTab />}
            {activeTab === 'reports' && <ReportsTab />}
            {activeTab === 'body' && <BodyMeasurementTab />}
            {activeTab === 'ai-workout' && <AiWorkoutTab />}
            {activeTab === 'whatsapp' && <WhatsappTab />}
            {activeTab === 'contact-messages' && <ContactMessagesTab />}
            {activeTab === 'media' && <MediaTab />}
            {activeTab === 'backup' && <BackupTab />}
            {activeTab === 'settings' && <SettingsTab />}
          </Suspense>
        </main>
      </div>

      <RoleLoginModal />
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
