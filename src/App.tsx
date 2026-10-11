import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';
import { Header } from './components/layout/Header.tsx';
import { MobileNav } from './components/layout/MobileNav.tsx';
import { Footer } from './components/layout/Footer.tsx';
import { PWAInstallBanner } from './components/layout/PWAInstallBanner.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { MarketplacePage } from './pages/MarketplacePage.tsx';
import { TeacherProfilePage } from './pages/TeacherProfilePage.tsx';
import { OfferDetailPage } from './pages/OfferDetailPage.tsx';
import { RequestDetailPage } from './pages/RequestDetailPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { FavoritesPage } from './pages/FavoritesPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

import { AuthModal } from './components/modals/AuthModal.tsx';
import { PaymentModal } from './components/modals/PaymentModal.tsx';
import { PublishChoiceModal } from './components/modals/PublishChoiceModal.tsx';
import { CreateOfferModal } from './components/modals/CreateOfferModal.tsx';
import { CreateRequestModal } from './components/modals/CreateRequestModal.tsx';

import { api } from './services/api.ts';
import { Category, City, TeachingOffer, LearnerRequest } from './types/index.ts';

function MainLayout() {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    openAuthModal,
    paymentModalOpen,
    paymentModalPlan,
    paymentActionReason,
    openPaymentModal,
    closePaymentModal,
    user,
  } = useAuth();

  // Navigation State
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [pageParams, setPageParams] = useState<any>({});

  // Détection du retour de la passerelle PayDunya via query params ou chemin checkout
  useEffect(() => {
    try {
      const pathname = window.location.pathname;
      if (pathname.includes('/paydunya/checkout')) {
        window.history.replaceState({}, document.title, '/');
        openPaymentModal(user?.isTeacher ? 'teacher_pass' : 'learner_pass');
        return;
      }

      const search = window.location.search;
      if (search) {
        const params = new URLSearchParams(search);
        const payStatus = params.get('payment_status') || params.get('paydunya_status');
        const token = params.get('token') || params.get('paydunya_token');

        if (payStatus || token) {
          // Nettoyer l'URL
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);

          // Ouvrir la modale pour afficher le statut et vérifier auprès de PayDunya
          openPaymentModal(user?.isTeacher ? 'teacher_pass' : 'learner_pass');
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, [user]);

  // Modals
  const [publishChoiceOpen, setPublishChoiceOpen] = useState(false);
  const [createOfferOpen, setCreateOfferOpen] = useState(false);
  const [createRequestOpen, setCreateRequestOpen] = useState(false);

  // Edit states
  const [offerToEdit, setOfferToEdit] = useState<TeachingOffer | null>(null);
  const [requestToEdit, setRequestToEdit] = useState<LearnerRequest | null>(null);

  // Categories & Cities cache for modals
  const [categories, setCategories] = useState<Category[]>([]);
  const [cities, setCities] = useState<City[]>([]);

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

  const navigateTo = (page: string, params: any = {}) => {
    setCurrentPage(page);
    setPageParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Handle smooth scrolling on Home
    if (page === 'home' && params.scrollTo) {
      setTimeout(() => {
        const el = document.getElementById(params.scrollTo);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  };

  // SEO Dynamic document title
  useEffect(() => {
    let title = 'Leunkeulé — Trouvez la bonne personne pour apprendre ou enseigner au Sénégal';
    if (currentPage === 'marketplace') {
      title = 'Explorer les cours et enseignants au Sénégal — Leunkeulé';
    } else if (currentPage === 'messages') {
      title = 'Messagerie interne — Leunkeulé';
    } else if (currentPage === 'favorites') {
      title = 'Mes favoris — Leunkeulé';
    } else if (currentPage === 'dashboard') {
      title = 'Mon Espace & Tableau de bord — Leunkeulé';
    } else if (currentPage === 'admin') {
      title = 'Administration — Leunkeulé';
    } else if (currentPage === 'teacher-profile') {
      title = 'Profil Enseignant — Leunkeulé';
    } else if (currentPage === 'offer-detail') {
      title = 'Offre de cours — Leunkeulé';
    } else if (currentPage === 'request-detail') {
      title = 'Demande d’apprentissage — Leunkeulé';
    }
    document.title = title;
  }, [currentPage]);

  // Open Publish Choice
  const handleOpenPublish = () => {
    setPublishChoiceOpen(true);
  };

  const handleChooseOffer = () => {
    setOfferToEdit(null);
    setCreateOfferOpen(true);
  };

  const handleChooseRequest = () => {
    setRequestToEdit(null);
    setCreateRequestOpen(true);
  };

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 selection:bg-emerald-500 selection:text-white transition-colors duration-200">
      {/* HEADER */}
      <Header
        currentPage={currentPage}
        onNavigate={navigateTo}
        onOpenPublish={handleOpenPublish}
      />

      {/* MAIN CONTENT AREA */}
      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage onNavigate={navigateTo} onOpenPublish={handleOpenPublish} />
        )}

        {currentPage === 'marketplace' && (
          <MarketplacePage
            onNavigate={navigateTo}
            initialTab={pageParams.tab || 'teachers'}
            initialSearch={pageParams.search || ''}
            initialCategory={pageParams.category || ''}
            initialSubject={pageParams.subject || ''}
            initialCity={pageParams.city || ''}
          />
        )}

        {currentPage === 'teacher-profile' && (
          <TeacherProfilePage
            teacherId={pageParams.id}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'offer-detail' && (
          <OfferDetailPage
            offerId={pageParams.id}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'request-detail' && (
          <RequestDetailPage
            requestId={pageParams.id}
            onNavigate={navigateTo}
          />
        )}

        {currentPage === 'messages' && (
          <MessagesPage
            onNavigate={navigateTo}
            initialRecipientId={pageParams.recipientId}
            initialOfferId={pageParams.offerId}
            initialRequestId={pageParams.requestId}
          />
        )}

        {currentPage === 'favorites' && (
          <FavoritesPage onNavigate={navigateTo} />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            onNavigate={navigateTo}
            initialTab={pageParams.tab || 'overview'}
            onOpenPublishOffer={handleChooseOffer}
            onOpenPublishRequest={handleChooseRequest}
            onEditOffer={(off) => {
              setOfferToEdit(off);
              setCreateOfferOpen(true);
            }}
            onEditRequest={(req) => {
              setRequestToEdit(req);
              setCreateRequestOpen(true);
            }}
          />
        )}

        {currentPage === 'admin' && (
          <AdminPage onNavigate={navigateTo} />
        )}
      </main>

      {/* FOOTER */}
      <Footer onNavigate={navigateTo} />

      {/* MOBILE BOTTOM NAVIGATION */}
      <MobileNav
        currentPage={currentPage}
        onNavigate={navigateTo}
        onOpenPublish={handleOpenPublish}
      />

      {/* PWA INSTALL PROMPT BANNER */}
      <PWAInstallBanner />

      {/* GLOBAL MODALS */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={closeAuthModal}
        initialTab={authModalTab}
      />

      <PaymentModal
        isOpen={paymentModalOpen}
        onClose={closePaymentModal}
        initialPlan={paymentModalPlan}
        actionReason={paymentActionReason}
      />

      <PublishChoiceModal
        isOpen={publishChoiceOpen}
        onClose={() => setPublishChoiceOpen(false)}
        onChooseOffer={handleChooseOffer}
        onChooseRequest={handleChooseRequest}
      />

      <CreateOfferModal
        isOpen={createOfferOpen}
        onClose={() => {
          setCreateOfferOpen(false);
          setOfferToEdit(null);
        }}
        categories={categories}
        cities={cities}
        offerToEdit={offerToEdit}
        onSuccess={(savedOffer) => {
          navigateTo('offer-detail', { id: savedOffer.id });
        }}
      />

      <CreateRequestModal
        isOpen={createRequestOpen}
        onClose={() => {
          setCreateRequestOpen(false);
          setRequestToEdit(null);
        }}
        categories={categories}
        cities={cities}
        requestToEdit={requestToEdit}
        onSuccess={(savedReq) => {
          navigateTo('request-detail', { id: savedReq.id });
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    </ThemeProvider>
  );
}
