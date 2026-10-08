import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Star,
  MessageSquare,
  Heart,
  ShieldAlert,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Video,
  Users,
  Eye,
  Lock,
  Phone,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { TeachingOffer, User, TeacherProfile, Review } from '../types/index.ts';
import { formatFCFA, formatDate } from '../utils/formatters.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ReportModal } from '../components/modals/ReportModal.tsx';
import { VerifiedBadge } from '../components/common/VerifiedBadge.tsx';

interface OfferDetailPageProps {
  offerId: string;
  onNavigate: (page: string, params?: any) => void;
  onOpenPaymentModal?: (plan?: 'teacher_pass' | 'learner_pass') => void;
}

export const OfferDetailPage: React.FC<OfferDetailPageProps> = ({ offerId, onNavigate }) => {
  const { user, openAuthModal, openPaymentModal } = useAuth();
  const [offer, setOffer] = useState<
    | (TeachingOffer & {
        user?: User;
        categoryName?: string;
        teacherProfile?: TeacherProfile;
        reviews?: Review[];
      })
    | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isFavorite, setIsFavorite] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  useEffect(() => {
    async function loadOffer() {
      setLoading(true);
      setError(null);
      try {
        const data = await api.getOfferById(offerId);
        setOffer(data);
      } catch (err: any) {
        setError(err.message || 'Offre introuvable');
      } finally {
        setLoading(false);
      }
    }
    loadOffer();
  }, [offerId]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">Chargement de l’offre...</div>;
  }

  if (error || !offer) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-red-600">{error || 'Offre introuvable'}</p>
        <button
          onClick={() => onNavigate('marketplace')}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
        >
          Retour aux cours
        </button>
      </div>
    );
  }

  const isOwner = user?.id === offer.userId;

  const handleStartContact = () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (!user.isLearnerPaid && !user.isTeacherPaid && user.role !== 'admin') {
      openPaymentModal('learner_pass', 'Pour contacter cet enseignant via la messagerie');
      return;
    }
    onNavigate('messages', { recipientId: offer.userId, offerId: offer.id });
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    try {
      const res = await api.toggleFavorite({ itemType: 'offer', itemId: offer.id });
      setIsFavorite(res.isFavorite);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* BACK BUTTON */}
      <button
        onClick={() => onNavigate('marketplace')}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Retour aux annonces</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* LEFT COLUMN: MAIN OFFER DETAILS (2 COLS) */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-5">
            {/* BADGES & VIEWS */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                  {offer.subject}
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold">
                  {offer.level}
                </span>
                {offer.mode === 'online' ? (
                  <span className="px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold flex items-center gap-1">
                    <Video className="w-3.5 h-3.5" /> En ligne
                  </span>
                ) : offer.mode === 'in_person' ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Présentiel
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-semibold flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> Présentiel & En ligne
                  </span>
                )}
              </div>

              <span className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500">
                <Eye className="w-3.5 h-3.5" />
                {offer.viewsCount || 1} vues
              </span>
            </div>

            {/* TITLE */}
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white leading-tight">
              {offer.title}
            </h1>

            {/* CITY & POSTED DATE */}
            <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-100 dark:border-slate-800">
              <span className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                {offer.city}
              </span>
              <span>•</span>
              <span>Publié le {formatDate(offer.createdAt)}</span>
            </div>

            {/* DESCRIPTION */}
            <div className="space-y-3">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">Description du cours</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {offer.description}
              </p>
            </div>

            {/* KEY DETAILS GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <span className="text-slate-400 dark:text-slate-500 block font-medium mb-1">Disponibilités</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{offer.availability || 'À convenir'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <span className="text-slate-400 dark:text-slate-500 block font-medium mb-1">Expérience du tuteur</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{offer.experience || 'Confirmé'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <span className="text-slate-400 dark:text-slate-500 block font-medium mb-1">Langues du cours</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{offer.languages?.join(', ') || 'Français'}</span>
              </div>
              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/50">
                <span className="text-slate-400 dark:text-slate-500 block font-medium mb-1">Catégorie</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{offer.categoryName || 'Éducation'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: TEACHER CARD & ACTIONS (1 COL) */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-5 sticky top-24">
            {/* PRICING */}
            <div className="pb-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400 dark:text-slate-500 block">Tarif indicatif</span>
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400">
                  {formatFCFA(offer.hourlyRate)}
                </span>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium"> / heure</span>
              </div>

              <button
                onClick={handleToggleFavorite}
                className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500'
                }`}
              >
                <Heart className={`w-5 h-5 ${isFavorite ? 'fill-rose-500' : ''}`} />
              </button>
            </div>

            {/* TEACHER OVERVIEW */}
            {offer.user && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={offer.user.avatar}
                    alt={offer.user.firstName}
                    className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                        {offer.user.firstName} {offer.user.lastName}
                      </h3>
                      {(offer.teacherProfile?.isVerified || offer.user.isVerifiedTeacher) && (
                        <VerifiedBadge size="sm" showText={false} />
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {offer.teacherProfile?.ratingAverage || 5.0}
                      </span>
                      <span>({offer.reviews?.length || 1} avis)</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                  {offer.teacherProfile?.presentation || offer.user.bio || 'Professeur passionné sur Leunkeulé.'}
                </p>

                <button
                  onClick={() => onNavigate('teacher-profile', { id: offer.userId })}
                  className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline block cursor-pointer"
                >
                  Consulter le profil complet de l’enseignant →
                </button>
              </div>
            )}

            {/* ACTION BUTTONS & SALES FUNNEL */}
            <div className="space-y-3 pt-2">
              {!isOwner ? (
                <>
                  <button
                    onClick={handleStartContact}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm rounded-xl shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Contacter via la messagerie interne</span>
                  </button>

                  {/* COORDONNÉES & NUMÉRO DE TÉLÉPHONE PROTÉGÉ */}
                  {offer.user?.phone ? (
                    <a
                      href={`tel:${offer.user.phone}`}
                      className="w-full py-2.5 px-3 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-2 hover:bg-emerald-100 transition-colors"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Appeler le professeur : {offer.user.phone}</span>
                    </a>
                  ) : (
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-bold">
                          <Lock className="w-3.5 h-3.5 text-amber-500" />
                          <span>Numéro de téléphone :</span>
                        </div>
                        <span className="font-mono text-slate-400 dark:text-slate-500 font-semibold tracking-wider">
                          +221 •• ••• •• ••
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                        Le numéro de contact est protégé. Débloquez les coordonnées complètes de tous les enseignants avec l’accès officiel.
                      </p>
                      <button
                        onClick={() => openPaymentModal('learner_pass', 'Pour débloquer le numéro de téléphone de cet enseignant')}
                        className="w-full py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                      >
                        <span>Payer 500 FCFA avec PayDunya</span>
                      </button>
                    </div>
                  )}

                  <button
                    onClick={() => setReportModalOpen(true)}
                    className="w-full py-2 text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Signaler cette annonce</span>
                  </button>
                </>
              ) : (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 rounded-xl text-center text-xs text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-200 dark:border-emerald-800">
                  Ceci est votre propre annonce.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType="offer"
        targetId={offer.id}
        targetTitle={offer.title}
      />
    </div>
  );
};
