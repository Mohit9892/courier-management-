import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { CommandPalette } from './components/CommandPalette';
import { Footer } from './components/Footer';
import type { QuotePrefill } from './components/LiveRateCalculator';
import { Navbar } from './components/Navbar';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AdminDashboard } from './pages/AdminDashboard';
import { AuthPage } from './pages/AuthPage';
import { BookingPage } from './pages/BookingPage';
import { CustomerDashboard } from './pages/CustomerDashboard';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';
import { StaffDashboard } from './pages/StaffDashboard';
import { TrackPage } from './pages/TrackPage';
import type { AppView, UserRole } from './types';

const VIEW_TO_PATH: Record<AppView, string> = {
  home: '/',
  track: '/track',
  book: '/book',
  auth: '/auth',
  'customer-dashboard': '/customer',
  'staff-dashboard': '/staff',
  'admin-dashboard': '/admin',
};

function pathToView(pathname: string): AppView {
  if (pathname.startsWith('/track')) return 'track';
  if (pathname.startsWith('/book')) return 'book';
  if (pathname.startsWith('/auth')) return 'auth';
  if (pathname.startsWith('/customer')) return 'customer-dashboard';
  if (pathname.startsWith('/staff')) return 'staff-dashboard';
  if (pathname.startsWith('/admin')) return 'admin-dashboard';
  return 'home';
}

function ProtectedRoute({
  allowedRoles,
  defaultRole,
  onSuccess,
  children,
}: {
  allowedRoles: UserRole[];
  defaultRole: UserRole;
  onSuccess: (nextView: AppView) => void;
  children: ReactNode;
}) {
  const { user, authLoading } = useAuth();

  if (authLoading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-7xl items-center justify-center px-4">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 text-sm text-slate-600 shadow-xs">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span>Restoring session...</span>
        </div>
      </div>
    );
  }

  if (!user || !allowedRoles.includes(user.role)) {
    return <AuthPage onSuccess={onSuccess} defaultRole={defaultRole} />;
  }

  return <>{children}</>;
}

function AppShell() {
  const routerNavigate = useNavigate();
  const location = useLocation();
  const view = pathToView(location.pathname);

  const [returnToBooking, setReturnToBooking] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);

  const navigate = useCallback(
    (nextView: AppView, sectionId?: string) => {
      setReturnToBooking(false);
      routerNavigate(VIEW_TO_PATH[nextView]);
      if (sectionId) {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [routerNavigate],
  );

  const handleTrackFromHome = useCallback(
    (id: string) => {
      const clean = id.trim().toUpperCase();
      setReturnToBooking(false);
      routerNavigate(clean ? `/track/${encodeURIComponent(clean)}` : '/track');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [routerNavigate],
  );

  const handleBookWithQuote = useCallback(
    (prefill: QuotePrefill) => {
      setQuotePrefill(prefill);
      navigate('book');
    },
    [navigate],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#fafaf9] text-zinc-900 transition-colors duration-300 dark:bg-zinc-950 dark:text-zinc-100">
      <div className="print:hidden">
        <Navbar
          currentView={view}
          onNavigate={navigate}
          onTrackSubmit={handleTrackFromHome}
          onOpenCommandPalette={() => setCommandOpen(true)}
        />
      </div>

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12, scale: 0.992, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -8, scale: 0.995, filter: 'blur(3px)' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <Routes location={location}>
              <Route
                path="/"
                element={
                  <HomePage
                    onTrackSubmit={handleTrackFromHome}
                    onNavigate={navigate}
                    onBookWithQuote={handleBookWithQuote}
                  />
                }
              />
              <Route path="/track" element={<TrackPage />} />
              <Route path="/track/:trackingId" element={<TrackPage />} />
              <Route
                path="/book"
                element={
                  <BookingPage
                    onNavigate={navigate}
                    onTrackCreated={handleTrackFromHome}
                    initialQuote={quotePrefill}
                    onRequireAuth={() => {
                      setReturnToBooking(true);
                      routerNavigate('/auth');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                }
              />
              <Route
                path="/auth"
                element={<AuthPage onSuccess={navigate} returnToBooking={returnToBooking} />}
              />
              <Route
                path="/customer"
                element={
                  <ProtectedRoute
                    allowedRoles={['customer', 'admin']}
                    defaultRole="customer"
                    onSuccess={navigate}
                  >
                    <CustomerDashboard onNavigate={navigate} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/staff"
                element={
                  <ProtectedRoute
                    allowedRoles={['staff', 'admin']}
                    defaultRole="staff"
                    onSuccess={navigate}
                  >
                    <StaffDashboard onNavigate={navigate} />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute
                    allowedRoles={['admin']}
                    defaultRole="admin"
                    onSuccess={navigate}
                  >
                    <AdminDashboard onNavigate={navigate} />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="print:hidden">
        <Footer onNavigate={navigate} />
      </div>

      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        onNavigate={navigate}
        onTrackSubmit={handleTrackFromHome}
      />
      <AiAssistantWidget />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AppShell />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}
