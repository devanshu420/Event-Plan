import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppProvider, useApp } from './context/AppContext';
import Header from './components/layout/Header';
import SideDrawer from './components/layout/SideDrawer';
import MobileBottomNav from './components/layout/MobileBottomNav';
import Footer from './components/layout/Footer';
import SearchOverlay from './components/common/SearchBar';
import ProtectedRoute from './components/auth/ProtectedRoute';

import Home from './pages/Home';
import Explore from './pages/Explore';
import CategoryPage from './pages/CategoryPage';
import ServiceDetails from './pages/ServiceDetails';
import VenuesPage from './pages/VenuesPage';
import MenusPage from './pages/MenusPage';
import PackagesPage from './pages/PackagesPage';
import VendorsPage from './pages/VendorsPage';
import VendorDetails from './pages/VendorDetails';
import GalleryPage from './pages/GalleryPage';
import EventPlanner from './pages/EventPlanner';
import Saved from './pages/Saved';
import Profile from './pages/Profile';
import MyEvents from './pages/MyEvents';
import RoleDashboard from './pages/RoleDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import BecomeVendor from './pages/BecomeVendor';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminSetup from './pages/AdminSetup';
import StaticInfoPage from './pages/StaticInfoPage';
import NotFound from './pages/NotFound';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function ToastBanner() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg text-xs font-medium shadow-md whitespace-nowrap ${
        toast.tone === 'error'
          ? 'bg-[#8A2C2C] text-[#FFFFFF]'
          : 'bg-[#171717] text-[#FFFFFF]'
      }`}
    >
      {toast.message}
    </div>
  );
}

function AppShell() {
  return (
    <div className="min-h-dvh flex flex-col bg-[#F8F5EF] text-[#171717]">
      <ScrollToTop />
      <Header />
      <SideDrawer />
      <SearchOverlay />

      <main className="flex-1 pb-20 md:pb-0">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/events/:categorySlug" element={<CategoryPage />} />
          <Route path="/services/:serviceSlug" element={<ServiceDetails />} />
          <Route path="/venues" element={<VenuesPage />} />
          <Route path="/menus" element={<MenusPage />} />
          <Route path="/packages" element={<PackagesPage />} />
          <Route path="/packages/:slug" element={<PackagesPage />} />
          <Route path="/vendors" element={<VendorsPage />} />
          <Route path="/vendor/:slug" element={<VendorDetails />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route
            path="/plan"
            element={
              <ProtectedRoute>
                <EventPlanner />
              </ProtectedRoute>
            }
          />
          <Route path="/saved" element={<Saved />} />

          {/* Authentication & Onboarding */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/become-a-vendor" element={<BecomeVendor />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin/setup" element={<AdminSetup />} />

          {/* Protected User & Role Routes */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-events"
            element={
              <ProtectedRoute>
                <MyEvents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute roles={['CUSTOMER', 'ADMIN']}>
                <MyEvents />
              </ProtectedRoute>
            }
          />
          <Route
            path="/event-manager/dashboard"
            element={
              <ProtectedRoute roles={['EVENT_MANAGER', 'ADMIN']}>
                <RoleDashboard mode="EVENT_MANAGER" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/vendor/dashboard"
            element={
              <ProtectedRoute roles={['VENDOR', 'ADMIN']}>
                <RoleDashboard mode="VENDOR" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute roles={['ADMIN']}>
                <RoleDashboard mode="ADMIN" />
              </ProtectedRoute>
            }
          />

          {/* Static Info */}
          <Route path="/about" element={<StaticInfoPage page="about" />} />
          <Route path="/how-it-works" element={<StaticInfoPage page="how-it-works" />} />
          <Route path="/contact" element={<StaticInfoPage page="contact" />} />
          <Route path="/privacy" element={<StaticInfoPage page="privacy" />} />
          <Route path="/terms" element={<StaticInfoPage page="terms" />} />

          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <Footer />
      <MobileBottomNav />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppProvider>
          <AppShell />
        </AppProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
