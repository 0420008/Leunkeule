import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Star,
  MessageSquare,
  Heart,
  ShieldAlert,
  Award,
  GraduationCap,
  Calendar,
  Languages,
  CheckCircle2,
  Clock,
  ArrowLeft,
  Share2,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { TeacherProfile, User, TeachingOffer, Review } from '../types/index.ts';
import { formatFCFA, formatDate } from '../utils/formatters.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ReviewModal } from '../components/modals/ReviewModal.tsx';
import { ReportModal } from '../components/modals/ReportModal.tsx';
import { OfferCard } from '../components/cards/OfferCard.tsx';
import { VerifiedBadge } from '../components/common/VerifiedBadge.tsx';
import { PaymentPlanType } from '../types/index.ts';
import { Phone, Lock } from 'lucide-react';

interface TeacherProfilePageProps {
  teacherId?: string;
  userId?: string;
  onNavigate: (page: string, params?: any) => void;
  onOpenPayment?: (plan: PaymentPlanType) => void;
}

export const TeacherProfilePage: React.FC<TeacherProfilePageProps> = ({
  teacherId,
  userId,
  onNavigate,
  onOpenPayment,
}) => {
  const effectiveId = teacherId || userId || '';
  const { user, openAuthModal, openPaymentModal } = useAuth();
  const [profile, setProfile] = useState<
    | (TeacherProfile & {
        user: User;
        activeOffers: TeachingOffer[];
        reviews: Review[];
      })
    | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);

  useEffect(() => {
    async function loadTeacher() {
      if (!effectiveId) return;
      setLoading(true);
      setError(null);
      try {
        const data = await api.getTeacherById(effectiveId);
        setProfile(data);
      } catch (err: any) {
        setError(err.message || 'Impossible de charger cet enseignant');
      } finally {
        setLoading(false);
      }
    }
    loadTeacher();
  }, [teacherId]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center text-slate-400">
        Chargement du profil de l’enseignant...
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-sm text-red-600">{error || 'Enseignant introuvable'}</p>
        <button
          onClick={() => onNavigate('marketplace')}
          className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold"
        >
          Retour aux enseignants
        </button>
      </div>
    );
  }

  const isOwner = user?.id === profile.user.id;

  const handleStartContact = () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    if (user.role !== 'admin' && !user.isTeacherPaid && !user.isLearnerPaid) {
      openPaymentModal('learner_pass', 'Pour contacter cet enseignant via la messagerie');
      return;
    }
    onNavigate('messages', { recipientId: profile.user.id });
  };

  const handleToggleFavorite = async () => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    try {
      const res = await api.toggleFavorite({ itemType: 'teacher', itemId: profile.user.id });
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
        <span>Retour aux résultats</span>
      </button>

      {/* TOP HERO PROFILE CARD */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 sm:p-8 overflow-hidden relative">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4 sm:gap-5">
            <div className="relative shrink-0">
              <img
                src={profile.user.avatar}
                alt={profile.user.firstName}
                className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl object-cover border-2 border-emerald-500/20 shadow-md"
              />
              <span className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full border-2 border-white dark:border-slate-900 flex items-center justify-center text-white">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
                  {profile.user.firstName} {profile.user.lastName}
                </h1>
                {profile.isVerified || profile.user.isVerifiedTeacher ? (
                  <VerifiedBadge size="sm" />
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold">
                    Enseignant
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
                <span className="flex items-center gap-1 font-medium">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {profile.city}
                  {profile.user.district ? ` (${profile.user.district})` : ''}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {profile.ratingAverage ? profile.ratingAverage.toFixed(1) : '5.0'}
                  <span className="font-normal text-slate-400">
                    ({profile.reviewsCount || profile.reviews?.length || 0} avis)
                  </span>
                </span>
                <span>•</span>
                <span>Inscrit en {formatDate(profile.user.createdAt)}</span>
              </div>
            </div>
          </div>

          {/* ACTION BUTTONS & PRICING */}
          <div className="flex flex-col sm:items-end w-full sm:w-auto gap-3">
            <div>
              <span className="text-2xl font-black text-emerald-700 dark:text-emerald-400 block leading-tight">
                {formatFCFA(profile.hourlyRate)}
              </span>
              <span className="text-[11px] text-slate-400 font-medium">par heure de cours</span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              {!isOwner && (
                <>
                  <button
                    onClick={handleStartContact}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Contacter via messagerie</span>
                  </button>

                  {/* COORDONNÉES DIRECTES PROTÉGÉES */}
                  {profile.user.phone ? (
                    <a
                      href={`tel:${profile.user.phone}`}
                      className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-emerald-100 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{profile.user.phone}</span>
                    </a>
                  ) : (
                    <button
                      onClick={() => openPaymentModal('learner_pass', 'Pour débloquer le numéro de téléphone de cet enseignant')}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-300 hover:text-emerald-700 font-bold text-xs flex items-center justify-center gap-1.5 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer"
                      title="Débloquer le numéro de téléphone de cet enseignant"
                    >
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      <span>Débloquer le téléphone (500 F)</span>
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleToggleFavorite}
                      className={`p-2.5 rounded-xl border transition-colors cursor-pointer ${
                        isFavorite
                          ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-900 text-rose-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-rose-500 hover:bg-rose-50/50'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFavorite ? 'fill-rose-500' : ''}`} />
                    </button>

                    <button
                      onClick={() => setReportModalOpen(true)}
                      title="Signaler cet enseignant"
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-600 hover:bg-amber-50/50 transition-colors cursor-pointer"
                    >
                      <ShieldAlert className="w-4 h-4" />
                    </button>
                  </div>
                </>
              )}

              {isOwner && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onNavigate('dashboard', { tab: 'profile' })}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                  >
                    Modifier mon profil
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SUMMARY BADGES ROW */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-6 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block font-medium mb-1">Matières</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">
              {profile.subjects.join(', ') || 'Général'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block font-medium mb-1">Expérience</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">
              {profile.experienceYears} an{profile.experienceYears > 1 ? 's' : ''}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block font-medium mb-1">Modalités</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">
              {profile.inPerson && profile.online
                ? 'Présentiel & En ligne'
                : profile.inPerson
                ? 'Présentiel uniquement'
                : 'En ligne'}
            </span>
          </div>

          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-800">
            <span className="text-slate-400 block font-medium mb-1">Langues parlées</span>
            <span className="font-extrabold text-slate-900 dark:text-white text-sm">
              {profile.languages?.join(', ') || 'Français, Wolof'}
            </span>
          </div>
        </div>
      </div>

      {/* DETAILED CONTENT & SIDEBAR */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* MAIN BODY (2 COLS) */}
        <div className="md:col-span-2 space-y-8">
          {/* PRESENTATION */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Présentation & Pédagogie</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {profile.detailedDescription || profile.presentation}
            </p>
          </div>

          {/* DIPLOMAS & CERTIFICATIONS */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Diplômes & Certifications
            </h2>

            <div className="space-y-3 text-xs sm:text-sm">
              {profile.diplomas && (
                <div className="p-3.5 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900 flex items-start gap-3">
                  <GraduationCap className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">Formation & Diplômes</span>
                    <span className="text-slate-600 dark:text-slate-300">{profile.diplomas}</span>
                  </div>
                </div>
              )}

              {profile.certifications && (
                <div className="p-3.5 rounded-2xl bg-blue-50/50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 flex items-start gap-3">
                  <Award className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">Certifications professionnelles</span>
                    <span className="text-slate-600 dark:text-slate-300">{profile.certifications}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* COURSES OFFERED BY THIS TEACHER */}
          {profile.activeOffers && profile.activeOffers.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Offres publiées par cet enseignant ({profile.activeOffers.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {profile.activeOffers.map((off) => (
                  <OfferCard
                    key={off.id}
                    offer={off}
                    onSelect={(selected) => onNavigate('offer-detail', { id: selected.id })}
                    onContact={() => handleStartContact()}
                  />
                ))}
              </div>
            </div>
          )}

          {/* REVIEWS & RATINGS */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">Avis & Évaluations</h2>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex items-center text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= Math.round(profile.ratingAverage || 5)
                            ? 'fill-amber-400'
                            : 'text-slate-200 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {profile.ratingAverage ? profile.ratingAverage.toFixed(1) : '5.0'} / 5
                  </span>
                  <span className="text-xs text-slate-400">
                    ({profile.reviews?.length || 0} avis vérifiés)
                  </span>
                </div>
              </div>

              {!isOwner && (
                <button
                  onClick={() => {
                    if (!user) openAuthModal('login');
                    else setReviewModalOpen(true);
                  }}
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  Laisser un avis
                </button>
              )}
            </div>

            {/* REVIEWS LIST */}
            <div className="space-y-4">
              {profile.reviews && profile.reviews.length > 0 ? (
                profile.reviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            rev.authorAvatar ||
                            `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                              rev.authorName || 'A'
                            )}`
                          }
                          alt=""
                          className="w-7 h-7 rounded-full object-cover"
                        />
                        <span className="text-xs font-bold text-slate-900 dark:text-white">
                          {rev.authorName || 'Apprenant Leunkeulé'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white">{rev.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                    <span className="text-[10px] text-slate-400 block">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 italic py-4 text-center">
                  Aucun avis pour le moment. Soyez le premier à donner votre avis !
                </p>
              )}
            </div>
          </div>
        </div>

        {/* SIDEBAR INFO (1 COL) */}
        <div className="space-y-6">
          {/* AVAILABILITY BOX */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Disponibilités habituelles
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {profile.availability || 'À convenir avec l’enseignant'}
            </p>
          </div>

          {/* TARGET LEVELS */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">Niveaux enseignés</h3>
            <div className="flex flex-wrap gap-1.5">
              {profile.levels?.map((lvl) => (
                <span
                  key={lvl}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium"
                >
                  {lvl}
                </span>
              ))}
            </div>
          </div>

          {/* SAFETY GUARANTEE */}
          <div className="bg-emerald-50/60 dark:bg-emerald-950/40 p-5 rounded-3xl border border-emerald-100 dark:border-emerald-900 space-y-2">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 block">
              Engagement de confiance Leunkeulé
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Les coordonnées privées des enseignants et apprenants ne sont jamais publiées ouvertement. Tous les premiers échanges se font par messagerie sécurisée.
            </p>
          </div>
        </div>
      </div>

      {/* MODALS */}
      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        teacherId={profile.user.id}
        teacherName={`${profile.user.firstName} ${profile.user.lastName}`}
        onSuccess={(newRev) => {
          setProfile({
            ...profile,
            reviews: [newRev, ...(profile.reviews || [])],
            reviewsCount: (profile.reviewsCount || 0) + 1,
          });
        }}
      />

      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        targetType="profile"
        targetId={profile.user.id}
        targetTitle={`Profil de ${profile.user.firstName} ${profile.user.lastName}`}
      />
    </div>
  );
};
