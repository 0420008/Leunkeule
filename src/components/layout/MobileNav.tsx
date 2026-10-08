import React from 'react';
import { Home, Search, PlusCircle, MessageSquare, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface MobileNavProps {
  currentPage: string;
  onNavigate: (page: string, params?: any) => void;
  onOpenPublish: () => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({
  currentPage,
  onNavigate,
  onOpenPublish,
}) => {
  const { user, openAuthModal, unreadMessagesCount } = useAuth();

  const handleProfileClick = () => {
    if (user) {
      onNavigate('dashboard');
    } else {
      openAuthModal('login');
    }
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200/80 dark:border-slate-800 px-2 py-1.5 shadow-lg">
      <div className="grid grid-cols-5 items-center">
        {/* ACCUEIL */}
        <button
          onClick={() => onNavigate('home')}
          className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            currentPage === 'home'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Accueil</span>
        </button>

        {/* RECHERCHER / EXPLORER */}
        <button
          onClick={() => onNavigate('marketplace')}
          className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            currentPage === 'marketplace'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">Rechercher</span>
        </button>

        {/* PUBLIER (+) */}
        <button
          onClick={onOpenPublish}
          className="flex flex-col items-center justify-center -mt-4 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-600/40 hover:bg-emerald-700 active:scale-95 transition-all">
            <PlusCircle className="w-6 h-6" />
          </div>
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">Publier</span>
        </button>

        {/* MESSAGES */}
        <button
          onClick={() => {
            if (user) onNavigate('messages');
            else openAuthModal('login');
          }}
          className={`flex flex-col items-center justify-center py-1 transition-colors relative cursor-pointer ${
            currentPage === 'messages'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          <div className="relative">
            <MessageSquare className="w-5 h-5" />
            {unreadMessagesCount > 0 && (
              <span className="absolute -top-1 -right-2.5 w-4 h-4 bg-emerald-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center">
                {unreadMessagesCount > 9 ? '9+' : unreadMessagesCount}
              </span>
            )}
          </div>
          <span className="text-[10px] mt-0.5">Messages</span>
        </button>

        {/* PROFIL */}
        <button
          onClick={handleProfileClick}
          className={`flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            currentPage === 'dashboard'
              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white'
          }`}
        >
          {user ? (
            <img
              src={user.avatar}
              alt=""
              className="w-5 h-5 rounded-full object-cover border border-emerald-500/30"
            />
          ) : (
            <User className="w-5 h-5" />
          )}
          <span className="text-[10px] mt-0.5">{user ? 'Profil' : 'Connexion'}</span>
        </button>
      </div>
    </nav>
  );
};
