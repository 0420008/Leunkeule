import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';
import {
  Bell,
  MessageSquare,
  Heart,
  PlusCircle,
  User as UserIcon,
  LogOut,
  Shield,
  Layers,
  ChevronDown,
  GraduationCap,
  BookOpen,
  Sun,
  Moon,
} from 'lucide-react';
import { NotificationItem } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { formatTimeAgo } from '../../utils/formatters.ts';

interface HeaderProps {
  onNavigate: (page: string, params?: any) => void;
  currentPage: string;
  onOpenPublish: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onNavigate,
  currentPage,
  onOpenPublish,
}) => {
  const {
    user,
    logout,
    openAuthModal,
    openPaymentModal,
    unreadMessagesCount,
    unreadNotifsCount,
    activeRoleMode,
    setActiveRoleMode,
    refreshMe,
  } = useAuth();

  const { theme, toggleTheme } = useTheme();

  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifsOpen, setNotifsOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifsRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
      if (notifsRef.current && !notifsRef.current.contains(event.target as Node)) {
        setNotifsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleFetchNotifications = async () => {
    if (!user) return;
    setLoadingNotifs(true);
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingNotifs(false);
    }
  };

  const toggleNotifs = () => {
    if (!notifsOpen) {
      handleFetchNotifications();
    }
    setNotifsOpen(!notifsOpen);
    setUserMenuOpen(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(notifications.map((n) => ({ ...n, read: true })));
      refreshMe();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* BRAND LOGO */}
        <div className="flex items-center gap-3 md:gap-4 lg:gap-6">
          <button
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 group cursor-pointer text-left shrink-0"
          >
            <img
              src="/logo.png"
              alt="Logo Leunkeulé"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-contain shrink-0 shadow-sm border border-emerald-500/30 group-hover:scale-105 transition-transform bg-white"
            />
            <div>
              <span className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white block leading-none">
                Leun<span className="text-emerald-600 dark:text-emerald-400">kelé</span>
              </span>
              <span className="text-[9px] sm:text-[10px] font-bold text-emerald-700 dark:text-emerald-400 tracking-wider uppercase block">
                Sénégal
              </span>
            </div>
          </button>

          {/* TABLET & DESKTOP MAIN NAVIGATION */}
          <nav className="hidden md:flex items-center gap-0.5 lg:gap-1 text-xs lg:text-sm font-semibold text-slate-600 dark:text-slate-300">
            <button
              onClick={() => onNavigate('marketplace', { tab: 'teachers' })}
              className={`px-2.5 lg:px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                currentPage === 'marketplace'
                  ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 font-bold'
                  : 'hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Explorer les cours
            </button>
            <button
              onClick={() => onNavigate('marketplace', { tab: 'requests' })}
              className="px-2.5 lg:px-3 py-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Demandes d’apprenants
            </button>
            <button
              onClick={() => onNavigate('home', { scrollTo: 'how-it-works' })}
              className="px-2.5 lg:px-3 py-1.5 rounded-lg hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Comment ça marche
            </button>
            <button
              onClick={() => openPaymentModal()}
              className="px-2.5 lg:px-3 py-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors cursor-pointer whitespace-nowrap font-bold"
            >
              Tarifs (800F / 500F)
            </button>
          </nav>
        </div>

        {/* RIGHT ACTIONS */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* THEME TOGGLE (DARK / LIGHT) */}
          <button
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Passer en mode clair' : 'Passer en mode sombre'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-400 animate-in spin-in-90 duration-300" />
            ) : (
              <Moon className="w-5 h-5 text-slate-600 animate-in spin-in-90 duration-300" />
            )}
          </button>

          {/* PUBLISH CTA BUTTON */}
          <button
            onClick={onOpenPublish}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-emerald-600/20 hover:shadow-emerald-600/30 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publier</span>
          </button>

          {user ? (
            <>
              {/* FAVORITES ICON */}
              <button
                onClick={() => onNavigate('favorites')}
                title="Mes favoris"
                className={`p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors relative cursor-pointer ${
                  currentPage === 'favorites' ? 'text-rose-600 bg-rose-50 dark:bg-rose-950/50' : ''
                }`}
              >
                <Heart className="w-5 h-5" />
              </button>

              {/* MESSAGES ICON WITH UNREAD BADGE */}
              <button
                onClick={() => onNavigate('messages')}
                title="Messagerie"
                className={`p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-colors relative cursor-pointer ${
                  currentPage === 'messages' ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/50' : ''
                }`}
              >
                <MessageSquare className="w-5 h-5" />
                {unreadMessagesCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-emerald-600 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center animate-pulse">
                    {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
                  </span>
                )}
              </button>

              {/* NOTIFICATIONS DROPDOWN */}
              <div className="relative" ref={notifsRef}>
                <button
                  onClick={toggleNotifs}
                  title="Notifications"
                  className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors relative cursor-pointer"
                >
                  <Bell className="w-5 h-5" />
                  {unreadNotifsCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 text-white text-[10px] font-extrabold rounded-full flex items-center justify-center">
                      {unreadNotifsCount}
                    </span>
                  )}
                </button>

                {notifsOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 py-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="flex items-center justify-between px-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">Notifications</span>
                      {notifications.some((n) => !n.read) && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-semibold cursor-pointer"
                        >
                          Tout marquer comme lu
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {loadingNotifs ? (
                        <div className="p-4 text-center text-xs text-slate-400">Chargement...</div>
                      ) : notifications.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-400">
                          Aucune notification pour le moment.
                        </div>
                      ) : (
                        notifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer ${
                              !n.read ? 'bg-emerald-50/50 dark:bg-emerald-950/30' : ''
                            }`}
                            onClick={() => {
                              if (n.link === '/messages') onNavigate('messages');
                              else if (n.link === '/admin') onNavigate('admin');
                              else onNavigate('dashboard');
                              setNotifsOpen(false);
                            }}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">{n.title}</span>
                              <span className="text-[10px] text-slate-400 shrink-0">
                                {formatTimeAgo(n.createdAt)}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* USER AVATAR & MENU */}
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full border border-slate-200 dark:border-slate-700 hover:border-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <img
                    src={user.avatar}
                    alt={user.firstName}
                    className="w-7 h-7 rounded-full object-cover border border-emerald-500/20"
                  />
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 max-w-[80px] truncate hidden sm:inline">
                    {user.firstName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                    <div className="px-3 py-2.5 border-b border-slate-100 dark:border-slate-800 mb-1">
                      <p className="font-bold text-sm text-slate-900 dark:text-white leading-tight">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                      <div className="flex items-center gap-1.5 mt-2">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                          {user.role === 'admin'
                            ? '👑 Administrateur'
                            : user.isTeacher && user.isLearner
                            ? '⚡ Enseignant & Apprenant'
                            : user.isTeacher
                            ? '👨‍🏫 Enseignant'
                            : '🎓 Apprenant'}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium">
                          📍 {user.city}
                        </span>
                      </div>
                    </div>

                    {/* ROLE MODE SWITCHER */}
                    {(user.isTeacher || user.isLearner) && (
                      <div className="p-2 mb-1 bg-slate-50 dark:bg-slate-800/60 rounded-xl">
                        <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 px-1">
                          Vue active
                        </div>
                        <div className="grid grid-cols-2 gap-1 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveRoleMode('learner');
                            }}
                            className={`p-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              activeRoleMode === 'learner'
                                ? 'bg-white dark:bg-slate-700 shadow-xs text-emerald-800 dark:text-emerald-300 font-bold border border-slate-200 dark:border-slate-600'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <GraduationCap className="w-3.5 h-3.5" />
                            <span>Apprenant</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveRoleMode('teacher');
                            }}
                            className={`p-1.5 rounded-lg font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              activeRoleMode === 'teacher'
                                ? 'bg-white dark:bg-slate-700 shadow-xs text-emerald-800 dark:text-emerald-300 font-bold border border-slate-200 dark:border-slate-600'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                            }`}
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Enseignant</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                      <button
                        onClick={() => {
                          onNavigate('dashboard', { tab: 'overview' });
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
                      >
                        <Layers className="w-4 h-4 text-slate-400" />
                        <span>Tableau de bord</span>
                      </button>
                      <button
                        onClick={() => {
                          onNavigate('dashboard', { tab: 'profile' });
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4 text-slate-400" />
                        <span>Mon Profil</span>
                      </button>
                      <button
                        onClick={() => {
                          onNavigate('dashboard', { tab: 'offers' });
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
                      >
                        <BookOpen className="w-4 h-4 text-slate-400" />
                        <span>Mes Offres de cours</span>
                      </button>
                      <button
                        onClick={() => {
                          onNavigate('dashboard', { tab: 'requests' });
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors text-left cursor-pointer"
                      >
                        <GraduationCap className="w-4 h-4 text-slate-400" />
                        <span>Mes Demandes</span>
                      </button>

                      <button
                        onClick={() => {
                          openPaymentModal(user.isTeacher ? 'teacher_pass' : 'learner_pass');
                          setUserMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 font-bold transition-colors text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span>💳</span>
                          <span>Pass PayDunya</span>
                        </span>
                        <span className="text-[10px] uppercase px-1.5 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100">
                          {user.isTeacherPaid || user.isLearnerPaid ? 'Actif' : 'Activer'}
                        </span>
                      </button>

                      {user.role === 'admin' && (
                        <button
                          onClick={() => {
                            onNavigate('admin');
                            setUserMenuOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 transition-colors text-left font-bold cursor-pointer"
                        >
                          <Shield className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                          <span>Espace Administration</span>
                        </button>
                      )}

                      <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800">
                        <button
                          onClick={() => {
                            logout();
                            setUserMenuOpen(false);
                            onNavigate('home');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors text-left cursor-pointer"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Se déconnecter</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                onClick={() => openAuthModal('login')}
                className="px-3 py-2 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
              >
                Connexion
              </button>
              <button
                onClick={() => openAuthModal('register')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold transition-all shadow-xs cursor-pointer"
              >
                S’inscrire
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
