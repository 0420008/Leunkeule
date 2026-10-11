import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Unlock,
  AlertCircle,
  Loader2,
  Check,
  RefreshCw,
  ExternalLink,
  Smartphone,
  CreditCard,
  ArrowRight,
  Info,
} from 'lucide-react';
import { PaymentPlanType, PaymentStatus, PaymentTransaction } from '../../types/index.ts';
import { api } from '../../services/api.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import { formatFCFA } from '../../utils/formatters.ts';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlan?: PaymentPlanType;
  onSuccess?: (plan: PaymentPlanType) => void;
  actionReason?: string; // ex: "Pour contacter cet enseignant", "Pour publier votre annonce"
}

interface PlanOption {
  type: PaymentPlanType;
  title: string;
  categoryLabel: string;
  amount: number;
  badge: string;
  tagline: string;
  features: string[];
}

// TARIFS OFFICIELS STRICTS :
// Enseignant : 800 FCFA
// Apprenant : 500 FCFA
const PLANS: PlanOption[] = [
  {
    type: 'teacher_pass',
    title: 'Accès Enseignant — 800 FCFA',
    categoryLabel: 'Enseignant',
    amount: 800,
    badge: '800 FCFA',
    tagline: 'Pour publier vos annonces de cours et échanger avec les élèves',
    features: [
      'Paiement sécurisé centralisé par PayDunya',
      'Publication illimitée de vos annonces de cours',
      'Messagerie interne directe avec les apprenants et parents',
      'Accès aux coordonnées des demandes d’élèves',
      'Visibilité de votre profil sur toute la plateforme au Sénégal',
    ],
  },
  {
    type: 'learner_pass',
    title: 'Accès Apprenant — 500 FCFA',
    categoryLabel: 'Apprenant',
    amount: 500,
    badge: '500 FCFA',
    tagline: 'Pour débloquer les numéros de téléphone et contacter les professeurs',
    features: [
      'Paiement sécurisé centralisé par PayDunya',
      'Déblocage des numéros de téléphone de tous les professeurs',
      'Messagerie interne instantanée illimitée',
      'Publication illimitée de vos demandes d’apprentissage',
      'Accès permanent sans réabonnement mensuel contraignant',
    ],
  },
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  initialPlan = 'teacher_pass',
  onSuccess,
  actionReason,
}) => {
  const { user, refreshMe, openAuthModal, isAuthenticated } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<PaymentPlanType>(initialPlan);

  // Étape du tunnel : 'checkout' | 'waiting' | 'result'
  const [step, setStep] = useState<'checkout' | 'waiting' | 'result'>('checkout');

  // Transaction active
  const [activeTx, setActiveTx] = useState<PaymentTransaction | null>(null);
  const [invoiceUrl, setInvoiceUrl] = useState<string | null>(null);
  const [invoiceToken, setInvoiceToken] = useState<string | null>(null);

  // État de la vérification
  const [verificationStatus, setVerificationStatus] = useState<PaymentStatus | 'idle'>('idle');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Configuration PayDunya serveur (mode test/live, configuré)
  const [paydunyaMeta, setPaydunyaMeta] = useState<{
    configured: boolean;
    mode: 'test' | 'live';
    message: string;
  }>({ configured: false, mode: 'test', message: '' });

  const [selectedOperator, setSelectedOperator] = useState<'wave' | 'orange_money' | 'free_money' | 'card'>('wave');
  const [phoneNumber, setPhoneNumber] = useState<string>('77 842 12 34');

  useEffect(() => {
    if (initialPlan) {
      setSelectedPlan(initialPlan);
    }
    if (isOpen) {
      setStep('checkout');
      setActiveTx(null);
      setInvoiceUrl(null);
      setInvoiceToken(null);
      setVerificationStatus('idle');
      setStatusMessage('');
      setError(null);

      // Charger le statut PayDunya
      api.getPayDunyaStatus()
        .then((res) => {
          setPaydunyaMeta({
            configured: res.isConfigured,
            mode: res.mode,
            message: res.message,
          });
        })
        .catch(() => {});
    }
  }, [initialPlan, isOpen]);

  if (!isOpen) return null;

  const currentPlan = PLANS.find((p) => p.type === selectedPlan) || PLANS[0];
  const isAlreadyPaid = selectedPlan === 'teacher_pass' ? user?.isTeacherPaid : user?.isLearnerPaid;

  // 1. Initialiser le paiement avec PayDunya
  const handleInitiatePayDunya = async () => {
    setError(null);

    if (!isAuthenticated) {
      onClose();
      openAuthModal('login');
      return;
    }

    setLoading(true);
    try {
      const returnUrl = `${window.location.origin}/?payment_status=completed`;
      const cancelUrl = `${window.location.origin}/?payment_status=cancelled`;

      const res = await api.initiatePayment({
        planType: selectedPlan,
        returnUrl,
        cancelUrl,
      });

      if (res.success && res.transaction) {
        setActiveTx(res.transaction);
        setInvoiceUrl(res.redirectUrl);
        setInvoiceToken(res.token);
        setStep('waiting');
        setVerificationStatus('pending');
        setStatusMessage(res.message || 'Facture PayDunya créée avec succès.');

        // Ouvrir la page officielle de paiement PayDunya dans un nouvel onglet UNIQUEMENT s'il s'agit d'un lien officiel externe
        const isExternalUrl = Boolean(res.redirectUrl && /^https?:\/\//i.test(res.redirectUrl));
        if (isExternalUrl && res.redirectUrl) {
          try {
            const opened = window.open(res.redirectUrl, '_blank');
            if (!opened) {
              console.warn('Ouverture automatique bloquée par le navigateur, utilisez le bouton.');
            }
          } catch (e) {
            console.warn('Erreur ouverture lien PayDunya:', e);
          }
        }
      } else {
        setError(res.message || 'Impossible d’initialiser le paiement avec PayDunya.');
      }
    } catch (err: any) {
      console.error('Erreur initiation PayDunya:', err);
      setError(err.message || 'Erreur lors de la communication avec la passerelle PayDunya.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Vérifier le statut réel auprès de PayDunya ou valider en test
  const handleVerifyPayment = async (simulate = false) => {
    if (!activeTx && !invoiceToken) return;

    setVerifying(true);
    setError(null);

    try {
      const res = await api.verifyPayment({
        transactionId: activeTx?.id,
        token: invoiceToken || activeTx?.paydunyaToken,
        simulate,
      });

      setVerificationStatus(res.status);
      setStatusMessage(res.message);

      if (res.transaction) {
        setActiveTx(res.transaction);
      }

      if (res.status === 'completed') {
        setStep('result');
        await refreshMe();
        if (onSuccess) {
          onSuccess(selectedPlan);
        }
      } else if (res.status === 'cancelled' || res.status === 'failed' || res.status === 'expired') {
        setStep('result');
      }
    } catch (err: any) {
      console.error('Erreur vérification PayDunya:', err);
      setError(err.message || 'Erreur lors de la vérification avec les serveurs PayDunya.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paydunya-modal-title"
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-auto text-slate-900 dark:text-slate-100 transition-all">
        {/* BANDEAU SUPÉRIEUR PAYDUNYA */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-sky-700 px-5 sm:px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center">
                <ShieldCheck className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-black tracking-widest text-emerald-200 block">
                  Passerelle Officielle
                </span>
                <h3 id="paydunya-modal-title" className="font-extrabold text-base sm:text-lg leading-tight">
                  Paiement sécurisé par PayDunya
                </h3>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/20 text-white/90 transition-colors"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* CONTENU PRINCIPAL DU TUNNEL */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* CONTEXTE DU DÉBLOCAGE */}
          {actionReason && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-xl flex items-start space-x-2.5 text-xs text-amber-900 dark:text-amber-200">
              <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Accès réservé : </span>
                <span>{actionReason}. Débloquez cette fonctionnalité en un clic.</span>
              </div>
            </div>
          )}

          {/* DÉJÀ PAYÉ / DÉBLOQUÉ */}
          {isAlreadyPaid && step === 'checkout' && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex items-center space-x-3 text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div className="text-xs">
                <p className="font-bold">Vous possédez déjà ce forfait !</p>
                <p className="text-emerald-700 dark:text-emerald-300">
                  Votre compte bénéficie de tous les accès débloqués pour cette catégorie.
                </p>
              </div>
            </div>
          )}

          {/* ERREUR GLOBALE */}
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-xl flex items-start space-x-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* ======================================================== */}
          {/* ÉTAPE 1 : CHOIX DU FORFAIT ET DÉCLENCHEMENT PAYDUNYA    */}
          {/* ======================================================== */}
          {step === 'checkout' && (
            <div className="space-y-4">
              {/* SÉLECTEUR DE FORFAIT : ENSEIGNANT (800) OU APPRENANT (500) */}
              <div>
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400 block mb-2">
                  Choisissez votre profil :
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {PLANS.map((plan) => {
                    const isSelected = selectedPlan === plan.type;
                    return (
                      <button
                        key={plan.type}
                        type="button"
                        onClick={() => setSelectedPlan(plan.type)}
                        className={`p-3.5 rounded-2xl border-2 text-left transition-all ${
                          isSelected
                            ? 'border-emerald-600 dark:border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 ring-2 ring-emerald-500/20'
                            : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[10px] uppercase font-black text-slate-500 dark:text-slate-400">
                            {plan.categoryLabel}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                              isSelected
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                            }`}
                          >
                            {formatFCFA(plan.amount)}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">
                          {plan.type === 'teacher_pass' ? 'Accès Enseignant' : 'Accès Apprenant'}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* DÉTAIL DU FORFAIT SÉLECTIONNÉ */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850/60 border border-slate-200 dark:border-slate-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                      {currentPlan.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {currentPlan.tagline}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 block">
                      {formatFCFA(currentPlan.amount)}
                    </span>
                    <span className="text-[10px] text-slate-400 block">Paiement unique</span>
                  </div>
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700/60 pt-3 space-y-1.5">
                  {currentPlan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-center space-x-2 text-xs text-slate-700 dark:text-slate-300">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* PRÉSENTATION DES MOYENS SUPPORTÉS PAR PAYDUNYA */}
              <div className="p-3.5 rounded-2xl bg-gradient-to-br from-slate-50 to-emerald-50/40 dark:from-slate-800/50 dark:to-emerald-950/20 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                  <Smartphone className="w-4 h-4 text-emerald-600" />
                  <span>Moyens de paiement disponibles sur PayDunya :</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300 border border-sky-300 dark:border-sky-800">
                    Wave Sénégal
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300 border border-orange-300 dark:border-orange-800">
                    Orange Money Sénégal
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800">
                    Free Money
                  </span>
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                    <CreditCard className="w-3 h-3 mr-1" /> Carte bancaire
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 italic">
                  Vous choisirez votre moyen de paiement directement sur la page sécurisée PayDunya.
                </p>
              </div>

              {/* BOUTON PRINCIPAL STRICTEMENT CONFORME AUX SPÉCIFICATIONS */}
              {/* « Payer 800 FCFA avec PayDunya » pour un enseignant */}
              {/* « Payer 500 FCFA avec PayDunya » pour un apprenant */}
              <button
                type="button"
                onClick={handleInitiatePayDunya}
                disabled={loading}
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm sm:text-base flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Préparation de la facture PayDunya...</span>
                  </>
                ) : (
                  <>
                    <span>
                      {selectedPlan === 'teacher_pass'
                        ? 'Payer 800 FCFA avec PayDunya'
                        : 'Payer 500 FCFA avec PayDunya'}
                    </span>
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </>
                )}
              </button>
            </div>
          )}

          {/* ======================================================== */}
          {/* ÉTAPE 2 : EN ATTENTE DE CONFIRMATION (REDIRECTION)     */}
          {/* ======================================================== */}
          {step === 'waiting' && activeTx && (
            <div className="space-y-4">
              {/* BADGE D'ÉTAT PENDING */}
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-center space-y-2">
                <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-200/80 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 text-xs font-black animate-pulse">
                  <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400"></span>
                  <span>Paiement en attente de confirmation</span>
                </div>
                <h4 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Facture PayDunya n° {activeTx.transactionRef}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Montant à régler : <span className="font-bold text-emerald-600">{formatFCFA(activeTx.amount)}</span>
                </p>
              </div>

              {/* LIEN VERS LA PAGE DE PAIEMENT PAYDUNYA UNIQUEMENT SI URL EXTERNE VALIDE */}
              {invoiceUrl && /^https?:\/\//i.test(invoiceUrl) ? (
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 space-y-3">
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Si la page PayDunya ne s’est pas ouverte automatiquement dans un nouvel onglet, cliquez sur le bouton ci-dessous :
                  </p>
                  <a
                    href={invoiceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow transition-all"
                  >
                    <span>Continuer vers la page de paiement PayDunya</span>
                    <ExternalLink className="w-4 h-4 ml-1" />
                  </a>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                      Moyen de règlement mobile :
                    </span>
                    <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                      Sénégal
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedOperator('wave')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedOperator === 'wave'
                          ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/60 ring-2 ring-sky-400 font-bold text-sky-800 dark:text-sky-200'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs'
                      }`}
                    >
                      <span className="text-xs block font-bold">Wave</span>
                      <span className="text-[9px] text-slate-500 block">Sénégal</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOperator('orange_money')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedOperator === 'orange_money'
                          ? 'border-orange-500 bg-orange-50 dark:bg-orange-950/60 ring-2 ring-orange-400 font-bold text-orange-800 dark:text-orange-200'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs'
                      }`}
                    >
                      <span className="text-xs block font-bold">Orange</span>
                      <span className="text-[9px] text-slate-500 block">Money</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOperator('free_money')}
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        selectedOperator === 'free_money'
                          ? 'border-purple-500 bg-purple-50 dark:bg-purple-950/60 ring-2 ring-purple-400 font-bold text-purple-800 dark:text-purple-200'
                          : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs'
                      }`}
                    >
                      <span className="text-xs block font-bold">Free</span>
                      <span className="text-[9px] text-slate-500 block">Money</span>
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      Numéro de téléphone mobile :
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        +221
                      </span>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="77 XXX XX XX"
                        className="w-full pl-14 pr-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* ÉTAPES D'INSTRUCTIONS */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-xs space-y-2 text-slate-600 dark:text-slate-300">
                <p className="font-bold text-slate-800 dark:text-white">Comment finaliser :</p>
                {invoiceUrl && /^https?:\/\//i.test(invoiceUrl) ? (
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <li>Sur la page officielle PayDunya ouverte dans l'autre onglet, choisissez Wave, Orange Money ou Carte.</li>
                    <li>Validez le débit sur votre téléphone portable.</li>
                    <li>Revenez ici et cliquez sur « Vérifier mon paiement » pour actualiser vos accès.</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <li>Vérifiez votre numéro de téléphone mobile ci-dessus.</li>
                    <li>Cliquez sur le bouton vert ci-dessous pour valider et débloquer immédiatement vos accès Leunkeulé.</li>
                  </ol>
                )}
              </div>

              {/* BOUTON DE VÉRIFICATION SERVEUR & VALIDATION */}
              <div className="space-y-2 pt-2">
                {(!invoiceUrl || !/^https?:\/\//i.test(invoiceUrl)) ? (
                  <button
                    type="button"
                    onClick={() => handleVerifyPayment(true)}
                    disabled={verifying}
                    className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-60 cursor-pointer"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Validation en cours...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Confirmer et Débloquer mon accès ({formatFCFA(activeTx.amount)})</span>
                      </>
                    )}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleVerifyPayment(false)}
                      disabled={verifying}
                      className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center space-x-2 shadow-lg shadow-emerald-600/30 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {verifying ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Vérification auprès de PayDunya...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-4 h-4" />
                          <span>Vérifier mon paiement maintenant</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleVerifyPayment(true)}
                      disabled={verifying}
                      className="w-full py-2 px-3 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 rounded-xl transition-colors"
                    >
                      ⚡ Simuler la validation immédiate (Mode Test Bac à sable)
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setStep('checkout')}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                >
                  Changer de forfait ou recommencer
                </button>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* ÉTAPE 3 : RÉSULTAT DU PAIEMENT APRÈS VÉRIFICATION       */}
          {/* ======================================================== */}
          {step === 'result' && (
            <div className="space-y-4 text-center py-2">
              {verificationStatus === 'completed' ? (
                /* SUCCÈS COMPLETED */
                <div className="space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 mx-auto flex items-center justify-center ring-8 ring-emerald-50 dark:ring-emerald-950/30">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h4 className="text-lg font-black text-slate-900 dark:text-white">
                    Paiement validé avec succès ! 🎉
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto">
                    Votre accès {selectedPlan === 'teacher_pass' ? 'Enseignant (800 FCFA)' : 'Apprenant (500 FCFA)'} est désormais débloqué. Toutes vos fonctionnalités sont prêtes.
                  </p>
                  {activeTx?.transactionRef && (
                    <p className="text-[11px] font-mono text-slate-400">
                      Réf PayDunya : {activeTx.transactionRef}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full mt-4 py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-lg transition-all"
                  >
                    Accéder à mon espace débloqué
                  </button>
                </div>
              ) : verificationStatus === 'cancelled' ? (
                /* ANNULÉ CANCELLED */
                <div className="space-y-3">
                  <div className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 mx-auto flex items-center justify-center">
                    <X className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    Paiement annulé sur PayDunya
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    La transaction a été annulée. Aucune somme n’a été débitée. Vous pouvez recommencer à tout moment.
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full mt-3 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs"
                  >
                    Réessayer avec PayDunya
                  </button>
                </div>
              ) : (
                /* ÉCHEC / EXPIRÉ FAILED OR EXPIRED */
                <div className="space-y-3">
                  <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 mx-auto flex items-center justify-center">
                    <AlertCircle className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900 dark:text-white">
                    {verificationStatus === 'expired' ? 'Facture PayDunya expirée' : 'Paiement non confirmé'}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                    {statusMessage || 'Le paiement n’a pas pu être validé. Veuillez relancer une tentative.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="w-full mt-3 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
                  >
                    Relancer une nouvelle facture
                  </button>
                </div>
              )}
            </div>
          )}

          {/* INFORMATIONS TECHNIQUES SERVEUR & SÉCURITÉ */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex items-center justify-between text-[10px] text-slate-400">
            <span className="flex items-center space-x-1">
              <ShieldCheck className="w-3 h-3 text-emerald-600" />
              <span>Chiffrement SHA-512 & Webhook IPN</span>
            </span>
            <span>
              Mode : <strong className="text-slate-600 dark:text-slate-300 uppercase">{paydunyaMeta.mode}</strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
