import React from 'react';
import { X, BookOpen, GraduationCap, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';

interface PublishChoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onChooseOffer: () => void;
  onChooseRequest: () => void;
}

export const PublishChoiceModal: React.FC<PublishChoiceModalProps> = ({
  isOpen,
  onClose,
  onChooseOffer,
  onChooseRequest,
}) => {
  const { user, openAuthModal } = useAuth();

  if (!isOpen) return null;

  const handleSelectOffer = () => {
    onClose();
    if (!user) {
      openAuthModal('login');
    } else {
      onChooseOffer();
    }
  };

  const handleSelectRequest = () => {
    onClose();
    if (!user) {
      openAuthModal('login');
    } else {
      onChooseRequest();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 md:p-8 text-slate-900 dark:text-slate-100">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <span className="inline-block px-3 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-xs font-bold rounded-full mb-2">
            Leunkeulé • Publication
          </span>
          <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Que souhaitez-vous publier ?</h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
            Partagez votre savoir ou trouvez le bon professeur particulier au Sénégal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* OPTION 1: PROPOSE DES COURS */}
          <button
            onClick={handleSelectOffer}
            className="flex flex-col text-left p-5 rounded-2xl border-2 border-emerald-100 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:border-emerald-500 dark:hover:border-emerald-500 transition-all group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-emerald-600 text-white flex items-center justify-center mb-3 shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform">
              <BookOpen className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider mb-1">
              Enseignant
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
              Je propose des cours
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 flex-1">
              Publiez votre annonce de cours, fixez votre tarif indicatif et recevez des demandes d’apprenants.
            </p>
            <div className="flex items-center text-xs font-bold text-emerald-600 dark:text-emerald-400 gap-1 group-hover:translate-x-1 transition-transform">
              <span>Publier mon offre</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>

          {/* OPTION 2: CHERCHE UN ENSEIGNANT */}
          <button
            onClick={handleSelectRequest}
            className="flex flex-col text-left p-5 rounded-2xl border-2 border-blue-100 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:border-blue-500 dark:hover:border-blue-500 transition-all group cursor-pointer"
          >
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center mb-3 shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform">
              <GraduationCap className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-blue-700 dark:text-blue-400 uppercase tracking-wider mb-1">
              Apprenant / Parent
            </span>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
              Je cherche un enseignant
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 flex-1">
              Exprimez vos besoins (matière, niveau, budget, ville). Les enseignants disponibles vous contacteront directement.
            </p>
            <div className="flex items-center text-xs font-bold text-blue-600 dark:text-blue-400 gap-1 group-hover:translate-x-1 transition-transform">
              <span>Publier ma demande</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
