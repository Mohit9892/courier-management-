import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { BookingPage } from './pages/BookingPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { HomePage } from './pages/HomePage';
import { StaffDashboard } from './pages/StaffDashboard';
import { TrackPage } from './pages/TrackPage';
import type { AppView } from './types';

function AppShell() {
  const { user } = useAuth();
  const [view, setView] = useState<AppView>('home');
  const [trackingId, setTrackingId] = useState('SWF-849201');
  const [returnToBooking, setReturnToBooking] = useState(false);

  const navigate = (nextView: AppView, sectionId?: string) => {
    setReturnToBooking(false);
    setView(nextView);
    if (sectionId) {
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTrackFromHome = (id: string) => {
    setTrackingId(id);
    navigate('track');
  };

  const renderView = () => {
    if (view === 'customer-dashboard') {
      return user ? (
        <CustomerDashboard onNavigate={navigate} />
      ) : (
        <AuthPage onSuccess={navigate} defaultRole="customer" />
      );
    }
    if (view === 'staff-dashboard') {
      return user?.role === 'staff' || user?.role === 'admin' ? (
        <StaffDashboard onNavigate={navigate} />
      ) : (
        <AuthPage onSuccess={navigate} defaultRole="staff" />
      );
    }
    if (view === 'admin-dashboard') {
      return user?.role === 'admin' ? (
        <AdminDashboard onNavigate={navigate} />
      ) : (
        <AuthPage onSuccess={navigate} defaultRole="admin" />
      );
    }
    if (view === 'track') {
      return <TrackPage initialTrackingId={trackingId} />;
    }
    if (view === 'book') {
      return (
        <BookingPage
          onNavigate={navigate}
          onTrackCreated={handleTrackFromHome}
          onRequireAuth={() => {
            setReturnToBooking(true);
            setView('auth');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      );
    }
    if (view === 'auth') {
      return <AuthPage onSuccess={navigate} returnToBooking={returnToBooking} />;
    }
    return <HomePage onTrackSubmit={handleTrackFromHome} onNavigate={navigate} />;
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Navbar currentView={view} onNavigate={navigate} />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </MotionConfig>
  );
}
