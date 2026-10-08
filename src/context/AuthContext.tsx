import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, TeacherProfile } from '../types/index.ts';
import { api, authStorage } from '../services/api.ts';

interface AuthContextType {
  user: User | null;
  teacherProfile: TeacherProfile | null;
  loading: boolean;
  authActionLoading: boolean;
  error: string | null;
  unreadMessagesCount: number;
  unreadNotifsCount: number;
  activeRoleMode: 'teacher' | 'learner';
  isAuthenticated: boolean;
  setActiveRoleMode: (mode: 'teacher' | 'learner') => void;
  switchOrEnableRole: (targetRole: 'teacher' | 'learner') => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<void>;
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    city: string;
    district?: string;
    role: 'teacher' | 'learner' | 'both';
    phone?: string;
    avatar?: string;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  updateUserProfile: (data: Partial<User>) => Promise<void>;
  changePassword: (payload: { currentPassword: string; newPassword: string }) => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; message: string; resetCode?: string }>;
  resetPassword: (payload: { email: string; code: string; newPassword: string }) => Promise<{ success: boolean; message: string }>;
  deleteAccount: () => Promise<void>;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register' | 'forgot';
  openAuthModal: (tab?: 'login' | 'register' | 'forgot') => void;
  closeAuthModal: () => void;
  paymentModalOpen: boolean;
  paymentModalPlan: 'teacher_pass' | 'learner_pass';
  paymentActionReason: string | undefined;
  openPaymentModal: (plan?: 'teacher_pass' | 'learner_pass', reason?: string) => void;
  closePaymentModal: () => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authActionLoading, setAuthActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState(0);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);
  const [activeRoleMode, setActiveRoleMode] = useState<'teacher' | 'learner'>('learner');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register' | 'forgot'>('login');

  const openAuthModal = (tab: 'login' | 'register' | 'forgot' = 'login') => {
    setAuthModalTab(tab);
    setError(null);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setAuthModalOpen(false);
    setError(null);
  };

  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentModalPlan, setPaymentModalPlan] = useState<'teacher_pass' | 'learner_pass'>('teacher_pass');
  const [paymentActionReason, setPaymentActionReason] = useState<string | undefined>(undefined);

  const openPaymentModal = (plan: 'teacher_pass' | 'learner_pass' = 'teacher_pass', reason?: string) => {
    setPaymentModalPlan(plan);
    setPaymentActionReason(reason);
    setPaymentModalOpen(true);
  };

  const closePaymentModal = () => {
    setPaymentModalOpen(false);
    setPaymentActionReason(undefined);
  };

  const clearError = () => {
    setError(null);
  };

  // Refresh current user session from backend
  const refreshMe = useCallback(async () => {
    const token = authStorage.getToken();
    if (!token) {
      setUser(null);
      setTeacherProfile(null);
      setLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      setTeacherProfile(data.teacherProfile);
      setUnreadMessagesCount(data.unreadMessagesCount || 0);
      setUnreadNotifsCount(data.unreadNotifsCount || 0);

      // Determine initial active role mode based on user capabilities
      if (data.user.isTeacher && !data.user.isLearner) {
        setActiveRoleMode('teacher');
      } else {
        setActiveRoleMode('learner');
      }
    } catch (err: any) {
      console.warn('Session expired or user not found, clearing local credentials', err?.message);
      authStorage.clearToken();
      setUser(null);
      setTeacherProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Listen for storage events (multi-tab sync) and auth expiry
  useEffect(() => {
    refreshMe();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'leunkeule_token' || e.key === 'talentedu_token') {
        refreshMe();
      }
    };

    const handleAuthExpired = () => {
      authStorage.clearToken();
      setUser(null);
      setTeacherProfile(null);
      setError('Votre session a expiré. Veuillez vous reconnecter.');
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('leunkeule:auth-expired', handleAuthExpired);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('leunkeule:auth-expired', handleAuthExpired);
    };
  }, [refreshMe]);

  // LOGIN
  const login = async (credentials: { email: string; password: string }) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      const res = await api.login(credentials);
      authStorage.setToken(res.token);
      setUser(res.user);
      await refreshMe();
      closeAuthModal();
    } catch (err: any) {
      const msg = err.message || 'Identifiants incorrects.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // REGISTER
  const register = async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    city: string;
    district?: string;
    role: 'teacher' | 'learner' | 'both';
    phone?: string;
    avatar?: string;
  }) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      const res = await api.register(payload);
      authStorage.setToken(res.token);
      setUser(res.user);
      await refreshMe();
      closeAuthModal();
    } catch (err: any) {
      const msg = err.message || 'Erreur lors de l’inscription.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // LOGOUT
  const logout = async () => {
    try {
      await api.logout().catch(() => {});
    } finally {
      authStorage.clearToken();
      setUser(null);
      setTeacherProfile(null);
      setUnreadMessagesCount(0);
      setUnreadNotifsCount(0);
      setActiveRoleMode('learner');
    }
  };

  // UPDATE PROFILE
  const updateUserProfile = async (data: Partial<User>) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      const res = await api.updateProfile(data);
      setUser(res.user);
      // Refresh teacher profile if roles or details changed
      if (res.user.isTeacher) {
        const meData = await api.getMe();
        setTeacherProfile(meData.teacherProfile);
      }
    } catch (err: any) {
      const msg = err.message || 'Erreur lors de la mise à jour du profil.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // CHANGE PASSWORD (AUTHENTICATED)
  const changePassword = async (payload: { currentPassword: string; newPassword: string }) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      await api.changePassword(payload);
    } catch (err: any) {
      const msg = err.message || 'Erreur lors du changement de mot de passe.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // FORGOT PASSWORD (UNAUTHENTICATED)
  const forgotPassword = async (email: string) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      const res = await api.forgotPassword(email);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Erreur lors de la demande de réinitialisation.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // RESET PASSWORD (UNAUTHENTICATED)
  const resetPassword = async (payload: { email: string; code: string; newPassword: string }) => {
    setAuthActionLoading(true);
    setError(null);
    try {
      const res = await api.resetPassword(payload);
      return res;
    } catch (err: any) {
      const msg = err.message || 'Erreur lors de la réinitialisation.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // DELETE ACCOUNT (AUTHENTICATED)
  const deleteAccount = async () => {
    setAuthActionLoading(true);
    try {
      await api.deleteAccount();
      authStorage.clearToken();
      setUser(null);
      setTeacherProfile(null);
    } catch (err: any) {
      const msg = err.message || 'Erreur lors de la suppression du compte.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setAuthActionLoading(false);
    }
  };

  // SWITCH OR ENABLE ROLE SEAMLESSLY
  const switchOrEnableRole = async (targetRole: 'teacher' | 'learner') => {
    if (!user) {
      setActiveRoleMode(targetRole);
      return;
    }

    if (targetRole === 'teacher' && !user.isTeacher) {
      // Automatically enable teacher capability on user profile
      await updateUserProfile({ isTeacher: true });
    } else if (targetRole === 'learner' && !user.isLearner) {
      // Automatically enable learner capability on user profile
      await updateUserProfile({ isLearner: true });
    }

    setActiveRoleMode(targetRole);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        teacherProfile,
        loading,
        authActionLoading,
        error,
        unreadMessagesCount,
        unreadNotifsCount,
        activeRoleMode,
        isAuthenticated: !!user,
        setActiveRoleMode,
        switchOrEnableRole,
        login,
        register,
        logout,
        refreshMe,
        updateUserProfile,
        changePassword,
        forgotPassword,
        resetPassword,
        deleteAccount,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        paymentModalOpen,
        paymentModalPlan,
        paymentActionReason,
        openPaymentModal,
        closePaymentModal,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

