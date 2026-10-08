import React from 'react';
import { ShieldCheck } from 'lucide-react';

interface FooterProps {
  onNavigate: (page: string, params?: any) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-900 dark:bg-slate-950 text-slate-400 border-t border-slate-800 pt-8 pb-20 md:pb-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* COMPACT MAIN FOOTER ROW */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 pb-6 border-b border-slate-800/80">
          {/* BRAND & TAGLINE */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <button
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 group cursor-pointer text-left"
            >
              <img
                src="/logo.png"
                alt="Logo Leunkeulé"
                className="w-8 h-8 rounded-full object-contain shrink-0 shadow-sm border border-emerald-500/30 group-hover:scale-105 transition-transform bg-white"
              />
              <span className="font-extrabold text-lg tracking-tight text-white">
                Leun<span className="text-emerald-400">kelé</span>
              </span>
              <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/70 border border-emerald-800/60 px-1.5 py-0.5 rounded ml-1">
                Sénégal
              </span>
            </button>
            <span className="hidden sm:inline text-slate-600">|</span>
            <p className="text-xs text-slate-400 max-w-sm leading-snug">
              Plateforme d’apprentissage et de partage de compétences partout au Sénégal.
            </p>
          </div>

          {/* QUICK LINKS INLINE */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold">
            <button
              onClick={() => onNavigate('marketplace', { tab: 'teachers' })}
              className="hover:text-emerald-400 text-slate-300 transition-colors cursor-pointer"
            >
              Trouver un cours
            </button>
            <button
              onClick={() => onNavigate('marketplace', { tab: 'requests' })}
              className="hover:text-emerald-400 text-slate-300 transition-colors cursor-pointer"
            >
              Demandes d’élèves
            </button>
            <button
              onClick={() => onNavigate('home', { scrollTo: 'how-it-works' })}
              className="hover:text-emerald-400 text-slate-300 transition-colors cursor-pointer"
            >
              Comment ça marche
            </button>
            <button
              onClick={() => onNavigate('dashboard')}
              className="hover:text-emerald-400 text-slate-300 transition-colors cursor-pointer"
            >
              Mon Espace
            </button>
          </div>
        </div>

        {/* BOTTOM SUB-BAR */}
        <div className="pt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span>© {new Date().getFullYear()} Leunkeulé Sénégal. Fait avec passion pour l'éducation.</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-emerald-400/90 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Sécurisé & Vérifié
            </span>
            <span>•</span>
            <span className="hover:text-slate-400 cursor-pointer">Confidentialité</span>
            <span>•</span>
            <span className="hover:text-slate-400 cursor-pointer">Conditions</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

