import { PaymentTransaction } from '../types/index.ts';

export function renderPayDunyaCheckoutHtml(
  tx: PaymentTransaction,
  returnUrl: string,
  cancelUrl: string,
  isTestMode: boolean
): string {
  const formattedAmount = new Intl.NumberFormat('fr-FR').format(tx.amount);
  const planLabel = tx.planType === 'teacher_pass' ? 'Accès Enseignant' : 'Accès Apprenant';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Paiement sécurisé PayDunya — Facture ${tx.transactionRef}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @keyframes pulse-ring {
      0% { transform: scale(0.95); opacity: 0.8; }
      50% { transform: scale(1.05); opacity: 0.4; }
      100% { transform: scale(0.95); opacity: 0.8; }
    }
    .pulse-animation {
      animation: pulse-ring 2s infinite ease-in-out;
    }
  </style>
</head>
<body class="bg-slate-100 text-slate-850 min-h-screen flex flex-col font-sans antialiased selection:bg-emerald-500 selection:text-white">

  <!-- BARRE SUPÉRIEURE PAYDUNYA -->
  <header class="bg-[#00a651] text-white shadow-md">
    <div class="max-w-4xl mx-auto px-4 py-3.5 flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-xs">
          <span class="text-[#00a651] font-black text-lg tracking-tighter">PD</span>
        </div>
        <div>
          <span class="font-extrabold text-lg tracking-tight block leading-none">PAYDUNYA</span>
          <span class="text-[10px] text-emerald-100 uppercase tracking-widest font-semibold">Passerelle de paiement officielle</span>
        </div>
      </div>
      <div class="flex items-center space-x-1.5 bg-emerald-800/60 px-3 py-1.5 rounded-full text-xs font-medium">
        <svg class="w-3.5 h-3.5 text-emerald-200" fill="currentColor" viewBox="0 0 20 20">
          <path fill-rule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z" clip-rule="evenodd" />
        </svg>
        <span class="text-[11px] text-emerald-100">Connexion sécurisée SSL 256 bits</span>
      </div>
    </div>
  </header>

  <!-- BANDEAU MODE TEST / SANDBOX -->
  ${isTestMode ? `
  <div class="bg-amber-500 text-white text-xs font-bold py-1.5 px-4 text-center">
    <span>⚠️ Environnement Test & Bac à sable PayDunya — Aucune somme réelle ne sera débitée</span>
  </div>
  ` : ''}

  <!-- CONTENU PRINCIPAL -->
  <main class="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
    <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">

      <!-- RÉCAPITULATIF DE LA COMMANDE (GAUCHE) -->
      <div class="md:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
        <div class="border-b border-slate-100 pb-4">
          <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Marchand</span>
          <h2 class="text-lg font-black text-slate-900 mt-0.5">Leunkeulé Sénégal</h2>
          <p class="text-xs text-slate-500">Plateforme éducative d'apprentissage</p>
        </div>

        <div class="space-y-3">
          <div>
            <span class="text-xs text-slate-400 block">Facture N°</span>
            <span class="font-mono text-xs font-bold text-slate-700">${tx.transactionRef}</span>
          </div>

          <div>
            <span class="text-xs text-slate-400 block">Article / Forfait</span>
            <span class="text-sm font-extrabold text-slate-800">${tx.planTitle}</span>
            <span class="inline-block px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-md mt-1">
              ${planLabel}
            </span>
          </div>

          <div>
            <span class="text-xs text-slate-400 block">Client</span>
            <span class="text-xs font-semibold text-slate-700">${tx.userName || 'Utilisateur Leunkeulé'}</span>
            <span class="text-[11px] text-slate-400 block">${tx.userEmail || ''}</span>
          </div>
        </div>

        <div class="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex items-center justify-between">
          <div>
            <span class="text-xs font-bold text-slate-500 block">Total à payer</span>
            <span class="text-[10px] text-slate-400">Toutes taxes comprises</span>
          </div>
          <div class="text-right">
            <span class="text-2xl font-black text-[#00a651]">${formattedAmount} FCFA</span>
          </div>
        </div>

        <div class="pt-2">
          <button id="btn-cancel" class="w-full text-center text-xs font-semibold text-slate-400 hover:text-red-500 transition-colors py-2">
            ← Annuler et retourner au marchand
          </button>
        </div>
      </div>

      <!-- SÉLECTION DU MOYEN DE PAIEMENT (DROITE) -->
      <div class="md:col-span-7 bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200 space-y-6">
        <div>
          <h3 class="text-base font-black text-slate-900">Choisissez votre moyen de paiement</h3>
          <p class="text-xs text-slate-500 mt-0.5">PayDunya centralise et sécurise les transactions au Sénégal</p>
        </div>

        <!-- ONGLETS DE SÉLECTION DU MOYEN -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button type="button" data-method="wave" class="method-tab p-3 rounded-2xl border-2 border-[#1dc4ff] bg-sky-50 text-center transition-all flex flex-col items-center justify-center gap-1.5 ring-2 ring-sky-300">
            <div class="w-8 h-8 rounded-full bg-[#1dc4ff] text-white flex items-center justify-center font-black text-xs shadow-xs">
              🌊
            </div>
            <span class="text-xs font-extrabold text-slate-800">Wave</span>
            <span class="text-[9px] text-sky-700 font-bold uppercase">Sénégal</span>
          </button>

          <button type="button" data-method="orange_money" class="method-tab p-3 rounded-2xl border-2 border-slate-200 bg-white hover:border-slate-300 text-center transition-all flex flex-col items-center justify-center gap-1.5">
            <div class="w-8 h-8 rounded-full bg-[#ff7900] text-white flex items-center justify-center font-black text-xs shadow-xs">
              🍊
            </div>
            <span class="text-xs font-extrabold text-slate-800">Orange</span>
            <span class="text-[9px] text-orange-600 font-bold uppercase">Money</span>
          </button>

          <button type="button" data-method="free_money" class="method-tab p-3 rounded-2xl border-2 border-slate-200 bg-white hover:border-slate-300 text-center transition-all flex flex-col items-center justify-center gap-1.5">
            <div class="w-8 h-8 rounded-full bg-purple-700 text-white flex items-center justify-center font-black text-xs shadow-xs">
              🆓
            </div>
            <span class="text-xs font-extrabold text-slate-800">Free</span>
            <span class="text-[9px] text-purple-700 font-bold uppercase">Money</span>
          </button>

          <button type="button" data-method="card" class="method-tab p-3 rounded-2xl border-2 border-slate-200 bg-white hover:border-slate-300 text-center transition-all flex flex-col items-center justify-center gap-1.5">
            <div class="w-8 h-8 rounded-full bg-slate-800 text-white flex items-center justify-center font-black text-xs shadow-xs">
              💳
            </div>
            <span class="text-xs font-extrabold text-slate-800">Carte</span>
            <span class="text-[9px] text-slate-500 font-bold uppercase">Visa/MC</span>
          </button>
        </div>

        <!-- FORMULAIRE DYNAMIQUE SELON LE MOYEN -->
        <div id="method-panel" class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
          <div id="panel-wave" class="method-content space-y-3">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-sky-900">Paiement avec Wave Sénégal</span>
              <span class="text-[10px] bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-bold">Sans frais</span>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Numéro de téléphone Wave Sénégal :</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+221</span>
                <input id="input-phone-wave" type="tel" value="77 842 12 34" placeholder="77 123 45 67" class="w-full pl-14 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
              </div>
            </div>
            <p class="text-[11px] text-slate-500">
              Un débit de <strong>${formattedAmount} FCFA</strong> sera approuvé pour votre compte Leunkeulé.
            </p>
          </div>

          <div id="panel-orange_money" class="method-content space-y-3 hidden">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-orange-900">Paiement avec Orange Money Sénégal</span>
              <span class="text-[10px] bg-orange-100 text-orange-800 px-2 py-0.5 rounded-full font-bold">Code secret #144#</span>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Numéro de téléphone Orange Money :</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+221</span>
                <input id="input-phone-om" type="tel" value="77 345 67 89" placeholder="77 / 78 XXX XX XX" class="w-full pl-14 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
              </div>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Code secret ou code temporaire #144# :</label>
              <input id="input-otp-om" type="password" value="••••" placeholder="Code secret" class="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
            </div>
          </div>

          <div id="panel-free_money" class="method-content space-y-3 hidden">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-purple-900">Paiement avec Free Money</span>
              <span class="text-[10px] bg-purple-100 text-purple-800 px-2 py-0.5 rounded-full font-bold">Free Sénégal</span>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Numéro de téléphone Free Money :</label>
              <div class="relative">
                <span class="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">+221</span>
                <input id="input-phone-free" type="tel" value="76 123 45 67" placeholder="76 XXX XX XX" class="w-full pl-14 pr-3 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
              </div>
            </div>
          </div>

          <div id="panel-card" class="method-content space-y-3 hidden">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-slate-900">Carte Bancaire Visa / Mastercard</span>
              <span class="text-[10px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-bold">Sécurisé 3D-Secure</span>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-600 mb-1">Numéro de carte bancaire :</label>
              <input type="text" value="4532 •••• •••• 8912" class="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-mono font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">Date d'expiration :</label>
                <input type="text" value="08/28" class="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-600 mb-1">CVV :</label>
                <input type="password" value="•••" class="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-none focus:border-[#00a651]">
              </div>
            </div>
          </div>
        </div>

        <!-- BOUTON PRINCIPAL DE PAIEMENT PAYDUNYA -->
        <div>
          <button id="btn-pay" class="w-full py-4 px-6 rounded-2xl bg-[#00a651] hover:bg-[#009247] text-white font-black text-base shadow-lg shadow-emerald-600/25 flex items-center justify-center space-x-2 transition-all transform hover:scale-[1.01] active:scale-[0.99] cursor-pointer">
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span id="btn-pay-text">Confirmer et Payer ${formattedAmount} FCFA</span>
          </button>
        </div>

        <!-- FOOTER SÉCURITÉ PAYDUNYA -->
        <div class="flex items-center justify-center space-x-4 text-[11px] text-slate-400 pt-2 border-t border-slate-100">
          <span>🔒 Chiffrement PayDunya</span>
          <span>•</span>
          <span>Garantie de non-double débit</span>
          <span>•</span>
          <span>IPN instantané</span>
        </div>
      </div>
    </div>
  </main>

  <!-- MODAL / OVERLAY DE CHARGEMENT DE PAIEMENT -->
  <div id="loading-overlay" class="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 hidden">
    <div class="bg-white rounded-3xl p-6 sm:p-8 max-w-sm w-full text-center space-y-4 shadow-2xl">
      <div id="loader-spinner" class="w-16 h-16 rounded-full border-4 border-emerald-200 border-t-[#00a651] animate-spin mx-auto"></div>
      <div id="loader-success" class="w-16 h-16 rounded-full bg-emerald-100 text-[#00a651] flex items-center justify-center mx-auto hidden">
        <svg class="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <div>
        <h4 id="loader-title" class="text-base font-extrabold text-slate-900">Traitement sécurisé PayDunya...</h4>
        <p id="loader-desc" class="text-xs text-slate-500 mt-1">Validation de votre transaction en cours avec l'opérateur.</p>
      </div>
    </div>
  </div>

  <script>
    const token = ${JSON.stringify(tx.paydunyaToken || tx.id)};
    const returnUrl = ${JSON.stringify(returnUrl)};
    const cancelUrl = ${JSON.stringify(cancelUrl)};
    let selectedMethod = 'wave';

    // Switch methods
    const tabs = document.querySelectorAll('.method-tab');
    const panels = {
      wave: document.getElementById('panel-wave'),
      orange_money: document.getElementById('panel-orange_money'),
      free_money: document.getElementById('panel-free_money'),
      card: document.getElementById('panel-card')
    };

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        selectedMethod = tab.getAttribute('data-method');
        tabs.forEach(t => {
          t.className = 'method-tab p-3 rounded-2xl border-2 border-slate-200 bg-white hover:border-slate-300 text-center transition-all flex flex-col items-center justify-center gap-1.5';
        });
        tab.className = 'method-tab p-3 rounded-2xl border-2 border-[#00a651] bg-emerald-50 text-center transition-all flex flex-col items-center justify-center gap-1.5 ring-2 ring-emerald-300';

        Object.keys(panels).forEach(k => {
          if (k === selectedMethod) {
            panels[k].classList.remove('hidden');
          } else {
            panels[k].classList.add('hidden');
          }
        });
      });
    });

    // Handle Cancel
    document.getElementById('btn-cancel').addEventListener('click', async () => {
      try {
        await fetch('/paydunya/checkout/' + encodeURIComponent(token) + '/cancel', { method: 'POST' });
      } catch (e) {}
      window.location.href = cancelUrl;
    });

    // Handle Pay
    const btnPay = document.getElementById('btn-pay');
    const overlay = document.getElementById('loading-overlay');
    const loaderTitle = document.getElementById('loader-title');
    const loaderDesc = document.getElementById('loader-desc');
    const loaderSpinner = document.getElementById('loader-spinner');
    const loaderSuccess = document.getElementById('loader-success');

    btnPay.addEventListener('click', async () => {
      btnPay.disabled = true;
      overlay.classList.remove('hidden');

      loaderTitle.textContent = 'Connexion à ' + (selectedMethod === 'wave' ? 'Wave Sénégal' : selectedMethod === 'orange_money' ? 'Orange Money' : 'PayDunya') + '...';
      loaderDesc.textContent = 'Autorisation du paiement en cours sur votre ligne.';

      try {
        const response = await fetch('/paydunya/checkout/' + encodeURIComponent(token) + '/process', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            method: selectedMethod,
            phoneNumber: '+221778421234'
          })
        });

        const data = await response.json();

        if (data.success) {
          loaderSpinner.classList.add('hidden');
          loaderSuccess.classList.remove('hidden');
          loaderTitle.textContent = 'Paiement validé avec succès ! 🎉';
          loaderDesc.textContent = 'Redirection vers Leunkeulé dans un instant...';

          setTimeout(() => {
            window.location.href = data.redirectUrl || returnUrl;
          }, 1200);
        } else {
          alert(data.error || 'Erreur lors du traitement du paiement PayDunya');
          overlay.classList.add('hidden');
          btnPay.disabled = false;
        }
      } catch (err) {
        alert('Erreur réseau lors de la communication avec PayDunya.');
        overlay.classList.add('hidden');
        btnPay.disabled = false;
      }
    });
  </script>
</body>
</html>`;
}
