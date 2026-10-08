import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  BookOpen,
  GraduationCap,
  MessageSquare,
  Heart,
  Star,
  Settings,
  PlusCircle,
  Edit2,
  Trash2,
  Eye,
  CheckCircle2,
  MapPin,
  Clock,
  Video,
  Users,
  AlertCircle,
  Shield,
  Layers,
  Lock,
  KeyRound,
  CreditCard,
  Sparkles,
  Phone,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { api } from '../services/api.ts';
import { TeachingOffer, LearnerRequest, TeacherProfile, Review, City, PaymentPlanType, PaymentTransaction } from '../types/index.ts';
import { formatFCFA, formatDate } from '../utils/formatters.ts';
import { ProfilePhotoUploader } from '../components/profile/ProfilePhotoUploader.tsx';

interface DashboardPageProps {
  onNavigate: (page: string, params?: any) => void;
  initialTab?: 'overview' | 'profile' | 'offers' | 'requests' | 'reviews' | 'payments' | 'settings';
  onOpenPublishOffer: () => void;
  onOpenPublishRequest: () => void;
  onEditOffer: (offer: TeachingOffer) => void;
  onEditRequest: (request: LearnerRequest) => void;
  onOpenPayment?: (plan: PaymentPlanType) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  initialTab = 'overview',
  onOpenPublishOffer,
  onOpenPublishRequest,
  onEditOffer,
  onEditRequest,
  onOpenPayment,
}) => {
  const {
    user,
    teacherProfile,
    activeRoleMode,
    setActiveRoleMode,
    updateUserProfile,
    changePassword,
    deleteAccount,
    refreshMe,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab);

  // Security / Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dashboard data
  const [summary, setSummary] = useState<{
    myOffers: TeachingOffer[];
    myRequests: LearnerRequest[];
    favoritesCount: number;
    conversationsCount: number;
    unreadMessagesCount: number;
    reviewsReceived: Review[];
    reviewsGiven: Review[];
  } | null>(null);

  const [cities, setCities] = useState<City[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Payments History State
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(false);

  useEffect(() => {
    if (activeTab === 'payments') {
      setLoadingPayments(true);
      api.getMyPayments()
        .then((data) => setPayments(data))
        .catch((err) => console.error(err))
        .finally(() => setLoadingPayments(false));
    }
  }, [activeTab]);

  // Profile Form States
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [bio, setBio] = useState('');
  const [avatar, setAvatar] = useState('');
  const [isTeacher, setIsTeacher] = useState(false);
  const [isLearner, setIsLearner] = useState(false);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);

  // Teacher Profile Form States
  const [tpPresentation, setTpPresentation] = useState('');
  const [tpSubjects, setTpSubjects] = useState<string[]>([]);
  const [tpSubjectInput, setTpSubjectInput] = useState('');
  const [tpLevels, setTpLevels] = useState<string[]>(['Tous niveaux']);
  const [tpExperienceYears, setTpExperienceYears] = useState(1);
  const [tpDiplomas, setTpDiplomas] = useState('');
  const [tpCertifications, setTpCertifications] = useState('');
  const [tpInPerson, setTpInPerson] = useState(true);
  const [tpOnline, setTpOnline] = useState(true);
  const [tpHourlyRate, setTpHourlyRate] = useState(5000);
  const [tpAvailability, setTpAvailability] = useState('');
  const [tpDetailedDescription, setTpDetailedDescription] = useState('');

  // Load summary and cities
  const loadDashboard = async () => {
    try {
      const [sum, cits] = await Promise.all([api.getDashboardSummary(), api.getCities()]);
      setSummary(sum);
      setCities(cits);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadDashboard();
      // Populate profile state
      setFirstName(user.firstName || '');
      setLastName(user.lastName || '');
      setPhone(user.phone || '');
      setCity(user.city || 'Dakar');
      setDistrict(user.district || '');
      setBio(user.bio || '');
      setAvatar(user.avatar || '');
      setIsTeacher(user.isTeacher);
      setIsLearner(user.isLearner);
      setSelectedLanguages(user.languages || ['Français', 'Wolof']);

      if (teacherProfile) {
        setTpPresentation(teacherProfile.presentation || '');
        setTpSubjects(teacherProfile.subjects || []);
        setTpLevels(teacherProfile.levels || ['Tous niveaux']);
        setTpExperienceYears(teacherProfile.experienceYears || 1);
        setTpDiplomas(teacherProfile.diplomas || '');
        setTpCertifications(teacherProfile.certifications || '');
        setTpInPerson(teacherProfile.inPerson);
        setTpOnline(teacherProfile.online);
        setTpHourlyRate(teacherProfile.hourlyRate || 5000);
        setTpAvailability(teacherProfile.availability || '');
        setTpDetailedDescription(teacherProfile.detailedDescription || '');
      }
    }
  }, [user, teacherProfile]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Veuillez vous connecter pour voir votre tableau de bord</h2>
      </div>
    );
  }

  // Handle Profile Save
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      await updateUserProfile({
        firstName,
        lastName,
        phone,
        city,
        district,
        bio,
        avatar,
        isTeacher,
        isLearner,
        languages: selectedLanguages,
      });

      if (isTeacher) {
        await api.updateTeacherProfile({
          presentation: tpPresentation,
          subjects: tpSubjects,
          levels: tpLevels,
          experienceYears: Number(tpExperienceYears),
          diplomas: tpDiplomas,
          certifications: tpCertifications,
          languages: selectedLanguages,
          city,
          inPerson: tpInPerson,
          online: tpOnline,
          hourlyRate: Number(tpHourlyRate),
          availability: tpAvailability,
          detailedDescription: tpDetailedDescription,
        });
      }

      await refreshMe();
      setMessage({ type: 'success', text: 'Profil mis à jour avec succès !' });
      setTimeout(() => setMessage(null), 4000);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Erreur lors de la sauvegarde du profil' });
    }
  };

  // Handle Change Password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);

    if (!currentPassword) {
      setPwMessage({ type: 'error', text: 'Veuillez saisir votre mot de passe actuel.' });
      return;
    }

    if (newPassword.length < 6) {
      setPwMessage({ type: 'error', text: 'Le nouveau mot de passe doit comporter au moins 6 caractères.' });
      return;
    }

    if (newPassword !== newPasswordConfirm) {
      setPwMessage({ type: 'error', text: 'Les deux nouveaux mots de passe ne correspondent pas.' });
      return;
    }

    setPwLoading(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setPwMessage({ type: 'success', text: 'Mot de passe modifié avec succès !' });
      setCurrentPassword('');
      setNewPassword('');
      setNewPasswordConfirm('');
      setTimeout(() => setPwMessage(null), 4000);
    } catch (err: any) {
      setPwMessage({ type: 'error', text: err.message || 'Erreur lors du changement de mot de passe.' });
    } finally {
      setPwLoading(false);
    }
  };

  // Handle Delete Account
  const handleDeleteAccount = async () => {
    if (confirm('Attention : Cette action est irréversible. Voulez-vous définitivement supprimer votre compte Leunkeulé et toutes vos données associées ?')) {
      try {
        await deleteAccount();
        onNavigate('home');
      } catch (err: any) {
        alert(err.message || 'Erreur lors de la suppression du compte.');
      }
    }
  };

  // Add subject tag to teacher profile
  const handleAddSubject = () => {
    if (tpSubjectInput.trim() && !tpSubjects.includes(tpSubjectInput.trim())) {
      setTpSubjects([...tpSubjects, tpSubjectInput.trim()]);
      setTpSubjectInput('');
    }
  };

  const handleRemoveSubject = (sub: string) => {
    setTpSubjects(tpSubjects.filter((s) => s !== sub));
  };

  // Delete Offer
  const handleDeleteOffer = async (id: string) => {
    if (confirm('Voulez-vous vraiment supprimer cette offre de cours ?')) {
      try {
        await api.deleteOffer(id);
        loadDashboard();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Toggle Offer Status
  const handleToggleOfferStatus = async (offer: TeachingOffer) => {
    try {
      const newStatus = offer.status === 'active' ? 'inactive' : 'active';
      await api.updateOffer(offer.id, { status: newStatus });
      loadDashboard();
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Request
  const handleDeleteRequest = async (id: string) => {
    if (confirm('Voulez-vous vraiment supprimer cette demande d’apprentissage ?')) {
      try {
        await api.deleteRequest(id);
        loadDashboard();
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Toggle Request Status
  const handleToggleRequestStatus = async (req: LearnerRequest) => {
    try {
      const newStatus = req.status === 'active' ? 'fulfilled' : 'active';
      await api.updateRequest(req.id, { status: newStatus });
      loadDashboard();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* TOP USER WELCOME & ROLE TOGGLE */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xs">
        <div className="flex items-center gap-4">
          <img
            src={user.avatar}
            alt={user.firstName}
            className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500/20"
          />
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white leading-tight">
              Bonjour, {user.firstName} {user.lastName} 👋
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
              <span>📍 {user.city}</span>
              <span>•</span>
              <span>
                {user.role === 'admin'
                  ? 'Administrateur Leunkeulé'
                  : user.isTeacher && user.isLearner
                  ? 'Enseignant & Apprenant'
                  : user.isTeacher
                  ? 'Enseignant'
                  : 'Apprenant'}
              </span>
            </p>
          </div>
        </div>

        {/* ROLE MODE SWITCHER */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto">
          <div className="p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center w-full sm:w-auto border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveRoleMode('learner')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeRoleMode === 'learner'
                  ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              <span>Mode Apprenant</span>
            </button>
            <button
              onClick={() => setActiveRoleMode('teacher')}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeRoleMode === 'teacher'
                  ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Mode Enseignant</span>
            </button>
          </div>
        </div>
      </div>

      {/* DASHBOARD TABS NAVIGATION */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Vue d’ensemble
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Mon Profil & Compétences
        </button>
        <button
          onClick={() => setActiveTab('offers')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'offers'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Mes Offres ({summary?.myOffers.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'requests'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Mes Demandes ({summary?.myRequests.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'reviews'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Avis & Notes ({summary?.reviewsReceived.length || 0})
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'payments'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Abonnements & Paiements</span>
        </button>
      </div>

      {message && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
              : 'bg-red-50 dark:bg-red-950/60 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* STATS CARDS */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mb-1">
                Mes offres de cours
              </span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {summary?.myOffers.length || 0}
              </span>
            </div>
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mb-1">
                Mes demandes d’élèves
              </span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {summary?.myRequests.length || 0}
              </span>
            </div>
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mb-1">
                Conversations actives
              </span>
              <span className="text-2xl font-black text-slate-900 dark:text-white">
                {summary?.conversationsCount || 0}
              </span>
            </div>
            <div className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold block mb-1">
                Avis reçus
              </span>
              <span className="text-2xl font-black text-amber-500 flex items-center gap-1">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
                {summary?.reviewsReceived.length || 0}
              </span>
            </div>
          </div>

          {/* QUICK SHORTCUTS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* OFFER ACTIONS */}
            <div className="p-6 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-3xl border border-emerald-100 dark:border-emerald-900/40 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 uppercase tracking-wider block mb-1">
                  Espace Enseignant
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Proposer un nouveau cours</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                  Publiez une annonce pour vos cours de Coran, soutien scolaire, langues, informatique ou compétences pros.
                </p>
              </div>
              <button
                onClick={onOpenPublishOffer}
                className="self-start px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-md shadow-emerald-600/20 flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Publier une offre de cours</span>
              </button>
            </div>

            {/* REQUEST ACTIONS */}
            <div className="p-6 bg-blue-50/50 dark:bg-blue-950/20 rounded-3xl border border-blue-100 dark:border-blue-900/40 flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-blue-800 dark:text-blue-400 uppercase tracking-wider block mb-1">
                  Espace Apprenant
                </span>
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">Créer une demande d’apprentissage</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
                  Vous cherchez un enseignant pour vous ou vos enfants ? Précisez votre matière, budget et ville.
                </p>
              </div>
              <button
                onClick={onOpenPublishRequest}
                className="self-start px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-600/20 flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Publier une demande d’élève</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PROFILE & TEACHER SETTINGS */}
      {activeTab === 'profile' && (
        <div className="space-y-8">
          <form onSubmit={handleSaveProfile} className="space-y-8">
          {/* GENERAL PROFILE */}
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2">
              <UserIcon className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Informations Personnelles
            </h2>

            {/* AVATAR UPLOADER & WEBCAM */}
            <div>
              <ProfilePhotoUploader
                currentAvatar={avatar}
                userName={`${firstName} ${lastName}`}
                onAvatarChange={(newAv) => setAvatar(newAv)}
                label="Photo de profil"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Prénom *
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Nom *
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Numéro de Téléphone (Ex: +221 77 123 45 67)</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+221 77 123 45 67"
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Ce numéro reste confidentiel et n’est rendu accessible qu’aux utilisateurs disposant d’un pass officiel vérifié.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Ville principale (Sénégal) *
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Quartier (facultatif)
                </label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Ex: Almadies, Médina, Gouye Mbinde..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Courte présentation
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Quelques mots pour vous présenter brièvement à la communauté..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
              />
            </div>

            {/* RÔLES BIDIRECTIONNELS */}
            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                Mes Rôles sur Leunkeulé
              </label>
              <div className="flex flex-wrap gap-4 text-xs font-semibold">
                <label className="flex items-center gap-2 p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-slate-800 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={isTeacher}
                    onChange={(e) => setIsTeacher(e.target.checked)}
                    className="accent-emerald-600 w-4 h-4"
                  />
                  <span>👨‍🏫 Je propose des cours (Enseignant)</span>
                </label>

                <label className="flex items-center gap-2 p-3 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer text-slate-800 dark:text-slate-200">
                  <input
                    type="checkbox"
                    checked={isLearner}
                    onChange={(e) => setIsLearner(e.target.checked)}
                    className="accent-blue-600 w-4 h-4"
                  />
                  <span>🎓 Je recherche des cours (Apprenant)</span>
                </label>
              </div>
            </div>
          </div>

          {/* TEACHER PROFESSIONAL PROFILE SECTION (IF TEACHER IS CHECKED) */}
          {isTeacher && (
            <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-emerald-200 dark:border-emerald-800/60 shadow-xs space-y-6">
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center gap-2 text-emerald-800 dark:text-emerald-400">
                <BookOpen className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Profil Professionnel Enseignant
              </h2>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Matières ou Spécialités enseignées
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="text"
                    value={tpSubjectInput}
                    onChange={(e) => setTpSubjectInput(e.target.value)}
                    placeholder="Ajouter une matière (Ex: Coran, Anglais, Excel...)"
                    className="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSubject();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Ajouter
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {tpSubjects.map((sub) => (
                    <span
                      key={sub}
                      className="px-2.5 py-1 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-lg flex items-center gap-1.5"
                    >
                      {sub}
                      <button
                        type="button"
                        onClick={() => handleRemoveSubject(sub)}
                        className="text-emerald-700 dark:text-emerald-400 hover:text-emerald-900 dark:hover:text-emerald-200 cursor-pointer"
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Années d’expérience
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={tpExperienceYears}
                    onChange={(e) => setTpExperienceYears(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Tarif indicatif par heure (FCFA)
                  </label>
                  <input
                    type="number"
                    min={1000}
                    step={500}
                    value={tpHourlyRate}
                    onChange={(e) => setTpHourlyRate(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-emerald-800 dark:text-emerald-400 focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Modalités d’enseignement
                  </label>
                  <div className="flex items-center gap-3 pt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpInPerson}
                        onChange={(e) => setTpInPerson(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      <span>Présentiel</span>
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tpOnline}
                        onChange={(e) => setTpOnline(e.target.checked)}
                        className="accent-emerald-600"
                      />
                      <span>En ligne</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Diplômes et formations
                  </label>
                  <input
                    type="text"
                    value={tpDiplomas}
                    onChange={(e) => setTpDiplomas(e.target.value)}
                    placeholder="Ex: Master Anglais (UCAD), Ijaza Coranique, Doctorat..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                    Certifications éventuelles
                  </label>
                  <input
                    type="text"
                    value={tpCertifications}
                    onChange={(e) => setTpCertifications(e.target.value)}
                    placeholder="Ex: IELTS 8.5, Microsoft Excel Expert, TOEFL..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Disponibilités hebdomadaires
                </label>
                <input
                  type="text"
                  value={tpAvailability}
                  onChange={(e) => setTpAvailability(e.target.value)}
                  placeholder="Ex: Soirées en semaine de 18h à 21h, samedis matins..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Description détaillée de votre pédagogie
                </label>
                <textarea
                  rows={4}
                  value={tpDetailedDescription}
                  onChange={(e) => setTpDetailedDescription(e.target.value)}
                  placeholder="Expliquez en détail votre méthodologie de cours, vos réussites, vos supports..."
                  className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm rounded-xl shadow-md shadow-emerald-600/20 cursor-pointer"
            >
              Enregistrer les modifications
            </button>
          </div>
        </form>

        {/* ACCOUNT SECURITY & PASSWORD LIFECYCLE */}
        <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-6">
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                Sécurité & Mot de Passe
              </h2>
            </div>
            <span className="text-xs text-slate-400">
              Dernière connexion : {user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Session active'}
            </span>
          </div>

          {pwMessage && (
            <div
              className={`p-4 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                pwMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
              }`}
            >
              {pwMessage.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
              )}
              <span>{pwMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Mot de passe actuel *
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Nouveau mot de passe (min 6 car.) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  Confirmer le nouveau mot de passe *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPasswordConfirm}
                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:border-emerald-600 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={pwLoading}
              className="px-6 py-2.5 bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 dark:hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {pwLoading ? 'Modification en cours...' : 'Mettre à jour mon mot de passe'}
            </button>
          </form>

          {/* DANGER ZONE */}
          <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-bold text-red-600 dark:text-red-400 uppercase tracking-wider">
                Zone de danger
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Supprimer définitivement votre compte, vos annonces et toutes vos données associées sur Leunkeulé.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDeleteAccount}
              className="px-4 py-2 border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-bold rounded-xl transition-colors cursor-pointer"
            >
              Supprimer mon compte
            </button>
          </div>
        </div>
      </div>
      )}

      {/* TAB 3: MES OFFRES */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Mes annonces de cours publiées ({summary?.myOffers.length || 0})
            </h2>
            <button
              onClick={onOpenPublishOffer}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-emerald-700 cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publier une offre</span>
            </button>
          </div>

          {summary?.myOffers.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Aucune offre publiée pour le moment</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Partagez votre savoir en publiant votre premier cours sur la plateforme.
              </p>
              <button
                onClick={onOpenPublishOffer}
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Créer une offre
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {summary?.myOffers.map((off) => (
                <div
                  key={off.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
                        {off.subject}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          off.status === 'active'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {off.status === 'active' ? 'Active' : 'En pause'}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        {formatFCFA(off.hourlyRate)} / h
                      </span>
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{off.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{off.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleOfferStatus(off)}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {off.status === 'active' ? 'Mettre en pause' : 'Réactiver'}
                    </button>
                    <button
                      onClick={() => onEditOffer(off)}
                      className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="Modifier"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteOffer(off.id)}
                      className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: MES DEMANDES */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Mes demandes d’apprentissage ({summary?.myRequests.length || 0})
            </h2>
            <button
              onClick={onOpenPublishRequest}
              className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 hover:bg-blue-700 cursor-pointer shadow-xs"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Publier une demande</span>
            </button>
          </div>

          {summary?.myRequests.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <GraduationCap className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">Aucune demande publiée</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Vous cherchez un professeur particulier ? Publiez une demande pour être contacté.
              </p>
              <button
                onClick={onOpenPublishRequest}
                className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Créer une demande
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {summary?.myRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 text-xs font-bold">
                        Recherche : {req.subject}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          req.status === 'active'
                            ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {req.status === 'active' ? 'En cours' : 'Pourvue'}
                      </span>
                      <span className="text-xs text-slate-400 dark:text-slate-500">
                        Budget : {formatFCFA(req.budget)} / h
                      </span>
                    </div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">{req.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{req.description}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleToggleRequestStatus(req)}
                      className="px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      {req.status === 'active' ? 'Marquer pourvue' : 'Réactiver'}
                    </button>
                    <button
                      onClick={() => onEditRequest(req)}
                      className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      title="Modifier"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteRequest(req.id)}
                      className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                      title="Supprimer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AVIS */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Avis reçus sur mes cours ({summary?.reviewsReceived.length || 0})
            </h2>

            {summary?.reviewsReceived.length === 0 ? (
              <p className="text-xs text-slate-400 dark:text-slate-500 italic py-4">
                Vous n’avez pas encore reçu d’avis d’élèves.
              </p>
            ) : (
              <div className="space-y-3">
                {summary?.reviewsReceived.map((rev) => (
                  <div key={rev.id} className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl space-y-1.5 border border-slate-100 dark:border-slate-700/50">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 dark:text-white">{rev.authorName}</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{rev.rating}</span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rev.comment}</p>
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 block">{formatDate(rev.createdAt)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: PAIEMENTS & ABONNEMENTS */}
      {activeTab === 'payments' && (
        <div className="space-y-6">
          {/* HEADER BANNER */}
          <div className="p-6 bg-gradient-to-r from-emerald-600 to-teal-700 text-white rounded-3xl shadow-md space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold uppercase tracking-wider">
                Paiements Sénégal 🇸🇳
              </span>
              <span className="text-xs text-emerald-100">Passerelle sécurisée PayDunya (Wave, Orange Money, CB)</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black">
              Vos Formules & Abonnements Leunkeulé
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100 max-w-2xl leading-relaxed">
              Gérez vos accès PayDunya. Débloquez la publication illimitée d’annonces ou accédez aux coordonnées des enseignants en toute sécurité.
            </p>
          </div>

          {/* OFFICIEL TUNNEL DE VENTE : 2 TARIFS SEULEMENT */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* 1. ENSEIGNANT 800F */}
            <div className={`p-6 rounded-3xl border transition-all ${
              user?.isTeacherPaid
                ? 'bg-emerald-50/60 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-black">
                  Catégorie Enseignant
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  800 FCFA
                </span>
              </div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1">
                Accès enseignant — 800 FCFA
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
                Permet de publier un nombre illimité d’offres de cours, de répondre aux apprenants et de débloquer la messagerie directe via PayDunya.
              </p>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Statut : {user?.isTeacherPaid ? '✅ Validé & Actif' : '🔒 Non débloqué'}
                </span>
                <button
                  onClick={() => onOpenPayment?.('teacher_pass')}
                  className="px-4 py-2.5 rounded-xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                >
                  {user?.isTeacherPaid ? 'Pass Enseignant Actif' : 'Payer 800 FCFA avec PayDunya'}
                </button>
              </div>
            </div>

            {/* 2. APPRENANT 500F */}
            <div className={`p-6 rounded-3xl border transition-all ${
              user?.isLearnerPaid
                ? 'bg-teal-50/60 dark:bg-teal-950/40 border-teal-300 dark:border-teal-800'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <span className="px-3 py-1 rounded-full bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300 text-xs font-black">
                  Catégorie Apprenant
                </span>
                <span className="text-xl font-black text-slate-900 dark:text-white">
                  500 FCFA
                </span>
              </div>
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1">
                Accès apprenant — 500 FCFA
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-5 leading-relaxed">
                Accédez directement aux coordonnées complètes et numéros de téléphone des professeurs et publiez vos demandes via PayDunya.
              </p>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Statut : {user?.isLearnerPaid ? '✅ Validé & Actif' : '🔒 Non débloqué'}
                </span>
                <button
                  onClick={() => onOpenPayment?.('learner_pass')}
                  className="px-4 py-2.5 rounded-xl text-xs font-black bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20 transition-all cursor-pointer"
                >
                  {user?.isLearnerPaid ? 'Pass Apprenant Actif' : 'Payer 500 FCFA avec PayDunya'}
                </button>
              </div>
            </div>
          </div>

          {/* PAYMENT HISTORY TABLE */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Historique de vos paiements ({payments.length})
            </h3>

            {loadingPayments ? (
              <p className="text-xs text-slate-400">Chargement de vos transactions...</p>
            ) : payments.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">
                Aucun historique de paiement pour le moment.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold">
                      <th className="pb-2.5">Date</th>
                      <th className="pb-2.5">Formule</th>
                      <th className="pb-2.5">Montant</th>
                      <th className="pb-2.5">Passerelle</th>
                      <th className="pb-2.5">Référence</th>
                      <th className="pb-2.5">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments.map((tx) => (
                      <tr key={tx.id} className="text-slate-700 dark:text-slate-200">
                        <td className="py-3 font-medium">{formatDate(tx.createdAt)}</td>
                        <td className="py-3 font-bold">{tx.planTitle}</td>
                        <td className="py-3 font-black text-emerald-600 dark:text-emerald-400">{formatFCFA(tx.amount)}</td>
                        <td className="py-3 font-semibold text-[11px] text-emerald-700 dark:text-emerald-400">PayDunya</td>
                        <td className="py-3 font-mono text-[10px] text-slate-400">{tx.transactionRef}</td>
                        <td className="py-3">
                          {tx.status === 'completed' ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                              Validé
                            </span>
                          ) : tx.status === 'pending' ? (
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-[10px]">
                              En attente
                            </span>
                          ) : tx.status === 'cancelled' ? (
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-[10px]">
                              Annulé
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 font-bold text-[10px]">
                              Échoué
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
