import React, { useState, useEffect } from 'react';
import { Heart, BookOpen, GraduationCap, Users } from 'lucide-react';
import { api } from '../services/api.ts';
import { Favorite, TeachingOffer, LearnerRequest, TeacherProfile, User } from '../types/index.ts';
import { OfferCard } from '../components/cards/OfferCard.tsx';
import { RequestCard } from '../components/cards/RequestCard.tsx';
import { TeacherCard } from '../components/cards/TeacherCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface FavoritesPageProps {
  onNavigate: (page: string, params?: any) => void;
}

export const FavoritesPage: React.FC<FavoritesPageProps> = ({ onNavigate }) => {
  const { user, openAuthModal } = useAuth();
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'offers' | 'requests' | 'teachers'>('all');

  useEffect(() => {
    async function loadFavorites() {
      if (!user) return;
      setLoading(true);
      try {
        const data = await api.getFavorites();
        setFavorites(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadFavorites();
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <Heart className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Connectez-vous pour voir vos favoris</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Enregistrez les professeurs et annonces qui vous intéressent pour les retrouver facilement.
        </p>
        <button
          onClick={() => openAuthModal('login')}
          className="px-6 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
        >
          Se connecter
        </button>
      </div>
    );
  }

  const offerFavorites = favorites.filter((f) => f.itemType === 'offer' && f.itemDetails);
  const requestFavorites = favorites.filter((f) => f.itemType === 'request' && f.itemDetails);
  const teacherFavorites = favorites.filter((f) => f.itemType === 'teacher' && f.itemDetails);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Sélection personnelle
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Mes favoris
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Retrouvez tous vos enseignants, cours et demandes sauvegardés.
          </p>
        </div>

        {/* TABS */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-700 text-xs font-bold">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Tous ({favorites.length})
          </button>
          <button
            onClick={() => setActiveTab('offers')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'offers'
                ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Offres ({offerFavorites.length})
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-white dark:bg-slate-700 text-blue-800 dark:text-blue-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Demandes ({requestFavorites.length})
          </button>
          <button
            onClick={() => setActiveTab('teachers')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'teachers'
                ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Enseignants ({teacherFavorites.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-xs text-slate-400 dark:text-slate-500">Chargement de vos favoris...</div>
      ) : favorites.length === 0 ? (
        <div className="p-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <Heart className="w-12 h-12 text-slate-200 dark:text-slate-700 mx-auto" />
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Vous n’avez aucun favori pour le moment</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Cliquez sur le petit cœur sur les annonces pour sauvegarder vos profils et cours préférés.
          </p>
          <button
            onClick={() => onNavigate('marketplace')}
            className="px-5 py-2.5 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
          >
            Explorer la marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* OFFERS SECTION */}
          {(activeTab === 'all' || activeTab === 'offers') && offerFavorites.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Offres d’enseignement sauvegardées ({offerFavorites.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {offerFavorites.map((fav) => {
                  const offer = fav.itemDetails as TeachingOffer;
                  return (
                    <OfferCard
                      key={fav.id}
                      offer={offer}
                      isFavoriteInitial={true}
                      onSelect={(selected) => onNavigate('offer-detail', { id: selected.id })}
                      onContact={(tId, oId) => onNavigate('messages', { recipientId: tId, offerId: oId })}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* REQUESTS SECTION */}
          {(activeTab === 'all' || activeTab === 'requests') && requestFavorites.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                Demandes d’apprenants sauvegardées ({requestFavorites.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {requestFavorites.map((fav) => {
                  const req = fav.itemDetails as LearnerRequest;
                  return (
                    <RequestCard
                      key={fav.id}
                      request={req}
                      isFavoriteInitial={true}
                      onSelect={(selected) => onNavigate('request-detail', { id: selected.id })}
                      onContact={(lId, rId) => onNavigate('messages', { recipientId: lId, requestId: rId })}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* TEACHERS SECTION */}
          {(activeTab === 'all' || activeTab === 'teachers') && teacherFavorites.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Enseignants sauvegardés ({teacherFavorites.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {teacherFavorites.map((fav) => {
                  const teacher = fav.itemDetails as TeacherProfile & { user?: User };
                  return (
                    <TeacherCard
                      key={fav.id}
                      teacher={teacher}
                      onSelect={(tId) => onNavigate('teacher-profile', { id: tId })}
                      onContact={(tId) => onNavigate('messages', { recipientId: tId })}
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
