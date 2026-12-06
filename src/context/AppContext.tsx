import React, { createContext, useContext, useState, useEffect, ReactNode, useRef } from 'react';
import { GymData, UserSession, Role, AppNotification } from '../types';
import { initialGymData } from '../initialData';
import { SessionIdleWarningModal } from '../components/SessionIdleWarningModal';

interface ToastMessage {
  id: string;
  text: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextType {
  data: GymData;
  activeBranchId: string; // 'all' or branch ID
  setActiveBranchId: (id: string) => void;
  userSession: UserSession;
  setUserSession: (session: UserSession) => void;
  sessionToken: string | null;
  loginWithToken: (token: string, session: UserSession, freshData?: GymData) => void;
  isAuthenticated: boolean;
  setIsAuthenticated: (val: boolean) => void;
  logout: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isVisitorView: boolean;
  setIsVisitorView: (val: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (val: boolean) => void;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (val: boolean) => void;
  theme: 'light' | 'dark';
  setTheme: (t: 'light' | 'dark') => void;
  isLoading: boolean;
  toastMessages: ToastMessage[];
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
  updateData: (updater: (prev: GymData) => GymData) => Promise<void>;
  triggerBackup: (notes?: string) => Promise<void>;
  restoreBackup: (snapshotId: string) => Promise<void>;
  deleteBackup: (snapshotId: string) => Promise<void>;
  clearAllBackups: () => Promise<void>;
  addNotification: (title: string, message: string, type: AppNotification['type'], targetId?: string) => void;
  markNotificationsRead: () => void;
  clearNotifications: () => void;
  deleteNotification: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const TOKEN_STORAGE_KEY = 'bk_judo_session_token';

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [data, setData] = useState<GymData>(initialGymData);
  const [activeBranchId, setActiveBranchId] = useState<string>('all');
  const [sessionToken, setSessionToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return sessionStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY) || null;
    } catch {
      return null;
    }
  });
  const [userSession, setUserSession] = useState<UserSession>({
    role: 'super_admin',
    branchId: 'all',
    name: 'Süper Yönetici',
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isVisitorView, setIsVisitorView] = useState<boolean>(true); // Default to visitor page
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [toastMessages, setToastMessages] = useState<ToastMessage[]>([]);

  // Ref for last user activity timestamp
  const lastActivityRef = useRef<number>(Date.now());

  // Show Toast
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToastMessages((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToastMessages((prev) => prev.filter((t) => t.id !== id));
  };

  // Login with verified server token
  const loginWithToken = (token: string, session: UserSession, freshData?: GymData) => {
    setSessionToken(token);
    try {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } catch (e) {
      console.warn('Storage save warning:', e);
    }
    const sanitizedSession: UserSession = {
      ...session,
      branchId: session.role === 'super_admin' ? 'all' : session.branchId,
    };
    setUserSession(sanitizedSession);
    if (sanitizedSession.role === 'super_admin') {
      setActiveBranchId('all');
    } else if (sanitizedSession.branchId && sanitizedSession.branchId !== 'all') {
      setActiveBranchId(sanitizedSession.branchId);
    }
    setIsAuthenticated(true);
    setIsVisitorView(false);
    if (freshData) {
      dataRef.current = freshData;
      setData(freshData);
    }
    lastActivityRef.current = Date.now();
    showToast(`🥋 Hoş geldiniz, Sayın ${session.name}.`, 'success');
  };

  // Logout action
  const logout = () => {
    setSessionToken(null);
    try {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch (e) {
      console.warn('Storage clear warning:', e);
    }
    setIsAuthenticated(false);
    setIsVisitorView(true);
    if (window.location.hash.includes('yonetim')) {
      window.location.hash = '';
    }
    showToast('🔒 Oturumunuz güvenli bir şekilde kapatıldı.', 'info');

    // Reload public sanitized data
    fetch('/api/data')
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          dataRef.current = json.data;
          setData(json.data);
        }
      })
      .catch(() => {});
  };

  // Check URL routes for /yonetim or #/yonetim
  useEffect(() => {
    const checkRoute = () => {
      const hash = window.location.hash;
      const path = window.location.pathname;
      const search = window.location.search;
      if (hash.includes('yonetim') || path.includes('yonetim') || search.includes('yonetim')) {
        setIsVisitorView(false);
      }
    };
    checkRoute();
    window.addEventListener('hashchange', checkRoute);
    window.addEventListener('popstate', checkRoute);
    return () => {
      window.removeEventListener('hashchange', checkRoute);
      window.removeEventListener('popstate', checkRoute);
    };
  }, []);

  // Keep activeBranchId strictly synced with userSession for non-super-admins
  useEffect(() => {
    if (userSession.role !== 'super_admin' && userSession.branchId && userSession.branchId !== 'all') {
      if (activeBranchId !== userSession.branchId) {
        setActiveBranchId(userSession.branchId);
      }
    }
  }, [userSession, activeBranchId]);

  const [showIdleWarning, setShowIdleWarning] = useState(false);
  const [idleRemainingSeconds, setIdleRemainingSeconds] = useState(120);

  const handleSetActiveBranchId = (id: string) => {
    if (userSession.role !== 'super_admin') {
      setActiveBranchId(userSession.branchId);
    } else {
      setActiveBranchId(id);
    }
  };

  const extendSession = () => {
    lastActivityRef.current = Date.now();
    setShowIdleWarning(false);
    showToast('✅ Oturum süreniz uzatıldı.', 'info');
  };

  useEffect(() => {
    const updateActivity = () => {
      // Don't auto-reset timer if warning modal is active so user must explicitly click "Keep Logged In"
      if (!showIdleWarning) {
        lastActivityRef.current = Date.now();
      }
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, updateActivity));

    // Timer check every 5 seconds
    const interval = setInterval(() => {
      const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 mins
      const WARNING_THRESHOLD = 28 * 60 * 1000; // 28 mins (2 mins before timeout)

      if (!isVisitorView && isAuthenticated) {
        const timeDiff = Date.now() - lastActivityRef.current;

        if (timeDiff >= INACTIVITY_LIMIT) {
          setShowIdleWarning(false);
          setIsAuthenticated(false);
          setIsVisitorView(true);
          if (window.location.hash.includes('yonetim')) {
            window.location.hash = '';
          }
          showToast(
            '⚠️ Güvenlik Uyarısı: 30 dakika boyunca işlem yapılmadığı için oturumunuz otomatik olarak sonlandırıldı.',
            'error'
          );
        } else if (timeDiff >= WARNING_THRESHOLD) {
          setShowIdleWarning(true);
          setIdleRemainingSeconds(Math.ceil((INACTIVITY_LIMIT - timeDiff) / 1000));
        } else {
          setShowIdleWarning(false);
        }
      } else {
        setShowIdleWarning(false);
      }
    }, 5000);

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, updateActivity));
      clearInterval(interval);
    };
  }, [isVisitorView, isAuthenticated, showIdleWarning]);

  // Synchronous ref to hold latest data state across concurrent updates
  const dataRef = useRef<GymData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  // Fetch initial data from Express + PostgreSQL backend
  useEffect(() => {
    async function fetchData() {
      try {
        const storedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY) || localStorage.getItem(TOKEN_STORAGE_KEY);
        
        if (storedToken) {
          try {
            const verifyRes = await fetch('/api/auth/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${storedToken}`,
              },
              body: JSON.stringify({ token: storedToken }),
            });

            if (verifyRes.ok) {
              const verifyJson = await verifyRes.json();
              if (verifyJson.success && verifyJson.user) {
                const verifiedUser: UserSession = {
                  ...verifyJson.user,
                  branchId: verifyJson.user.role === 'super_admin' ? 'all' : verifyJson.user.branchId,
                };
                setUserSession(verifiedUser);
                if (verifiedUser.role === 'super_admin') {
                  // Keep whatever activeBranchId was or default to 'all'
                } else if (verifiedUser.branchId && verifiedUser.branchId !== 'all') {
                  setActiveBranchId(verifiedUser.branchId);
                }
                setIsAuthenticated(true);
                setSessionToken(storedToken);
                if (verifyJson.data) {
                  dataRef.current = verifyJson.data;
                  setData(verifyJson.data);
                  setIsLoading(false);
                  return;
                }
              }
            } else {
              // Token expired or invalid
              sessionStorage.removeItem(TOKEN_STORAGE_KEY);
              localStorage.removeItem(TOKEN_STORAGE_KEY);
              setSessionToken(null);
            }
          } catch (vErr) {
            console.warn('Session verification error:', vErr);
          }
        }

        // Default public fetch (or fallback)
        const headers: Record<string, string> = {};
        if (storedToken) headers['Authorization'] = `Bearer ${storedToken}`;

        const res = await fetch('/api/data', { headers });
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.data) {
            const fetchedData = json.data;
            if (!fetchedData.contactMessages) {
              fetchedData.contactMessages = initialGymData.contactMessages || [];
            }
            if (!fetchedData.expenses) {
              fetchedData.expenses = initialGymData.expenses || [];
            }
            dataRef.current = fetchedData;
            setData(fetchedData);
          }
        }
      } catch (err) {
        console.warn('Backend fetch failed, using memory state:', err);
      } finally {
        setIsLoading(false);
      }
    }
    fetchData();
  }, []);

  // Update data function that syncs with PostgreSQL backend
  const updateData = async (updater: (prev: GymData) => GymData) => {
    const prevData = dataRef.current;
    const newData = updater(prevData);
    dataRef.current = newData;
    setData(newData);
    try {
      const token =
        sessionToken ||
        (typeof window !== 'undefined'
          ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
          : null);
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      await fetch('/api/data', {
        method: 'POST',
        headers,
        body: JSON.stringify(newData),
      });
    } catch (err) {
      console.error('Failed to sync data with PostgreSQL server:', err);
    }
  };

  const getEffectiveToken = () =>
    sessionToken ||
    (typeof window !== 'undefined'
      ? sessionStorage.getItem('bk_judo_session_token') || localStorage.getItem('bk_judo_session_token')
      : null);

  // Trigger Backup
  const triggerBackup = async (notes = 'Anlık Bulut Yedekleme') => {
    try {
      showToast('☁️ Bulut yedekleme başlatılıyor...', 'info');
      const token = getEffectiveToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/backup/create', {
        method: 'POST',
        headers,
        body: JSON.stringify({ createdBy: userSession.name, notes }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        showToast('✅ Bulut yedekleme başarıyla tamamlandı!');
      } else {
        showToast('Yedekleme hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Yedekleme bağlantı hatası: ' + err.message, 'error');
    }
  };

  // Restore Backup
  const restoreBackup = async (snapshotId: string) => {
    try {
      showToast('🔄 Yedeğe geri yükleniyor...', 'info');
      const token = getEffectiveToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/backup/restore', {
        method: 'POST',
        headers,
        body: JSON.stringify({ snapshotId }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        showToast('✅ Sistem seçilen yedeğe başarıyla geri yüklendi!');
      } else {
        showToast('Geri yükleme hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Geri yükleme hatası: ' + err.message, 'error');
    }
  };

  // Delete single backup
  const deleteBackup = async (snapshotId: string) => {
    try {
      showToast('🗑️ Yedek kaydı siliniyor...', 'info');
      const token = getEffectiveToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/backup/delete', {
        method: 'POST',
        headers,
        body: JSON.stringify({ snapshotId }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        showToast('🗑️ Veritabanı yedeği kalıcı olarak silindi.');
      } else {
        showToast('Yedek silme hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Yedek silme hatası: ' + err.message, 'error');
    }
  };

  // Clear all backups
  const clearAllBackups = async () => {
    try {
      showToast('🗑️ Tüm yedekler siliniyor...', 'info');
      const token = getEffectiveToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/backup/clear-all', {
        method: 'POST',
        headers,
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
        showToast('🗑️ Tüm veritabanı yedekleri başarıyla temizlendi.');
      } else {
        showToast('Yedekleri temizleme hatası: ' + json.error, 'error');
      }
    } catch (err: any) {
      showToast('Temizleme hatası: ' + err.message, 'error');
    }
  };

  // Add Notification
  const addNotification = (
    title: string,
    message: string,
    type: AppNotification['type'],
    targetId?: string
  ) => {
    const newNotif: AppNotification = {
      id: `notif-${Date.now()}`,
      branchId: activeBranchId,
      title,
      message,
      type,
      createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      isRead: false,
      targetId,
    };
    updateData((prev) => ({
      ...prev,
      notifications: [newNotif, ...prev.notifications],
    }));
  };

  // Mark all notifications read
  const markNotificationsRead = () => {
    updateData((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
  };

  // Clear all notifications
  const clearNotifications = () => {
    updateData((prev) => ({
      ...prev,
      notifications: [],
    }));
    showToast('Tüm sistem bildirimleri temizlendi.');
  };

  // Delete single notification
  const deleteNotification = (id: string) => {
    updateData((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
  };

  return (
    <AppContext.Provider
      value={{
        data,
        activeBranchId,
        setActiveBranchId: handleSetActiveBranchId,
        userSession,
        setUserSession,
        sessionToken,
        loginWithToken,
        isAuthenticated,
        setIsAuthenticated,
        logout,
        activeTab,
        setActiveTab,
        isVisitorView,
        setIsVisitorView,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        isAuthModalOpen,
        setIsAuthModalOpen,
        theme,
        setTheme,
        isLoading,
        toastMessages,
        showToast,
        removeToast,
        updateData,
        triggerBackup,
        restoreBackup,
        deleteBackup,
        clearAllBackups,
        addNotification,
        markNotificationsRead,
        clearNotifications,
        deleteNotification,
      }}
    >
      <div className="dark bg-slate-950 text-slate-100 min-h-screen">
        {children}
        <SessionIdleWarningModal
          isOpen={showIdleWarning}
          remainingSeconds={idleRemainingSeconds}
          onExtendSession={extendSession}
          onLogoutNow={logout}
        />
      </div>
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
