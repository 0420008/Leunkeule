import React, { useState } from 'react';
import { TeachingOffer } from '../../types/index.ts';
import { formatFCFA } from '../../utils/formatters.ts';
import { MapPin, Star, MessageSquare, Heart, Video, Users, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';

interface OfferCardProps {
  offer: TeachingOffer & {
    categoryName?: string;
    teacherRating?: number;
    teacherReviewsCount?: number;
  };
  onSelect: (offer: TeachingOffer) => void;
  onContact: (teacherId: string, offerId: string) => void;
  isFavoriteInitial?: boolean;
}

export const OfferCard: React.FC<OfferCardProps> = ({
  offer,
  onSelect,
  onContact,
  isFavoriteInitial = false,
}) => {
  const { user, openAuthModal } = useAuth();
  const [isFavorite, setIsFavorite] = useState(isFavoriteInitial);
  const [favLoading, setFavLoading] = useState(false);

  const handleToggleFavorite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) {
      openAuthModal('login');
      return;
    }
    setFavLoading(true);
    try {
      const res = await api.toggleFavorite({ itemType: 'offer', itemId: offer.id });
      setIsFavorite(res.isFavorite);
    } catch (err) {
      console.error(err);
    } finally {
      setFavLoading(false);
    }
  };

  const getModeBadge = () => {
    if (offer.mode === 'online') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
          <Video className="w-3 h-3" />
          En ligne
        </span>
      );
    }
    if (offer.mode === 'in_person') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
          <Users className="w-3 h-3" />
          Présentiel
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">
        <Users className="w-3 h-3" />
        Présentiel & En ligne
      </span>
    );
  };

  return (
    <div
      onClick={() => onSelect(offer)}
      className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col group cursor-pointer"
    >
      <div className="p-5 flex-1 flex flex-col">
        {/* TOP TEACHER INFO & FAVORITE */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img
                src={
                  offer.user?.avatar ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                    offer.user?.firstName || 'T'
                  )}`
                }
                alt={offer.user?.firstName}
                className="w-12 h-12 rounded-xl object-cover border border-slate-200"
              />
              <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center text-white" title="Profil vérifié">
                <CheckCircle2 className="w-2.5 h-2.5" />
              </span>
            </div>
            <div>
              <h4 className="font-bold text-sm text-slate-900 leading-snug group-hover:text-emerald-700 transition-colors">
                {offer.user?.firstName} {offer.user?.lastName}
              </h4>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{offer.city}</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleToggleFavorite}
            disabled={favLoading}
            className={`p-2 rounded-xl border transition-all cursor-pointer ${
              isFavorite
                ? 'bg-rose-50 border-rose-200 text-rose-600'
                : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-rose-50/50'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500' : ''}`} />
          </button>
        </div>

        {/* SUBJECT & MODE BADGES */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
          <span className="px-2.5 py-0.5 rounded-md bg-emerald-100/70 text-emerald-800 text-xs font-bold">
            {offer.subject}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
            {offer.level}
          </span>
          {getModeBadge()}
        </div>

        {/* TITLE & DESCRIPTION */}
        <h3 className="font-bold text-base text-slate-900 mb-1.5 line-clamp-2 leading-tight">
          {offer.title}
        </h3>
        <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed flex-1">
          {offer.description}
        </p>

        {/* RATING & PRICE ROW */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-auto">
          <div className="flex items-center gap-1.5">
            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span className="text-xs font-extrabold text-slate-900">
              {offer.teacherRating ? offer.teacherRating.toFixed(1) : '5.0'}
            </span>
            <span className="text-[11px] text-slate-400">
              ({offer.teacherReviewsCount || 1} avis)
            </span>
          </div>

          <div className="text-right">
            <span className="text-base font-extrabold text-emerald-700 block leading-tight">
              {formatFCFA(offer.hourlyRate)}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">par heure</span>
          </div>
        </div>
      </div>

      {/* FOOTER ACTION BUTTONS */}
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onContact(offer.userId, offer.id);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Contacter</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(offer);
          }}
          className="py-2 px-4 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Voir détails
        </button>
      </div>
    </div>
  );
};
