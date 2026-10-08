import React, { useState } from 'react';
import { LearnerRequest } from '../../types/index.ts';
import { formatFCFA, formatTimeAgo } from '../../utils/formatters.ts';
import { MapPin, MessageSquare, Heart, Clock, Video, Users } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { api } from '../../services/api.ts';

interface RequestCardProps {
  request: LearnerRequest & { categoryName?: string };
  onSelect: (request: LearnerRequest) => void;
  onContact: (learnerId: string, requestId: string) => void;
  isFavoriteInitial?: boolean;
}

export const RequestCard: React.FC<RequestCardProps> = ({
  request,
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
      const res = await api.toggleFavorite({ itemType: 'request', itemId: request.id });
      setIsFavorite(res.isFavorite);
    } catch (err) {
      console.error(err);
    } finally {
      setFavLoading(false);
    }
  };

  const getModeBadge = () => {
    if (request.mode === 'online') {
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
          <Video className="w-3 h-3" />
          En ligne
        </span>
      );
    }
    if (request.mode === 'in_person') {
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
      onClick={() => onSelect(request)}
      className="bg-white rounded-2xl border border-slate-200 hover:border-blue-500/50 hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col group cursor-pointer"
    >
      <div className="p-5 flex-1 flex flex-col">
        {/* TOP ROW: LEARNER & FAVORITE */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <img
              src={
                request.user?.avatar ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  request.user?.firstName || 'A'
                )}`
              }
              alt={request.user?.firstName}
              className="w-11 h-11 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <h4 className="font-bold text-sm text-slate-900 group-hover:text-blue-700 transition-colors">
                  {request.user?.firstName} {request.user?.lastName}
                </h4>
                <span className="px-1.5 py-0.2 bg-blue-100 text-blue-800 text-[10px] font-bold rounded">
                  Apprenant
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {request.city}
                </span>
                <span>•</span>
                <span className="text-[11px] text-slate-400">
                  {formatTimeAgo(request.createdAt)}
                </span>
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

        {/* BADGES */}
        <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
          <span className="px-2.5 py-0.5 rounded-md bg-blue-100/70 text-blue-800 text-xs font-bold">
            Recherche : {request.subject}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">
            Niveau {request.level}
          </span>
          {getModeBadge()}
        </div>

        {/* TITLE & DESCRIPTION */}
        <h3 className="font-bold text-base text-slate-900 mb-1.5 line-clamp-2 leading-tight">
          {request.title}
        </h3>
        <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed flex-1">
          {request.description}
        </p>

        {/* AVAILABILITY PREVIEW */}
        {request.availability && (
          <div className="flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 p-2 rounded-lg mb-3">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">Dispo : {request.availability}</span>
          </div>
        )}

        {/* BUDGET */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-auto">
          <span className="text-xs text-slate-500 font-medium">Budget indicatif :</span>
          <div className="text-right">
            <span className="text-base font-extrabold text-blue-700 block leading-tight">
              {formatFCFA(request.budget)}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">par heure</span>
          </div>
        </div>
      </div>

      {/* FOOTER ACTION */}
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onContact(request.userId, request.id);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Proposer mes cours</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(request);
          }}
          className="py-2 px-4 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Détails
        </button>
      </div>
    </div>
  );
};
