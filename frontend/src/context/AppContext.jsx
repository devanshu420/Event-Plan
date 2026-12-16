import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import { eventService } from '../services/eventService';

const GUEST_SAVED_KEY = 'utsava_guest_saved_v1';

const AppContext = createContext(null);

function readGuestSaved() {
  try {
    const raw = sessionStorage.getItem(GUEST_SAVED_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function AppProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedCity, setSelectedCity] = useState('Indore');
  const [savedItems, setSavedItems] = useState([]);
  const [savedLoading, setSavedLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, tone = 'default') => {
    setToast({ id: Date.now(), message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshSaved = useCallback(async () => {
    if (isAuthenticated) {
      setSavedLoading(true);
      try {
        const res = await eventService.getSavedItems();
        setSavedItems(res.items || []);
      } catch {
        setSavedItems([]);
      } finally {
        setSavedLoading(false);
      }
    } else {
      setSavedItems(readGuestSaved());
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshSaved();
  }, [refreshSaved, user?.id]);

  const isItemSaved = useCallback(
    (itemType, itemId) =>
      savedItems.some((item) => item.itemType === itemType && item.itemId === itemId),
    [savedItems]
  );

  const toggleSave = useCallback(
    async (payload) => {
      if (isAuthenticated) {
        try {
          const res = await eventService.toggleSavedItem(payload);
          if (res.saved && res.item) {
            setSavedItems((prev) => [res.item, ...prev]);
            showToast('Saved to your collection');
          } else {
            setSavedItems((prev) =>
              prev.filter(
                (i) => !(i.itemType === payload.itemType && i.itemId === payload.itemId)
              )
            );
            showToast('Removed from saved');
          }
          return res.saved;
        } catch (err) {
          showToast(err.message || 'Could not update saved items', 'error');
          return false;
        }
      } else {
        // Temporary guest session storage; migrates to MongoDB upon sign in
        const current = readGuestSaved();
        const exists = current.some(
          (i) => i.itemType === payload.itemType && i.itemId === payload.itemId
        );
        let next;
        if (exists) {
          next = current.filter(
            (i) => !(i.itemType === payload.itemType && i.itemId === payload.itemId)
          );
          showToast('Removed from saved');
        } else {
          next = [
            {
              id: `guest-${payload.itemType}-${payload.itemId}`,
              ...payload,
              createdAt: new Date().toISOString(),
            },
            ...current,
          ];
          showToast('Saved for this session — sign in to keep permanently');
        }
        try {
          sessionStorage.setItem(GUEST_SAVED_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage quota issues
        }
        setSavedItems(next);
        return !exists;
      }
    },
    [isAuthenticated, showToast]
  );

  const removeSave = useCallback(
    async (itemType, itemId) => {
      if (isAuthenticated) {
        try {
          await eventService.removeSavedItem(itemType, itemId);
          setSavedItems((prev) =>
            prev.filter((i) => !(i.itemType === itemType && i.itemId === itemId))
          );
          showToast('Removed from saved');
        } catch (err) {
          showToast(err.message || 'Failed to remove item', 'error');
        }
      } else {
        const next = readGuestSaved().filter(
          (i) => !(i.itemType === itemType && i.itemId === itemId)
        );
        try {
          sessionStorage.setItem(GUEST_SAVED_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        setSavedItems(next);
        showToast('Removed from saved');
      }
    },
    [isAuthenticated, showToast]
  );

  return (
    <AppContext.Provider
      value={{
        drawerOpen,
        setDrawerOpen,
        searchOpen,
        setSearchOpen,
        selectedCity,
        setSelectedCity,
        savedItems,
        savedLoading,
        isItemSaved,
        toggleSave,
        removeSave,
        refreshSaved,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
