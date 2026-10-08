import React, { useState, useEffect } from 'react';
import {
  MapPin,
  MessageSquare,
  Heart,
  ShieldAlert,
  ArrowLeft,
  Calendar,
  Clock,
  Video,
  Users,
  Lock,
  Phone,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { LearnerRequest, User } from '../types/index.ts';
import { formatFCFA, formatDate } from '../utils/formatters.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ReportModal } from '../components/modals/ReportModal.tsx';

interface RequestDetailPageProps {
  requestId: string;
  onNavigate: (page: string, params?: any) => void;
  onOpenPaymentModal?: (plan?: 'teacher_pass' | 'learner_pass') => void;
}

export const RequestDetailPage: React.FC<RequestDetailPageProps> = ({ requestId, onNavigate }) => {
  const { user, openAuthModal, openPaymentModal } = useAuth();
  const [request, setRequest] = useState<(LearnerRequest & { user?: User; categoryName?: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    async function loadRequest() {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getRequestById(requestId);
        setRequest(data);
      } catch (err: any) {
        setError(err.message || 'Demande introuvable');
      } finally {
        setLoading(false);
      }
    }
    loadRequest();
  }, [requestId]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">Chargement de la demande...</div>;
  }

  if (error || !request) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-red-600">{error || 'Demande introuvable'}</p>
        <button
          onClick={() => onNavigate('marketplace', { tab: 'requests' })}
          className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold"
        >
          Retour aux demandes
        </button>
      </div>
    );
  }

  const isOwner = user?.id === request.userId;

  const handleStartContact = () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    onNavigate('messages', { recipientId: request.userId, requestId: request.id });
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    try {
      const res = await api.toggleFavorite({ itemType: 'request', itemId: request.id });
      setIsFavorite(res.isFavorite);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* BACK BUTTON */}
      <button
        onClick={() => onNavigate('marketplace', { tab: 'requests' })}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour aux demandes d’apprenants</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* MAIN BODY (2 COLS) */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            {/* BADGES */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 text-xs font-bold">
                Recherche : {request.subject}
              </span>
              <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                Niveau {request.level}
              </span>
              {request.mode === 'online' ? (
                <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center gap-1">
                  <Video className="w-3.5 h-3.5" /> En ligne
                </span>
              ) : request.mode === 'in_person' ? (
                <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Présentiel
                </span>
              ) : (
                <span className="px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-semibold flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> Présentiel & En ligne
                </span>
              )}
            </div>

            {/* TITLE */}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
              {request.title}
            </h1>

            {/* LOCATION & POSTED DATE */}
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {request.city}
              </span>
              <span>•</span>
              <span>Publiée le {formatDate(request.createdAt)}</span>
            </div>

            {/* DESCRIPTION */}
            <div className="space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Détails de la demande</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {request.description}
              </p>
            </div>

            {/* GRID DETAILS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
                <span className="text-slate-400 block font-medium mb-1">Disponibilités de l’élève</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{request.availability || 'À convenir'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
                <span className="text-slate-400 block font-medium mb-1">Langues pour l’échange</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{request.languages?.join(', ') || 'Français'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* SIDEBAR (1 COL) */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 sticky top-24">
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 block">Budget indicatif proposé</span>
                <span className="text-2xl font-black text-blue-700 dark:text-blue-400">
                  {formatFCFA(request.budget)}
                </span>
                <span className="text-[11px] text-slate-400 font-medium"> / heure</span>
              </div>

              <button
                onClick={handleToggleFavorite}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-rose-500' : ''}`} />
              </button>
            </div>

            {/* LEARNER INFO */}
            {request.user && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={request.user.avatar}
                    alt={request.user.firstName}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {request.user.firstName} {request.user.lastName}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">Apprenant vérifié</span>
                  </div>
                </div>

                {request.user.bio && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                    {request.user.bio}
                  </p>
                )}
              </div>
            )}

            {/* ACTION BUTTON & SALES FUNNEL */}
            <div className="space-y-3 pt-2">
              {!isOwner ? (
                <>
                  <button
                    onClick={handleStartContact}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Proposer mes cours via la messagerie</span>
                  </button>

                  {/* COORDONNÉES & NUMÉRO PROTÉGÉ */}
                  {request.user?.phone ? (
                    <a
                      href={`tel:${request.user.phone}`}
                      className="w-full py-2.5 px-3 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-xl text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center justify-center gap-2 hover:bg-blue-100 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Appeler l’élève : {request.user.phone}</span>
                    </a>
                  ) : (
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-bold">
                          <Lock className="w-3.5 h-3.5 text-blue-500" />
                          <span>Numéro de téléphone :</span>
                        </div>
                        <span className="font-mono text-slate-400 dark:text-slate-500 font-semibold tracking-wider">
                          +221 •• ••• •• ••
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Le numéro de l'apprenant est protégé. Débloquez les contacts directs avec l’Accès Enseignant officiel.
                      </p>
                      <button
                        onClick={() => openPaymentModal('teacher_pass', 'Pour débloquer le numéro de cet apprenant')}
                        className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <span>Payer 800 FCFA avec PayDunya</span>
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="w-full py-2 text-slate-400 hover:text-amber-600 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Signaler cette demande</span>
                  </button>
                </>
              ) : (
                <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-center text-xs text-blue-800 dark:text-blue-300 font-semibold border border-blue-100 dark:border-blue-900">
                  Ceci est votre propre demande.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType="request"
        targetId={request.id}
        targetTitle={request.title}
      />
    </div>
  );
};
