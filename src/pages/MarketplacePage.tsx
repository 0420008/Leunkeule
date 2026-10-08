import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  X,
  BookOpen,
  GraduationCap,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
} from 'lucide-react';
import { api } from '../services/api.ts';
import {
  TeachingOffer,
  LearnerRequest,
  Category,
  City,
  TeachingMode,
  FilterOptions,
} from '../types/index.ts';
import { OfferCard } from '../components/cards/OfferCard.tsx';
import { RequestCard } from '../components/cards/RequestCard.tsx';
import { formatFCFA } from '../utils/formatters.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface MarketplacePageProps {
  onNavigate: (page: string, params?: any) => void;
  initialTab?: 'teachers' | 'requests';
  initialSearch?: string;
  initialCategory?: string;
  initialSubject?: string;
  initialCity?: string;
}

export const MarketplacePage: React.FC<MarketplacePageProps> = ({
  onNavigate,
  initialTab = 'teachers',
  initialSearch = '',
  initialCategory = '',
  initialSubject = '',
  initialCity = '',
}) => {
  const { user, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState<'teachers' | 'requests'>(initialTab);

  // Data
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [offers, setOffers] = useState<TeachingOffer[]>([]);
  const [requests, setRequests] = useState<LearnerRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters State
  const [search, setSearch] = useState(initialSearch);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedSubject, setSelectedSubject] = useState(initialSubject);
  const [selectedLevel, setSelectedLevel] = useState('');
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [selectedMode, setSelectedMode] = useState<TeachingMode | 'all'>('all');
  const [maxPrice, setMaxPrice] = useState<number | ''>('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [sortOrder, setSortOrder] = useState<'recent' | 'price_asc' | 'price_desc' | 'rating'>('recent');

  // Mobile Filter Drawer
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Load Categories & Cities once
  useEffect(() => {
    async function loadMeta() {
      try {
        const [cats, cits] = await Promise.all([api.getCategories(), api.getCities()]);
        setCategories(cats);
        setCities(cits);
      } catch (err) {
        console.error(err);
      }
    }
    loadMeta();
  }, []);

  // Fetch Items when filters change
  const fetchItems = async () => {
    setLoading(true);
    try {
      const filterPayload: FilterOptions = {
        search: search.trim() || undefined,
        category: selectedCategory || undefined,
        subject: selectedSubject || undefined,
        level: selectedLevel || undefined,
        city: selectedCity || undefined,
        mode: selectedMode !== 'all' ? selectedMode : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        language: selectedLanguage || undefined,
        sort: sortOrder,
      };

      if (activeTab === 'teachers') {
        const data = await api.getOffers(filterPayload);
        setOffers(data);
      } else {
        const data = await api.getRequests({
          ...filterPayload,
          budget: maxPrice ? Number(maxPrice) : undefined,
        });
        setRequests(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [
    activeTab,
    search,
    selectedCategory,
    selectedSubject,
    selectedLevel,
    selectedCity,
    selectedMode,
    maxPrice,
    selectedLanguage,
    sortOrder,
  ]);

  const handleResetFilters = () => {
    setSearch('');
    setSelectedCategory('');
    setSelectedSubject('');
    setSelectedLevel('');
    setSelectedCity('');
    setSelectedMode('all');
    setMaxPrice('');
    setSelectedLanguage('');
    setSortOrder('recent');
  };

  const hasActiveFilters = Boolean(
    search ||
      selectedCategory ||
      selectedSubject ||
      selectedLevel ||
      selectedCity ||
      selectedMode !== 'all' ||
      maxPrice ||
      selectedLanguage
  );

  const handleContact = (targetUserId: string, offerId?: string, requestId?: string) => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    onNavigate('messages', { recipientId: targetUserId, offerId, requestId });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* HEADER & MARKETPLACE TAB SELECTOR */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
            Marketplace Leunkeulé
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            {activeTab === 'teachers' ? 'Trouver un enseignant' : 'Demandes d’apprentissage'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            {activeTab === 'teachers'
              ? 'Consultez les offres de cours proposées par des professeurs partout au Sénégal.'
              : 'Découvrez les compétences recherchées par les élèves et parents au Sénégal.'}
          </p>
        </div>

        {/* TAB TOGGLE: ENSEIGNANTS VS DEMANDES */}
        <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl self-start border border-slate-200/80 dark:border-slate-700">
          <button
            onClick={() => setActiveTab('teachers')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'teachers'
                ? 'bg-white dark:bg-slate-700 text-emerald-800 dark:text-emerald-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Offres de cours</span>
          </button>
          <button
            onClick={() => setActiveTab('requests')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'requests'
                ? 'bg-white dark:bg-slate-700 text-blue-800 dark:text-blue-300 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Demandes d’élèves</span>
          </button>
        </div>
      </div>

      {/* TOP SEARCH & SORT BAR */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        {/* Search input */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une matière, une compétence, une ville (Ex: Coran, Anglais, Dakar...)"
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Sort select */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setMobileFilterOpen(true)}
            className="md:hidden flex items-center justify-center gap-1.5 px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 w-full cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-emerald-600" />
            <span>Filtres {hasActiveFilters && '•'}</span>
          </button>

          <select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as any)}
            className="px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 w-full sm:w-44"
          >
            <option value="recent">Plus récents</option>
            <option value="price_asc">Tarif croissant</option>
            <option value="price_desc">Tarif décroissant</option>
            {activeTab === 'teachers' && <option value="rating">Mieux notés</option>}
          </select>
        </div>
      </div>

      {/* MAIN TWO-COLUMN CONTENT */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-5 lg:gap-6 items-start">
        {/* DESKTOP & TABLET FILTERS SIDEBAR */}
        <div className="hidden md:block md:col-span-1 bg-white dark:bg-slate-900 p-4 lg:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 lg:space-y-5 sticky top-20">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <span className="font-extrabold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Filter className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              Filtres précis
            </span>
            {hasActiveFilters && (
              <button
                onClick={handleResetFilters}
                className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Réinitialiser
              </button>
            )}
          </div>

          {/* Filter: Category */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Catégorie
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedSubject('');
              }}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            >
              <option value="">Toutes les catégories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter: City */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Ville (Sénégal)
            </label>
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            >
              <option value="">Toutes les villes</option>
              {cities.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Filter: Mode */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Mode d’enseignement
            </label>
            <div className="grid grid-cols-3 gap-1 text-[11px]">
              <button
                type="button"
                onClick={() => setSelectedMode('all')}
                className={`py-1.5 rounded-lg border text-center font-semibold transition-all cursor-pointer ${
                  selectedMode === 'all'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                Tous
              </button>
              <button
                type="button"
                onClick={() => setSelectedMode('in_person')}
                className={`py-1.5 rounded-lg border text-center font-semibold transition-all cursor-pointer ${
                  selectedMode === 'in_person'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                Présentiel
              </button>
              <button
                type="button"
                onClick={() => setSelectedMode('online')}
                className={`py-1.5 rounded-lg border text-center font-semibold transition-all cursor-pointer ${
                  selectedMode === 'online'
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                En ligne
              </button>
            </div>
          </div>

          {/* Filter: Max Price / Budget */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              {activeTab === 'teachers' ? 'Tarif max (FCFA / h)' : 'Budget min (FCFA / h)'}
            </label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : '')}
              placeholder="Ex: 6000"
              className="w-full px-3 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            />
          </div>

          {/* Filter: Language */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Langue
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-emerald-600"
            >
              <option value="">Toutes les langues</option>
              <option value="Français">Français</option>
              <option value="Wolof">Wolof</option>
              <option value="Arabe">Arabe</option>
              <option value="Anglais">Anglais</option>
              <option value="Espagnol">Espagnol</option>
            </select>
          </div>
        </div>

        {/* RESULTS GRID (COL 2/3 on tablet, 3/4 on desktop) */}
        <div className="md:col-span-2 lg:col-span-3 space-y-4">
          {/* RESULTS COUNT & ACTIVE TAGS */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {activeTab === 'teachers'
                ? `${offers.length} offre${offers.length > 1 ? 's' : ''} disponible${
                    offers.length > 1 ? 's' : ''
                  }`
                : `${requests.length} demande${requests.length > 1 ? 's' : ''} d’élève${
                    requests.length > 1 ? 's' : ''
                  }`}
            </span>

            {hasActiveFilters && (
              <div className="flex flex-wrap gap-1.5">
                {selectedCategory && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1 font-medium">
                    Catégorie
                    <button onClick={() => setSelectedCategory('')}>✕</button>
                  </span>
                )}
                {selectedCity && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1 font-medium">
                    📍 {selectedCity}
                    <button onClick={() => setSelectedCity('')}>✕</button>
                  </span>
                )}
                {selectedMode !== 'all' && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1 font-medium">
                    {selectedMode === 'in_person' ? 'Présentiel' : 'En ligne'}
                    <button onClick={() => setSelectedMode('all')}>✕</button>
                  </span>
                )}
                {maxPrice && (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 flex items-center gap-1 font-medium">
                    ≤ {formatFCFA(Number(maxPrice))}
                    <button onClick={() => setMaxPrice('')}>✕</button>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* LISTING CONTENT */}
          {loading ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-400 text-sm">
              Chargement des résultats...
            </div>
          ) : activeTab === 'teachers' ? (
            offers.length === 0 ? (
              <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
                <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Aucune offre de cours trouvée</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                  Aucun enseignant ne correspond exactement à vos critères. Essayez d’élargir vos filtres ou effectuez une autre recherche.
                </p>
                {hasActiveFilters && (
                  <button
                    onClick={handleResetFilters}
                    className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                  >
                    Effacer les filtres
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
                {offers.map((offer) => (
                  <OfferCard
                    key={offer.id}
                    offer={offer}
                    onSelect={(selected) => onNavigate('offer-detail', { id: selected.id })}
                    onContact={(teacherId, offerId) => handleContact(teacherId, offerId)}
                  />
                ))}
              </div>
            )
          ) : requests.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <GraduationCap className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">Aucune demande trouvée</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                Aucun apprenant ne recherche actuellement pour ces critères précis.
              </p>
              {hasActiveFilters && (
                <button
                  onClick={handleResetFilters}
                  className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 cursor-pointer"
                >
                  Effacer les filtres
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-5">
              {requests.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  onSelect={(selected) => onNavigate('request-detail', { id: selected.id })}
                  onContact={(learnerId, reqId) => handleContact(learnerId, undefined, reqId)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MOBILE FILTER DRAWER */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl p-6 max-h-[85vh] overflow-y-auto space-y-4 border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <span className="font-extrabold text-base text-slate-900 dark:text-white">Filtres</span>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-full"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Catégorie</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm"
              >
                <option value="">Toutes</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Ville</label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm"
              >
                <option value="">Toutes</option>
                {cities.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {['all', 'in_person', 'online'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMode(m as any)}
                    className={`py-2 text-xs font-bold rounded-xl border ${
                      selectedMode === m
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {m === 'all' ? 'Tous' : m === 'in_person' ? 'Présentiel' : 'En ligne'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-1">Tarif max</label>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : '')}
                placeholder="FCFA / h"
                className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm"
              />
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex-1 py-3 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Réinitialiser
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 py-3 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Appliquer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
