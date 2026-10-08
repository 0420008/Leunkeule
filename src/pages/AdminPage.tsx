import React, { useState, useEffect } from 'react';
import {
  Shield,
  Users,
  BookOpen,
  GraduationCap,
  ShieldAlert,
  Star,
  MapPin,
  Trash2,
  CheckCircle,
  Ban,
  Search,
  Plus,
  RefreshCw,
  AlertCircle,
  MessageSquare,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { User, TeachingOffer, LearnerRequest, Report, Review, Category, City, PaymentTransaction } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { formatFCFA, formatDate, formatTimeAgo } from '../utils/formatters.ts';

interface AdminPageProps {
  onNavigate: (page: string, params?: any) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'users' | 'offers' | 'requests' | 'conversations' | 'reports' | 'reviews' | 'categories' | 'cities' | 'payments'>('users');

  // Stats
  const [stats, setStats] = useState<any>(null);

  // Tab Data
  const [usersList, setUsersList] = useState<User[]>([]);
  const [offersList, setOffersList] = useState<TeachingOffer[]>([]);
  const [requestsList, setRequestsList] = useState<LearnerRequest[]>([]);
  const [conversationsList, setConversationsList] = useState<any[]>([]);
  const [reportsList, setReportsList] = useState<Report[]>([]);
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [citiesList, setCitiesList] = useState<City[]>([]);
  const [paymentsList, setPaymentsList] = useState<PaymentTransaction[]>([]);

  // Search
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const [loading, setLoading] = useState(true);
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // New Category / City Modals
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCityName, setNewCityName] = useState('');
  const [newCityRegion, setNewCityRegion] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const [s, u, o, r, rep, rev, cats, cits, convs, pmts] = await Promise.all([
        api.getAdminStats(),
        api.getAdminUsers(),
        api.getOffers(),
        api.getRequests(),
        api.getAdminReports(),
        api.getAdminReviews(),
        api.getCategories(),
        api.getCities(),
        api.getAdminConversations(),
        api.getAdminPayments().catch(() => []),
      ]);
      setStats(s);
      setUsersList(u);
      setOffersList(o);
      setRequestsList(r);
      setReportsList(rep);
      setReviewsList(rev);
      setCategoriesList(cats);
      setCitiesList(cits);
      setConversationsList(convs);
      setPaymentsList(pmts || []);
    } catch (err: any) {
      console.error(err);
      setActionMsg(err.message || 'Erreur lors du chargement des données admin');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAdminConversation = async (convId: string) => {
    if (!confirm('Supprimer définitivement cette conversation et l’ensemble de ses messages ?')) return;
    try {
      await api.deleteConversation(convId);
      setConversationsList((prev) => prev.filter((c) => c.id !== convId));
      setActionMsg('Conversation supprimée avec succès de la base de données.');
      setTimeout(() => setActionMsg(null), 3000);
    } catch (err: any) {
      setActionMsg(err.message || 'Erreur lors de la suppression de la conversation');
    }
  };

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAll();
    }
  }, [user]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <Shield className="w-12 h-12 text-red-500 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Accès Refusé</h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Cette section est strictement réservée aux administrateurs de la plateforme Leunkeulé.
        </p>
        <button
          onClick={() => onNavigate('home')}
          className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white rounded-xl text-xs font-bold"
        >
          Retour à l’accueil
        </button>
      </div>
    );
  }

  // User Actions
  const handleToggleUserStatus = async (targetUser: User) => {
    const nextStatus = targetUser.status === 'active' ? 'suspended' : 'active';
    try {
      await api.updateUserStatus(targetUser.id, nextStatus);
      setUsersList((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, status: nextStatus } : u))
      );
      setActionMsg(`Statut de ${targetUser.firstName} mis à jour : ${nextStatus}`);
      setTimeout(() => setActionMsg(null), 3000);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (targetUserId: string) => {
    if (confirm('Voulez-vous vraiment supprimer cet utilisateur et toutes ses données associées ?')) {
      try {
        await api.deleteUser(targetUserId);
        setUsersList((prev) => prev.filter((u) => u.id !== targetUserId));
        setActionMsg('Utilisateur supprimé avec succès.');
        setTimeout(() => setActionMsg(null), 3000);
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Offer Actions
  const handleDeleteOffer = async (offerId: string) => {
    if (confirm('Supprimer cette offre d’enseignement ?')) {
      try {
        await api.deleteOffer(offerId);
        setOffersList((prev) => prev.filter((o) => o.id !== offerId));
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Request Actions
  const handleDeleteRequest = async (requestId: string) => {
    if (confirm('Supprimer cette demande d’élève ?')) {
      try {
        await api.deleteRequest(requestId);
        setRequestsList((prev) => prev.filter((r) => r.id !== requestId));
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Report Actions
  const handleResolveReport = async (reportId: string, status: 'resolved' | 'dismissed') => {
    try {
      await api.updateReportStatus(reportId, status);
      setReportsList((prev) =>
        prev.map((r) => (r.id === reportId ? { ...r, status } : r))
      );
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Review Actions
  const handleDeleteReview = async (reviewId: string) => {
    if (confirm('Supprimer cet avis abusif ?')) {
      try {
        await api.deleteReview(reviewId);
        setReviewsList((prev) => prev.filter((r) => r.id !== reviewId));
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Category Actions
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName || !newCatSlug) return;
    try {
      const created = await api.createCategory({
        name: newCatName,
        slug: newCatSlug,
        description: newCatDesc,
        subjects: ['Général'],
      });
      setCategoriesList([...categoriesList, created]);
      setNewCatName('');
      setNewCatSlug('');
      setNewCatDesc('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    if (confirm('Supprimer cette catégorie ?')) {
      try {
        await api.deleteCategory(catId);
        setCategoriesList(categoriesList.filter((c) => c.id !== catId));
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // City Actions
  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCityName) return;
    try {
      const created = await api.createCity({
        name: newCityName,
        region: newCityRegion || newCityName,
        isPopular: true,
      });
      setCitiesList([...citiesList, created]);
      setNewCityName('');
      setNewCityRegion('');
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDeleteCity = async (cityId: string) => {
    if (confirm('Supprimer cette ville ?')) {
      try {
        await api.deleteCity(cityId);
        setCitiesList(citiesList.filter((c) => c.id !== cityId));
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  // Filtered Users
  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.toLowerCase();
    const matchQ =
      u.firstName.toLowerCase().includes(q) ||
      u.lastName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.city.toLowerCase().includes(q);
    const matchRole = userRoleFilter === 'all' || u.role === userRoleFilter;
    const matchStatus = userStatusFilter === 'all' || u.status === userStatusFilter;
    return matchQ && matchRole && matchStatus;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* ADMIN TITLE BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              <Shield className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              Supervision Centrale
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
            Espace Administration Leunkeulé
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Contrôle des comptes utilisateurs, modération des annonces, traitement des signalements et gestion des catégories.
          </p>
        </div>

        <button
          onClick={loadAll}
          className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors self-start cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Actualiser</span>
        </button>
      </div>

      {actionMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs sm:text-sm font-semibold text-emerald-800 flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* METRICS OVERVIEW */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Utilisateurs</span>
            <span className="text-xl font-black text-slate-900 dark:text-white">{stats.totalUsers}</span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
              {stats.activeUsers} actifs
            </span>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Offres de cours</span>
            <span className="text-xl font-black text-emerald-700 dark:text-emerald-400">{stats.totalOffers}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">{stats.activeOffers} en ligne</span>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Demandes d’élèves</span>
            <span className="text-xl font-black text-blue-700 dark:text-blue-400">{stats.totalRequests}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {stats.activeRequests} actives
            </span>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Conversations</span>
            <span className="text-xl font-black text-slate-900 dark:text-white">{stats.totalConversations}</span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">
              {stats.totalMessages} messages
            </span>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Signalements</span>
            <span
              className={`text-xl font-black ${
                stats.pendingReports > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'
              }`}
            >
              {stats.pendingReports}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5">à traiter</span>
          </div>
          <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[11px] text-slate-400 font-semibold block">Avis déposés</span>
            <span className="text-xl font-black text-slate-900 dark:text-white">{stats.totalReviews}</span>
            <span className="text-[10px] text-amber-500 block mt-0.5">Note globale</span>
          </div>
        </div>
      )}

      {/* ADMIN NAVIGATION TABS */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-400">
        <button
          onClick={() => setActiveTab('users')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'users' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Utilisateurs ({usersList.length})
        </button>
        <button
          onClick={() => setActiveTab('offers')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'offers' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Offres ({offersList.length})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'requests' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Demandes ({requestsList.length})
        </button>
        <button
          onClick={() => setActiveTab('conversations')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'conversations' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Conversations ({conversationsList.length})
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'reports' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Signalements ({reportsList.length})
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'reviews' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Avis ({reviewsList.length})
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'categories' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Catégories ({categoriesList.length})
        </button>
        <button
          onClick={() => setActiveTab('cities')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'cities' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          Villes ({citiesList.length})
        </button>
        <button
          onClick={() => setActiveTab('payments')}
          className={`px-4 py-2 rounded-xl transition-all shrink-0 cursor-pointer ${
            activeTab === 'payments' ? 'bg-slate-900 dark:bg-emerald-600 text-white shadow-xs' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          💳 Paiements PayDunya ({paymentsList.length})
        </button>
      </div>

      {/* TAB CONTENT: USERS */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          {/* SEARCH & FILTERS BAR */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Rechercher par nom, email, ville..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-xs sm:text-sm bg-white"
              />
            </div>

            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-white"
            >
              <option value="all">Tous les rôles</option>
              <option value="teacher">Enseignants</option>
              <option value="learner">Apprenants</option>
              <option value="both">Les deux</option>
              <option value="admin">Administrateurs</option>
            </select>

            <select
              value={userStatusFilter}
              onChange={(e) => setUserStatusFilter(e.target.value)}
              className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-semibold bg-white"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actifs</option>
              <option value="suspended">Suspendus</option>
            </select>
          </div>

          {/* TABLE OF USERS */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                  <tr>
                    <th className="px-4 py-3">Utilisateur</th>
                    <th className="px-4 py-3">Email & Téléphone</th>
                    <th className="px-4 py-3">Ville</th>
                    <th className="px-4 py-3">Rôle</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={u.avatar}
                            alt=""
                            className="w-8 h-8 rounded-full object-cover border border-slate-200"
                          />
                          <div>
                            <span className="font-bold text-slate-900 block">
                              {u.firstName} {u.lastName}
                            </span>
                            <span className="text-[10px] text-slate-400">ID: {u.id}</span>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-slate-600">
                        <div>{u.email}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono">{u.phone || 'Non renseigné'}</span>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-slate-700 font-medium">📍 {u.city}</td>

                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === 'admin'
                              ? 'bg-purple-100 text-purple-800'
                              : u.isTeacher
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-blue-100 text-blue-800'
                          }`}
                        >
                          {u.role === 'admin' ? 'Admin' : u.isTeacher && u.isLearner ? 'Les deux' : u.isTeacher ? 'Enseignant' : 'Apprenant'}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            u.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}
                        >
                          {u.status === 'active' ? 'Actif' : 'Suspendu'}
                        </span>
                      </td>

                      <td className="px-4 py-3 text-right">
                        {u.role !== 'admin' && (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleToggleUserStatus(u)}
                              title={u.status === 'active' ? 'Suspendre' : 'Réactiver'}
                              className={`p-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                u.status === 'active'
                                  ? 'border-slate-200 text-amber-700 hover:bg-amber-50'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {u.status === 'active' ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              onClick={() => handleDeleteUser(u.id)}
                              title="Supprimer définitivement"
                              className="p-1.5 border border-slate-200 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: OFFERS */}
      {activeTab === 'offers' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Titre & Matière</th>
                  <th className="px-4 py-3">Ville</th>
                  <th className="px-4 py-3">Tarif / h</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {offersList.map((off) => (
                  <tr key={off.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 block">{off.title}</span>
                      <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-semibold">
                        {off.subject}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">📍 {off.city}</td>
                    <td className="px-4 py-3 font-bold text-emerald-800">{formatFCFA(off.hourlyRate)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100">
                        {off.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDeleteOffer(off.id)}
                        className="p-1.5 border border-slate-200 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Supprimer l’offre"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Demande & Matière</th>
                  <th className="px-4 py-3">Ville</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requestsList.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/50">
                    <td className="px-4 py-3">
                      <span className="font-bold text-slate-900 block">{req.title}</span>
                      <span className="text-[10px] text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded font-semibold">
                        {req.subject}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-700">📍 {req.city}</td>
                    <td className="px-4 py-3 font-bold text-blue-800">{formatFCFA(req.budget)}</td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100">
                        {req.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleDeleteRequest(req.id)}
                        className="p-1.5 border border-slate-200 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        title="Supprimer la demande"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: CONVERSATIONS (PERSISTENT STORAGE & SUPERVISION) */}
      {activeTab === 'conversations' && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 rounded-2xl border border-emerald-200 dark:border-emerald-800/60 text-xs text-emerald-900 dark:text-emerald-300 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                Toutes les conversations et messages sont stockés de manière sécurisée et persistante dans la base de données.
              </span>
            </div>
            <span className="font-extrabold text-xs">
              {conversationsList.length} conversations stockées
            </span>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 text-slate-500 uppercase font-bold text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3">Participants</th>
                  <th className="px-4 py-3">Sujet / Contexte</th>
                  <th className="px-4 py-3">Dernier échange</th>
                  <th className="px-4 py-3">Messages</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {conversationsList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      Aucune conversation enregistrée.
                    </td>
                  </tr>
                ) : (
                  conversationsList.map((conv) => (
                    <tr key={conv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="px-4 py-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {conv.participant1 ? `${conv.participant1.firstName} ${conv.participant1.lastName}` : 'Utilisateur 1'}
                            </span>
                            {conv.participant1?.phone && (
                              <span className="text-[10px] text-slate-400 font-mono">({conv.participant1.phone})</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                            <span>↔</span>
                            <span className="font-bold text-slate-700 dark:text-slate-300">
                              {conv.participant2 ? `${conv.participant2.firstName} ${conv.participant2.lastName}` : 'Utilisateur 2'}
                            </span>
                            {conv.participant2?.phone && (
                              <span className="text-[10px] text-slate-400 font-mono">({conv.participant2.phone})</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-medium text-slate-700 dark:text-slate-300 block truncate max-w-xs">
                          {conv.offerTitle || conv.requestTitle || 'Échange direct'}
                        </span>
                        <p className="text-[11px] text-slate-400 truncate max-w-xs">
                          « {conv.lastMessageText || 'Pas de message'} »
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {formatTimeAgo(conv.lastMessageAt)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/50">
                          {conv.messagesCount || 1} msg
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onNavigate('messages', { recipientId: conv.participant1Id })}
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-[10px] font-bold cursor-pointer"
                          >
                            Ouvrir
                          </button>
                          <button
                            onClick={() => handleDeleteAdminConversation(conv.id)}
                            className="p-1.5 border border-slate-200 dark:border-slate-700 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50 cursor-pointer"
                            title="Supprimer la conversation"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: REPORTS */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="divide-y divide-slate-100">
              {reportsList.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">Aucun signalement en cours.</div>
              ) : (
                reportsList.map((rep) => (
                  <div key={rep.id} className="p-5 flex flex-col sm:flex-row items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold uppercase">
                          {rep.targetType}
                        </span>
                        <span className="text-xs font-bold text-slate-900">
                          Motif : {rep.reason}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rep.status === 'pending'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {rep.status === 'pending' ? 'En attente' : 'Traité'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-700 font-semibold">{rep.targetTitle}</p>
                      <p className="text-xs text-slate-500 italic leading-relaxed">"{rep.description}"</p>
                      <span className="text-[10px] text-slate-400 block">
                        Signalé par {rep.reporterName} • {formatDate(rep.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rep.status === 'pending' && (
                        <>
                          <button
                            onClick={() => handleResolveReport(rep.id, 'resolved')}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold cursor-pointer"
                          >
                            Résoudre
                          </button>
                          <button
                            onClick={() => handleResolveReport(rep.id, 'dismissed')}
                            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            Rejeter
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: REVIEWS */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs divide-y divide-slate-100">
            {reviewsList.map((rev) => (
              <div key={rev.id} className="p-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{rev.authorName}</span>
                    <div className="flex items-center gap-0.5 text-amber-400">
                      <Star className="w-3 h-3 fill-amber-400" />
                      <span className="text-xs font-bold text-slate-800">{rev.rating}/5</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  <span className="text-[10px] text-slate-400 block">{formatDate(rev.createdAt)}</span>
                </div>

                <button
                  onClick={() => handleDeleteReview(rev.id)}
                  className="p-1.5 border border-slate-200 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                  title="Supprimer cet avis"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCategory} className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">Ajouter une nouvelle catégorie</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="Nom (Ex: Musique & Arts)"
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <input
                type="text"
                required
                value={newCatSlug}
                onChange={(e) => setNewCatSlug(e.target.value)}
                placeholder="Slug (Ex: musique)"
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                + Ajouter la catégorie
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {categoriesList.map((cat) => (
              <div key={cat.id} className="p-4 bg-white rounded-2xl border border-slate-200 flex items-start justify-between gap-2 shadow-xs">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-900">{cat.name}</h4>
                  <p className="text-[11px] text-slate-500">{cat.description}</p>
                  <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded font-bold block w-fit mt-1">
                    Slug: {cat.slug}
                  </span>
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: CITIES */}
      {activeTab === 'cities' && (
        <div className="space-y-6">
          <form onSubmit={handleCreateCity} className="p-5 bg-white rounded-2xl border border-slate-200 space-y-3">
            <h3 className="font-extrabold text-sm text-slate-900">Ajouter une ville au Sénégal</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newCityName}
                onChange={(e) => setNewCityName(e.target.value)}
                placeholder="Nom de la ville (Ex: Podor)"
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <input
                type="text"
                value={newCityRegion}
                onChange={(e) => setNewCityRegion(e.target.value)}
                placeholder="Région (Ex: Saint-Louis)"
                className="px-3 py-2 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                + Ajouter la ville
              </button>
            </div>
          </form>

          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {citiesList.map((c) => (
              <div key={c.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between gap-1 shadow-xs">
                <span className="font-bold text-xs text-slate-800">📍 {c.name}</span>
                <button
                  onClick={() => handleDeleteCity(c.id)}
                  className="p-1 text-slate-400 hover:text-red-500 rounded"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: PAYMENTS (PAYDUNYA) */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center justify-between">
            <div>
              <h3 className="font-black text-sm text-emerald-900 dark:text-emerald-100">
                Passerelle Unique PayDunya (Sénégal)
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Toutes les transactions Wave, Orange Money et Cartes passent par cette collection centrale.
              </p>
            </div>
            <button
              onClick={loadAll}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold"
            >
              Actualiser
            </button>
          </div>

          {paymentsList.length === 0 ? (
            <div className="p-8 text-center text-slate-400 italic bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
              Aucune transaction PayDunya enregistrée pour le moment.
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto shadow-xs">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">Réf / Token</th>
                    <th className="p-3">Utilisateur</th>
                    <th className="p-3">Formule</th>
                    <th className="p-3">Montant</th>
                    <th className="p-3">Statut</th>
                    <th className="p-3">Date</th>
                    <th className="p-3 text-right">Actions Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {paymentsList.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="p-3">
                        <span className="font-mono font-bold text-slate-800 dark:text-slate-200 block">
                          {tx.transactionRef}
                        </span>
                        {tx.paydunyaToken && (
                          <span className="text-[10px] font-mono text-slate-400 block truncate max-w-xs">
                            Token: {tx.paydunyaToken}
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 block">
                          {tx.userName || tx.userEmail || tx.userId}
                        </span>
                        <span className="text-[10px] text-slate-400 block">
                          {tx.userType === 'teacher' ? 'Enseignant' : 'Apprenant'}
                        </span>
                      </td>
                      <td className="p-3 font-medium">{tx.planTitle}</td>
                      <td className="p-3 font-black text-emerald-600 dark:text-emerald-400">
                        {tx.amount} {tx.currency || 'FCFA'}
                      </td>
                      <td className="p-3">
                        {tx.status === 'completed' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                            Validé
                          </span>
                        ) : tx.status === 'pending' ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                            En attente
                          </span>
                        ) : tx.status === 'cancelled' ? (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold text-[10px]">
                            Annulé
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800 font-bold text-[10px]">
                            Échoué
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-400">{new Date(tx.createdAt).toLocaleString('fr-FR')}</td>
                      <td className="p-3 text-right space-x-1">
                        {tx.status !== 'completed' && (
                          <button
                            onClick={async () => {
                              try {
                                await api.updateAdminPaymentStatus(tx.id, 'completed', 'Validé par admin');
                                loadAll();
                              } catch (e: any) {
                                alert(e.message);
                              }
                            }}
                            className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold"
                          >
                            Valider
                          </button>
                        )}
                        {tx.status === 'pending' && (
                          <button
                            onClick={async () => {
                              try {
                                await api.updateAdminPaymentStatus(tx.id, 'failed', 'Rejeté par admin');
                                loadAll();
                              } catch (e: any) {
                                alert(e.message);
                              }
                            }}
                            className="px-2 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                          >
                            Rejeter
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
