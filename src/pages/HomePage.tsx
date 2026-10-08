import React, { useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  CheckCircle,
  MapPin,
  MessageSquare,
  Users,
  Star,
  Award,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Category, City, TeachingOffer, LearnerRequest, TeacherProfile, User } from '../types/index.ts';
import { OfferCard } from '../components/cards/OfferCard.tsx';
import { RequestCard } from '../components/cards/RequestCard.tsx';
import { useAuth } from '../context/AuthContext.tsx';

interface HomePageProps {
  onNavigate: (page: string, params?: any) => void;
  onOpenPublish: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenPublish }) => {
  const { user, openAuthModal } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [featuredOffers, setFeaturedOffers] = useState<TeachingOffer[]>([]);
  const [recentRequests, setRecentRequests] = useState<LearnerRequest[]>([]);
  const [loading, setLoading] = useState(true);

  // Search input
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');

  useEffect(() => {
    async function loadData() {
      try {
        const [cats, cits, offers, reqs] = await Promise.all([
          api.getCategories(),
          api.getCities(),
          api.getOffers(),
          api.getRequests(),
        ]);
        setCategories(cats);
        setCities(cits);
        setFeaturedOffers(offers.slice(0, 3));
        setRecentRequests(reqs.slice(0, 3));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onNavigate('marketplace', {
      search: searchQuery,
      city: selectedCity,
    });
  };

  const handleStartContact = (targetUserId: string, offerId?: string, requestId?: string) => {
    if (!user) {
      openAuthModal('login');
      return;
    }
    onNavigate('messages', { recipientId: targetUserId, offerId, requestId });
  };

  return (
    <div className="space-y-16 pb-16">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-900 via-emerald-800 to-slate-900 text-white pt-16 pb-20 md:pt-24 md:pb-28">
        {/* Subtle decorative background pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Badge Sénégal */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold mb-6 backdrop-blur-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Marketplace Éducative • Sénégal</span>
          </div>

          {/* Main Title */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-[1.15]">
            Trouvez la bonne personne pour{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-amber-200">
              apprendre
            </span>{' '}
            ou{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-emerald-300 to-teal-200">
              enseigner
            </span>
            .
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-base sm:text-lg md:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Découvrez des enseignants qualifiés au Sénégal, partagez vos compétences et trouvez des personnes motivées pour apprendre.
          </p>

          {/* TWO MAIN BIDIRECTIONAL CTA BUTTONS */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5 max-w-md mx-auto">
            <button
              onClick={onOpenPublish}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25 transition-all transform hover:-translate-y-0.5 cursor-pointer"
            >
              <span>👨‍🏫 Je propose des cours</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('marketplace', { tab: 'teachers' })}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm sm:text-base border border-white/20 backdrop-blur-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <span>🎓 Je cherche un enseignant</span>
            </button>
          </div>

          {/* GLOBAL SEARCH BAR */}
          <div className="mt-12 max-w-3xl mx-auto">
            <form
              onSubmit={handleSearchSubmit}
              className="p-2 sm:p-2.5 bg-white rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col sm:flex-row items-center gap-2 text-slate-900 border border-white/20"
            >
              <div className="flex-1 flex items-center gap-2.5 px-3 w-full">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Que voulez-vous apprendre ? (Ex: Coran, Anglais, Maths, Excel...)"
                  className="w-full py-2 text-sm focus:outline-none placeholder:text-slate-400 font-medium"
                />
              </div>

              <div className="h-6 w-px bg-slate-200 hidden sm:block" />

              <div className="flex items-center gap-2 px-3 w-full sm:w-48">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  className="w-full py-2 text-sm bg-transparent focus:outline-none text-slate-700 font-medium"
                >
                  <option value="">Toutes les villes</option>
                  {cities.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="w-full sm:w-auto px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl sm:rounded-2xl transition-all shadow-md shadow-emerald-600/30 flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Rechercher</span>
              </button>
            </form>

            {/* Popular quick tags */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-300">
              <span className="text-slate-400 font-medium">Populaire :</span>
              {['Coran', 'Anglais', 'Mathématiques', 'Excel', 'Arabe', 'Programmation'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onNavigate('marketplace', { search: tag })}
                  className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CATEGORIES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Domaines d’apprentissage
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Explorez par catégories
            </h2>
          </div>
          <button
            onClick={() => onNavigate('marketplace')}
            className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <span>Voir tout le catalogue</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {categories.map((cat) => {
            return (
              <div
                key={cat.id}
                onClick={() => onNavigate('marketplace', { category: cat.id })}
                className="p-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-400 hover:shadow-lg transition-all group cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors shadow-xs">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors mb-1">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed mb-3">
                    {cat.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-400 dark:text-slate-500">
                    {cat.subjects.length} matières
                  </span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                    →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* FEATURED TEACHERS & OFFERS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Enseignants recommandés
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Offres d’enseignement à la une
            </h2>
          </div>
          <button
            onClick={() => onNavigate('marketplace', { tab: 'teachers' })}
            className="text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 flex items-center gap-1 cursor-pointer"
          >
            <span>Explorer tous les enseignants</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredOffers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              onSelect={(selected) => onNavigate('offer-detail', { id: selected.id })}
              onContact={(teacherId, offerId) => handleStartContact(teacherId, offerId)}
            />
          ))}
        </div>
      </section>

      {/* HOW IT WORKS (Comment ça marche) */}
      <section id="how-it-works" className="bg-emerald-50/60 dark:bg-emerald-950/20 border-y border-emerald-100/80 dark:border-emerald-900/40 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
              Simplicité & Efficacité
            </span>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
              Comment fonctionne Leunkeulé ?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-2">
              Une plateforme bidirectionnelle pensée pour faciliter les rencontres pédagogiques partout au Sénégal.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs relative">
              <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center mb-4 text-base shadow-md shadow-emerald-600/20">
                1
              </span>
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-2">
                Recherchez ou Publiez
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Trouvez un professeur particulier selon vos critères ou publiez gratuitement votre annonce d’enseignement ou votre demande d’apprentissage.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs relative">
              <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center mb-4 text-base shadow-md shadow-emerald-600/20">
                2
              </span>
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-2">
                Échangez en direct
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Contactez directement l’enseignant ou l’apprenant via notre messagerie interne sécurisée pour définir les modalités, le tarif et les horaires.
              </p>
            </div>

            <div className="p-6 bg-white dark:bg-slate-900 rounded-2xl border border-emerald-100/80 dark:border-emerald-900/50 shadow-xs relative">
              <span className="w-10 h-10 rounded-xl bg-emerald-600 text-white font-extrabold flex items-center justify-center mb-4 text-base shadow-md shadow-emerald-600/20">
                3
              </span>
              <h3 className="font-extrabold text-lg text-slate-900 dark:text-white mb-2">
                Apprenez en confiance
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Réalisez les cours en présentiel chez vous ou en ligne. Partagez ensuite votre avis et notez l’enseignant pour guider la communauté.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* RECENT LEARNER REQUESTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
          <div>
            <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Besoins récents d’élèves
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Demandes d’apprenants en attente
            </h2>
          </div>
          <button
            onClick={() => onNavigate('marketplace', { tab: 'requests' })}
            className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 cursor-pointer"
          >
            <span>Voir toutes les demandes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {recentRequests.map((request) => (
            <RequestCard
              key={request.id}
              request={request}
              onSelect={(selected) => onNavigate('request-detail', { id: selected.id })}
              onContact={(learnerId, reqId) => handleStartContact(learnerId, undefined, reqId)}
            />
          ))}
        </div>
      </section>

      {/* SENEGAL LOCAL CITIES BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 dark:bg-slate-900/90 rounded-3xl p-8 sm:p-12 text-white relative overflow-hidden border border-slate-800">
          <div className="max-w-2xl relative z-10">
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              Ancrage Local Sénégal
            </span>
            <h3 className="text-2xl sm:text-4xl font-extrabold mt-3 leading-tight">
              Des enseignants disponibles dans toutes les régions du Sénégal
            </h3>
            <p className="text-slate-400 text-xs sm:text-sm mt-3 leading-relaxed">
              Que vous soyez à Dakar, Thiès, Touba, Saint-Louis, Kaolack ou Ziguinchor, trouvez un enseignant proche de votre quartier pour un suivi sérieux et personnalisé.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {['Dakar', 'Thiès', 'Saint-Louis', 'Touba', 'Kaolack', 'Ziguinchor', 'Mbour', 'Rufisque'].map(
                (city) => (
                  <button
                    key={city}
                    onClick={() => onNavigate('marketplace', { city })}
                    className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-600 text-xs font-semibold text-white transition-all cursor-pointer"
                  >
                    📍 {city}
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* FINAL CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-700 text-white shadow-xl">
          <h2 className="text-2xl sm:text-4xl font-black mb-3">
            Prêt à partager votre savoir ou progresser ?
          </h2>
          <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mx-auto mb-6">
            Rejoignez des centaines d’enseignants et d’apprenants déjà inscrits sur Leunkeulé. L’inscription est simple, rapide et 100% gratuite.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={() => (user ? onOpenPublish() : openAuthModal('register'))}
              className="px-6 py-3 rounded-2xl bg-white text-emerald-800 font-extrabold text-sm hover:bg-emerald-50 shadow-md transition-all cursor-pointer"
            >
              Créer mon compte gratuitement
            </button>
            <button
              onClick={() => onNavigate('marketplace')}
              className="px-6 py-3 rounded-2xl bg-emerald-800/60 hover:bg-emerald-800 text-white font-bold text-sm border border-emerald-400/30 transition-all cursor-pointer"
            >
              Découvrir les cours disponibles
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
