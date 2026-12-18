import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';
import { eventService } from '../services/eventService';

const GUEST_SAVED_KEY = 'utsava_guest_saved_v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [customerProfile, setCustomerProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const migrateGuestSaves = useCallback(async () => {
    try {
      const raw = sessionStorage.getItem(GUEST_SAVED_KEY);
      if (!raw) return;
      const items = JSON.parse(raw);
      if (Array.isArray(items) && items.length > 0) {
        await eventService.syncGuestSavedItems(items);
      }
      sessionStorage.removeItem(GUEST_SAVED_KEY);
    } catch {
      // Non-blocking migration
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const data = await authService.getMe();
      if (data.user && data.user.isEmailVerified === false) {
        setUser(null);
        setVendorProfile(null);
        setCustomerProfile(null);
        return null;
      }
      setUser(data.user || null);
      setVendorProfile(data.vendorProfile || null);
      setCustomerProfile(data.customerProfile || null);
      return data.user || null;
    } catch {
      setUser(null);
      setVendorProfile(null);
      setCustomerProfile(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = useCallback(
    async (credentials) => {
      const data = await authService.loginWithEmail(credentials);
      setUser(data.user);
      await migrateGuestSaves();
      await fetchCurrentUser();
      return data;
    },
    [migrateGuestSaves, fetchCurrentUser]
  );

  const verifyLoginOtp = useCallback(
    async (payload) => {
      const data = await authService.verifyLoginOtp(payload);
      setUser(data.user);
      await migrateGuestSaves();
      await fetchCurrentUser();
      return data;
    },
    [migrateGuestSaves, fetchCurrentUser]
  );

  const register = useCallback(async (payload) => {
    // Registration requires email verification before an authenticated session is created
    const data = await authService.registerCustomer(payload);
    setUser(null);
    setVendorProfile(null);
    setCustomerProfile(null);
    return data;
  }, []);

  const registerVendor = useCallback(async (payload) => {
    // Vendor registration requires email verification before signing in
    const data = await authService.registerVendor(payload);
    setUser(null);
    setVendorProfile(null);
    setCustomerProfile(null);
    return data;
  }, []);

  const claimInitialAdmin = useCallback(async (payload) => {
    const data = await authService.claimInitialAdmin(payload);
    setUser(data.user);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } finally {
      setUser(null);
      setVendorProfile(null);
      setCustomerProfile(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await authService.updateProfile(payload);
    setUser(data.user);
    if (data.customerProfile) setCustomerProfile(data.customerProfile);
    return data;
  }, []);

  const updateProfileImage = useCallback(async (profileImage, profileImageFileId = '') => {
    const data = await authService.updateProfileImage(profileImage, profileImageFileId);
    setUser(data.user);
    return data;
  }, []);

  const value = {
    user,
    vendorProfile,
    customerProfile,
    loading,
    isAuthenticated: Boolean(user),
    login,
    verifyLoginOtp,
    register,
    registerVendor,
    logout,
    fetchCurrentUser,
    updateProfile,
    updateProfileImage,
    claimInitialAdmin,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
