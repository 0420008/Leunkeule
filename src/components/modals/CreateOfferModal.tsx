import React, { useState, useEffect } from 'react';
import { X, BookOpen, AlertCircle, ShieldCheck, Lock, Smartphone } from 'lucide-react';
import { TeachingOffer, Category, City, TeachingMode } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface CreateOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (offer: TeachingOffer) => void;
  categories: Category[];
  cities: City[];
  offerToEdit?: TeachingOffer | null;
}

export const CreateOfferModal: React.FC<CreateOfferModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  categories,
  cities,
  offerToEdit,
}) => {
  const { user, openPaymentModal } = useAuth();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('Tous niveaux');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Dakar');
  const [mode, setMode] = useState<TeachingMode>('both');
  const [hourlyRate, setHourlyRate] = useState<number>(5000);
  const [availability, setAvailability] = useState('');
  const [experience, setExperience] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['Français', 'Wolof']);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (offerToEdit) {
      setTitle(offerToEdit.title);
      setCategoryId(offerToEdit.categoryId);
      setSubject(offerToEdit.subject);
      setLevel(offerToEdit.level);
      setDescription(offerToEdit.description);
      setCity(offerToEdit.city);
      setMode(offerToEdit.mode);
      setHourlyRate(offerToEdit.hourlyRate);
      setAvailability(offerToEdit.availability);
      setExperience(offerToEdit.experience);
      setSelectedLanguages(offerToEdit.languages || ['Français', 'Wolof']);
      setStatus(offerToEdit.status);
    } else {
      setTitle('');
      setCategoryId(categories[0]?.id || 'cat-religieux');
      setSubject('');
      setLevel('Tous niveaux');
      setDescription('');
      setCity(cities[0]?.name || 'Dakar');
      setMode('both');
      setHourlyRate(5000);
      setAvailability('En semaine après 17h et le week-end');
      setExperience('Plusieurs années d’expérience');
      setSelectedLanguages(['Français', 'Wolof']);
      setStatus('active');
    }
  }, [offerToEdit, categories, cities, isOpen]);

  if (!isOpen) return null;

  const toggleLanguage = (lang: string) => {
    if (selectedLanguages.includes(lang)) {
      if (selectedLanguages.length > 1) {
        setSelectedLanguages(selectedLanguages.filter((l) => l !== lang));
      }
    } else {
      setSelectedLanguages([...selectedLanguages, lang]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    if (!user?.isTeacherPaid && user?.role !== 'admin') {
      openPaymentModal('teacher_pass', 'Pour publier vos offres de cours');
      return;
    }

    try {
      const payload: Partial<TeachingOffer> = {
        title,
        categoryId,
        subject,
        level,
        description,
        city,
        mode,
        hourlyRate: Number(hourlyRate),
        availability,
        experience,
        languages: selectedLanguages,
        status,
      };

      if (offerToEdit) {
        const res = await api.updateOffer(offerToEdit.id, payload);
        onSuccess(res.offer);
      } else {
        const res = await api.createOffer(payload);
        onSuccess(res.offer);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l’enregistrement de l’offre');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {offerToEdit ? 'Modifier mon offre de cours' : 'Je propose des cours'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Remplissez les informations pour attirer les apprenants intéressés
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!user?.isTeacherPaid && user?.role !== 'admin' && (
          <div className="mb-4 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-amber-900 dark:text-amber-200 block text-sm">
                  Accès Enseignant — 800 FCFA
                </span>
                <span className="text-amber-700 dark:text-amber-300">
                  La publication d’annonces de cours est protégée et soumise au paiement officiel sécurisé par PayDunya (Wave, Orange Money, etc.).
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal('teacher_pass', 'Pour publier vos offres de cours')}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl shadow-xs whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Payer 800 FCFA avec PayDunya</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Titre de l’annonce *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Cours complets de Coran & règles de Tajwid à domicile ou en ligne"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 font-medium dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Catégorie *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:border-emerald-600"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Matière ou Compétence *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex: Coran, Anglais, Excel, Mathématiques..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Niveau ciblé
              </label>
              <input
                type="text"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="Ex: Tous niveaux, Débutant, BAC S2..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Ville principale *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-sm bg-white dark:bg-slate-800 dark:text-white focus:outline-none focus:border-emerald-600"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Tarif indicatif (FCFA / heure) *
              </label>
              <input
                type="number"
                min={1000}
                step={500}
                required
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 font-semibold text-emerald-800 dark:text-emerald-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Mode d’enseignement *
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMode('in_person')}
                  className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                    mode === 'in_person'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Présentiel
                </button>
                <button
                  type="button"
                  onClick={() => setMode('online')}
                  className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                    mode === 'online'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  En ligne
                </button>
                <button
                  type="button"
                  onClick={() => setMode('both')}
                  className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                    mode === 'both'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Les deux
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Expérience
              </label>
              <input
                type="text"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="Ex: 5 ans d’enseignement, diplômé d’université..."
                className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Disponibilités
            </label>
            <input
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="Ex: Les soirs en semaine dès 18h et samedis matins"
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Langues d’enseignement
            </label>
            <div className="flex flex-wrap gap-2">
              {['Français', 'Wolof', 'Anglais', 'Arabe', 'Espagnol', 'Pulaar', 'Sérère'].map((lang) => {
                const isSelected = selectedLanguages.includes(lang);
                return (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => toggleLanguage(lang)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {lang}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Description détaillée du cours *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Présentez votre méthode d’enseignement, les objectifs du cours, ce que l’apprenant va accomplir et les supports utilisés..."
              className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:border-emerald-600 dark:text-white"
            />
          </div>

          {offerToEdit && (
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Statut de visibilité
              </label>
              <div className="flex items-center gap-4 text-sm">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={status === 'active'}
                    onChange={() => setStatus('active')}
                    className="accent-emerald-600"
                  />
                  <span>Active (Visible sur la marketplace)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="status"
                    checked={status === 'inactive'}
                    onChange={() => setStatus('inactive')}
                    className="accent-emerald-600"
                  />
                  <span>En pause (Masquée)</span>
                </label>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-md shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? 'Enregistrement...'
                : offerToEdit
                ? 'Mettre à jour l’offre'
                : 'Publier mon annonce de cours'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
