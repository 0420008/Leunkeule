import React, { useState, useEffect } from 'react';
import { X, GraduationCap, AlertCircle, Lock, ShieldCheck } from 'lucide-react';
import { LearnerRequest, Category, City, TeachingMode } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (request: LearnerRequest) => void;
  categories: Category[];
  cities: City[];
  requestToEdit?: LearnerRequest | null;
}

export const CreateRequestModal: React.FC<CreateRequestModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  categories,
  cities,
  requestToEdit,
}) => {
  const { user, openPaymentModal } = useAuth();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subject, setSubject] = useState('');
  const [level, setLevel] = useState('Débutant');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Dakar');
  const [mode, setMode] = useState<TeachingMode>('both');
  const [budget, setBudget] = useState<number>(5000);
  const [availability, setAvailability] = useState('');
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>(['Français', 'Wolof']);
  const [status, setStatus] = useState<'active' | 'inactive' | 'fulfilled'>('active');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (requestToEdit) {
      setTitle(requestToEdit.title);
      setCategoryId(requestToEdit.categoryId || categories[0]?.id || '');
      setSubject(requestToEdit.subject);
      setLevel(requestToEdit.level);
      setDescription(requestToEdit.description);
      setCity(requestToEdit.city);
      setMode(requestToEdit.mode);
      setBudget(requestToEdit.budget);
      setAvailability(requestToEdit.availability);
      setSelectedLanguages(requestToEdit.languages || ['Français', 'Wolof']);
      setStatus(requestToEdit.status);
    } else {
      setTitle('');
      setCategoryId(categories[0]?.id || 'cat-langues');
      setSubject('');
      setLevel('Débutant');
      setDescription('');
      setCity(cities[0]?.name || 'Dakar');
      setMode('both');
      setBudget(5000);
      setAvailability('En semaine en soirée ou le week-end');
      setSelectedLanguages(['Français', 'Wolof']);
      setStatus('active');
    }
  }, [requestToEdit, categories, cities, isOpen]);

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

    if (!user?.isLearnerPaid && user?.role !== 'admin') {
      openPaymentModal('learner_pass', 'Pour publier vos demandes d’apprentissage');
      return;
    }

    try {
      const payload: Partial<LearnerRequest> = {
        title,
        categoryId,
        subject,
        level,
        description,
        city,
        mode,
        budget: Number(budget),
        availability,
        languages: selectedLanguages,
        status,
      };

      if (requestToEdit) {
        const res = await api.updateRequest(requestToEdit.id, payload);
        onSuccess(res.request);
      } else {
        const res = await api.createRequest(payload);
        onSuccess(res.request);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l’enregistrement de la demande');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 md:p-8 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-600/20 shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {requestToEdit ? 'Modifier ma demande d’apprentissage' : 'Je cherche un enseignant'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Précisez vos besoins pour que les professeurs qualifiés vous contactent
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900/50 rounded-xl flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 text-red-500 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!user?.isLearnerPaid && user?.role !== 'admin' && (
          <div className="mb-4 p-4 rounded-2xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Lock className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-extrabold text-teal-900 dark:text-teal-200 block text-sm">
                  Accès Apprenant — 500 FCFA
                </span>
                <span className="text-teal-700 dark:text-teal-300">
                  La publication de demandes d’apprentissage est soumise au paiement officiel sécurisé par PayDunya (Wave, Orange Money, etc.).
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openPaymentModal('learner_pass', 'Pour publier vos demandes d’apprentissage')}
              className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl shadow-xs whitespace-nowrap cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Payer 500 FCFA avec PayDunya</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Titre de votre demande *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Je cherche un professeur d’anglais pour améliorer mon niveau à Dakar"
              className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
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
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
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
                Matière ou Compétence recherchée *
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex: Coran, Anglais, Mathématiques, Excel..."
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Votre niveau actuel
              </label>
              <input
                type="text"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                placeholder="Ex: Débutant, BAC..."
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Ville *
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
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
                Budget (FCFA / h)
              </label>
              <input
                type="number"
                min={1000}
                step={500}
                required
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-semibold text-blue-600 dark:text-blue-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Mode souhaité *
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setMode('in_person')}
                className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                  mode === 'in_person'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800'
                }`}
              >
                Présentiel
              </button>
              <button
                type="button"
                onClick={() => setMode('online')}
                className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                  mode === 'online'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800'
                }`}
              >
                En ligne
              </button>
              <button
                type="button"
                onClick={() => setMode('both')}
                className={`py-2 px-2 text-xs font-semibold rounded-xl border text-center transition-all cursor-pointer ${
                  mode === 'both'
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800'
                }`}
              >
                Les deux
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
              Vos disponibilités
            </label>
            <input
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="Ex: Mercredi après-midi et dimanches"
              className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
              Langues souhaitées pour l’échange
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
                        ? 'bg-blue-100 dark:bg-blue-950/80 text-blue-800 dark:text-blue-300 border-blue-300 dark:border-blue-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-slate-300'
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
              Description de votre besoin *
            </label>
            <textarea
              required
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Expliquez votre situation, vos objectifs (ex: examen, voyage, travail), le rythme souhaité et toute précision utile..."
              className="w-full px-3.5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
          </div>

          {requestToEdit && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                Statut
              </label>
              <div className="flex items-center gap-4 text-sm text-slate-800 dark:text-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reqStatus"
                    checked={status === 'active'}
                    onChange={() => setStatus('active')}
                    className="accent-blue-600"
                  />
                  <span>Active (Recherche en cours)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="reqStatus"
                    checked={status === 'fulfilled'}
                    onChange={() => setStatus('fulfilled')}
                    className="accent-blue-600"
                  />
                  <span>Pourvue (Enseignant trouvé)</span>
                </label>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-md shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
            >
              {loading
                ? 'Enregistrement...'
                : requestToEdit
                ? 'Mettre à jour la demande'
                : 'Publier ma demande'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
