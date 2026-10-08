import React from 'react';
import { TeacherProfile, User } from '../../types/index.ts';
import { formatFCFA } from '../../utils/formatters.ts';
import { Star, MapPin, CheckCircle2, MessageSquare, BookOpen } from 'lucide-react';
import { VerifiedBadge } from '../common/VerifiedBadge.tsx';

interface TeacherCardProps {
  teacher: TeacherProfile & { user?: User };
  onSelect: (teacherId: string) => void;
  onContact: (teacherId: string) => void;
}

export const TeacherCard: React.FC<TeacherCardProps> = ({
  teacher,
  onSelect,
  onContact,
}) => {
  return (
    <div
      onClick={() => onSelect(teacher.userId)}
      className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-500/50 hover:shadow-xl transition-all duration-200 overflow-hidden flex flex-col group cursor-pointer"
    >
      <div className="p-5 flex-1 flex flex-col">
        {/* AVATAR + BASIC INFO */}
        <div className="flex items-start gap-3.5 mb-3.5">
          <div className="relative shrink-0">
            <img
              src={
                teacher.user?.avatar ||
                `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                  teacher.user?.firstName || 'T'
                )}`
              }
              alt={teacher.user?.firstName}
              className="w-14 h-14 rounded-2xl object-cover border border-slate-200"
            />
            <span
              className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center text-white"
              title="Profil vérifié"
            >
              <CheckCircle2 className="w-2.5 h-2.5" />
            </span>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h3 className="font-extrabold text-base text-slate-900 group-hover:text-emerald-700 transition-colors truncate">
                {teacher.user?.firstName} {teacher.user?.lastName}
              </h3>
              {(teacher.isVerified || teacher.user?.isVerifiedTeacher) && (
                <VerifiedBadge size="sm" showText={false} />
              )}
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{teacher.city}</span>
            </div>

            <div className="flex items-center gap-1.5 mt-1.5">
              <div className="flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span className="text-xs font-extrabold text-slate-900">
                  {teacher.ratingAverage ? teacher.ratingAverage.toFixed(1) : '5.0'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                ({teacher.reviewsCount || 1} avis)
              </span>
            </div>
          </div>
        </div>

        {/* SUBJECTS PILLS */}
        <div className="flex flex-wrap gap-1 mb-3">
          {teacher.subjects.slice(0, 3).map((sub) => (
            <span
              key={sub}
              className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-xs font-semibold"
            >
              {sub}
            </span>
          ))}
          {teacher.subjects.length > 3 && (
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">
              +{teacher.subjects.length - 3}
            </span>
          )}
        </div>

        {/* PRESENTATION / BIO */}
        <p className="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed flex-1">
          {teacher.presentation || teacher.detailedDescription}
        </p>

        {/* MODALITIES & RATE */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs mt-auto">
          <div className="space-y-0.5">
            <span className="text-[11px] text-slate-400 block font-medium">Modes :</span>
            <span className="font-semibold text-slate-700">
              {teacher.inPerson && teacher.online
                ? 'Présentiel & En ligne'
                : teacher.inPerson
                ? 'Présentiel uniquement'
                : 'En ligne uniquement'}
            </span>
          </div>

          <div className="text-right">
            <span className="text-base font-extrabold text-emerald-700 block leading-tight">
              {formatFCFA(teacher.hourlyRate)}
            </span>
            <span className="text-[10px] text-slate-400 font-medium">par heure</span>
          </div>
        </div>
      </div>

      {/* FOOTER ACTIONS */}
      <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center gap-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onContact(teacher.userId);
          }}
          className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Contacter</span>
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onSelect(teacher.userId);
          }}
          className="py-2 px-4 rounded-xl border border-slate-200 hover:bg-white text-slate-700 text-xs font-bold transition-colors cursor-pointer"
        >
          Voir profil
        </button>
      </div>
    </div>
  );
};
