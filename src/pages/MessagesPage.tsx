import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Send,
  User,
  Check,
  CheckCheck,
  Search,
  ArrowLeft,
  BookOpen,
  GraduationCap,
  Trash2,
  Phone,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { Conversation, Message, User as UserType } from '../types/index.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { formatTimeAgo } from '../utils/formatters.ts';

interface MessagesPageProps {
  onNavigate: (page: string, params?: any) => void;
  initialRecipientId?: string;
  initialOfferId?: string;
  initialRequestId?: string;
}

export const MessagesPage: React.FC<MessagesPageProps> = ({
  onNavigate,
  initialRecipientId,
  initialOfferId,
  initialRequestId,
}) => {
  const { user, refreshMe, openPaymentModal } = useAuth();
  const [conversations, setConversations] = useState<
    (Conversation & { otherUser?: UserType; unreadCount: number })[]
  >([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeOtherUser, setActiveOtherUser] = useState<UserType | null>(null);
  const [activeConvDetails, setActiveConvDetails] = useState<Conversation | null>(null);

  const [messageText, setMessageText] = useState('');
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversations
  useEffect(() => {
    async function initConversations() {
      if (!user) return;
      setLoadingConvs(true);
      try {
        const convList = await api.getConversations();
        setConversations(convList);

        // If routed with a specific recipient (e.g. from offer or request "Contacter" button)
        if (initialRecipientId) {
          const existing = convList.find(
            (c) =>
              (c.participant1Id === initialRecipientId && c.participant2Id === user.id) ||
              (c.participant2Id === initialRecipientId && c.participant1Id === user.id)
          );

          if (existing) {
            setActiveConversationId(existing.id);
          } else {
            // Create conversation
            try {
              const created = await api.startConversation({
                recipientId: initialRecipientId,
                offerId: initialOfferId,
                requestId: initialRequestId,
                initialMessage: 'Bonjour, je vous contacte concernant votre annonce sur Leunkeulé.',
              });
              const refreshed = await api.getConversations();
              setConversations(refreshed);
              setActiveConversationId(created.conversation.id);
            } catch (convErr: any) {
              if (convErr.message?.includes('Accès payant requis') || convErr.message?.includes('403')) {
                openPaymentModal(
                  user?.isTeacher ? 'teacher_pass' : 'learner_pass',
                  'Pour envoyer un premier message et contacter cet utilisateur'
                );
              } else {
                console.error(convErr);
              }
            }
          }
        } else if (convList.length > 0 && !activeConversationId) {
          // Select first conversation by default on desktop
          setActiveConversationId(convList[0].id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingConvs(false);
      }
    }

    initConversations();
  }, [user, initialRecipientId, initialOfferId, initialRequestId]);

  // Load messages whenever activeConversationId changes
  useEffect(() => {
    async function loadMessages() {
      if (!activeConversationId) return;
      setLoadingMessages(true);
      try {
        const data = await api.getMessages(activeConversationId);
        setMessages(data.messages);
        setActiveOtherUser(data.otherUser || null);
        setActiveConvDetails(data.conversation);
        refreshMe();
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingMessages(false);
      }
    }

    loadMessages();
  }, [activeConversationId, refreshMe]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversationId || !messageText.trim() || sending) return;

    const textToSend = messageText.trim();
    setMessageText('');
    setSending(true);

    try {
      const newMsg = await api.sendMessage(activeConversationId, textToSend);
      setMessages((prev) => [...prev, newMsg]);

      // Update conversation last message in sidebar
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversationId
            ? { ...c, lastMessageText: textToSend, lastMessageAt: new Date().toISOString() }
            : c
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const handleDeleteConversation = async (convId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette conversation ? Cette action est irréversible.')) return;
    try {
      await api.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversationId === convId) {
        setActiveConversationId(null);
        setMessages([]);
        setActiveOtherUser(null);
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Connectez-vous pour accéder à vos messages</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          La messagerie interne permet d’échanger directement avec vos professeurs et élèves.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden h-[75vh] flex flex-col md:flex-row">
        {/* LEFT COLUMN: CONVERSATIONS LIST */}
        <div
          className={`w-full md:w-80 lg:w-96 border-r border-slate-200 dark:border-slate-800 flex flex-col ${
            activeConversationId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {/* Header */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              Messagerie
            </h2>
            <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
              {conversations.length} conversation{conversations.length > 1 ? 's' : ''}
            </span>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-800/60">
            {loadingConvs ? (
              <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500">Chargement...</div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
                <p>Aucune conversation pour le moment.</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">
                  Consultez les offres ou demandes sur la marketplace et cliquez sur "Contacter" pour démarrer un échange.
                </p>
              </div>
            ) : (
              conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConversationId(conv.id)}
                    className={`p-4 flex items-start gap-3 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/40 border-l-4 border-emerald-600'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <img
                        src={
                          conv.otherUser?.avatar ||
                          `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
                            conv.otherUser?.firstName || 'U'
                          )}`
                        }
                        alt=""
                        className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                      />
                      {conv.unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-600 text-white text-[9px] font-black rounded-full flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="font-extrabold text-xs text-slate-900 dark:text-white truncate">
                          {conv.otherUser?.firstName} {conv.otherUser?.lastName}
                        </h4>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                          {formatTimeAgo(conv.lastMessageAt)}
                        </span>
                      </div>

                      {/* Attached offer/request label */}
                      {(conv.offerTitle || conv.requestTitle) && (
                        <span className="inline-block text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-1.5 py-0.5 rounded font-semibold truncate max-w-full my-0.5">
                          {conv.offerTitle || conv.requestTitle}
                        </span>
                      )}

                      <p
                        className={`text-xs truncate ${
                          conv.unreadCount > 0 ? 'font-bold text-slate-900 dark:text-white' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {conv.lastMessageText || 'Nouvelle conversation'}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: ACTIVE CHAT VIEW */}
        <div
          className={`flex-1 flex flex-col bg-slate-50/40 dark:bg-slate-950/40 ${
            !activeConversationId ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activeConversationId && activeOtherUser ? (
            <>
              {/* CHAT HEADER */}
              <div className="p-4 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveConversationId(null)}
                    className="md:hidden p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg"
                  >
                    <ArrowLeft className="w-5 h-5" />
                  </button>

                  <img
                    src={activeOtherUser.avatar}
                    alt=""
                    className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                  />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900 dark:text-white leading-tight">
                      {activeOtherUser.firstName} {activeOtherUser.lastName}
                    </h3>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <span>📍 {activeOtherUser.city}</span>
                      {activeOtherUser.isTeacher && (
                        <span className="px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold rounded">
                          Enseignant
                        </span>
                      )}
                      {activeOtherUser.phone && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-md border border-emerald-200/50 dark:border-emerald-800/40">
                          <Phone className="w-3 h-3" />
                          {activeOtherUser.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeOtherUser.phone && (
                    <a
                      href={`tel:${activeOtherUser.phone}`}
                      className="px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold flex items-center gap-1 hover:bg-emerald-100 transition-colors"
                      title={`Appeler ${activeOtherUser.firstName}`}
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Appeler</span>
                    </a>
                  )}
                  {activeOtherUser.isTeacher && (
                    <button
                      onClick={() => onNavigate('teacher-profile', { id: activeOtherUser.id })}
                      className="hidden sm:inline-block px-3 py-1.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Voir profil
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteConversation(activeConversationId)}
                    title="Supprimer cette conversation"
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-xl transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* MESSAGES THREAD */}
              <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-3">
                {/* Linked context banner */}
                {(activeConvDetails?.offerTitle || activeConvDetails?.requestTitle) && (
                  <div className="p-3 bg-white dark:bg-slate-900 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl text-xs text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 shadow-xs mb-4">
                    <span className="flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-400">
                      <BookOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Échange concernant : <strong className="font-bold">{activeConvDetails?.offerTitle || activeConvDetails?.requestTitle}</strong>
                    </span>
                  </div>
                )}

                {loadingMessages ? (
                  <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    Chargement des messages...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500">
                    Envoyez le premier message pour lancer la discussion !
                  </div>
                ) : (
                  messages.map((m) => {
                    const isMe = m.senderId === user.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] sm:max-w-md px-4 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed shadow-xs ${
                            isMe
                              ? 'bg-emerald-600 text-white rounded-br-xs'
                              : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700 rounded-bl-xs'
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{m.content}</p>
                        </div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                          {formatTimeAgo(m.createdAt)}
                        </span>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* MESSAGE INPUT */}
              <div className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
                <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                  <input
                    type="text"
                    required
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Écrivez votre message..."
                    className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                  <button
                    type="submit"
                    disabled={sending || !messageText.trim()}
                    className="p-2.5 sm:px-4 sm:py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50 flex items-center gap-1.5 text-xs sm:text-sm cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Envoyer</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-3">
              <MessageSquare className="w-12 h-12 text-slate-200 dark:text-slate-700" />
              <h3 className="text-base font-bold text-slate-700 dark:text-slate-300">Sélectionnez une conversation</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 max-w-sm">
                Choisissez un fil de discussion à gauche pour afficher l’historique des messages et répondre.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
