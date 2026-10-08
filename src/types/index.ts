export type UserRole = 'teacher' | 'learner' | 'both' | 'admin';

export type TeachingMode = 'in_person' | 'online' | 'both';

export interface User {
  id: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  phone?: string;
  city: string;
  district?: string;
  avatar: string;
  bio?: string;
  languages: string[];
  isTeacher: boolean;
  isLearner: boolean;
  status: 'active' | 'suspended';
  isPhoneProtected?: boolean; // True when phone is hidden because viewer hasn't paid
  isVerifiedTeacher?: boolean;
  isTeacherPaid?: boolean;
  teacherPaidAt?: string;
  isLearnerPaid?: boolean;
  learnerPaidAt?: string;
  lastLoginAt?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeacherProfile {
  id: string;
  userId: string;
  presentation: string;
  subjects: string[];
  levels: string[];
  experienceYears: number;
  diplomas: string;
  certifications?: string;
  languages: string[];
  city: string;
  inPerson: boolean;
  online: boolean;
  hourlyRate: number; // in FCFA
  availability: string;
  detailedDescription: string;
  ratingAverage: number;
  reviewsCount: number;
  isVerified?: boolean;
  verificationDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeachingOffer {
  id: string;
  userId: string;
  user?: Partial<User>;
  title: string;
  categoryId: string;
  categoryName?: string;
  subject: string;
  level: string;
  description: string;
  city: string;
  mode: TeachingMode;
  hourlyRate: number; // FCFA
  availability: string;
  languages: string[];
  experience: string;
  status: 'active' | 'inactive';
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface LearnerRequest {
  id: string;
  userId: string;
  user?: Partial<User>;
  title: string;
  categoryId?: string;
  categoryName?: string;
  subject: string;
  level: string;
  description: string;
  city: string;
  budget: number; // FCFA
  mode: TeachingMode;
  availability: string;
  languages: string[];
  status: 'active' | 'inactive' | 'fulfilled';
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  subjects: string[];
  offersCount?: number;
}

export interface City {
  id: string;
  name: string;
  region: string;
  isPopular: boolean;
}

export interface Conversation {
  id: string;
  participant1Id: string;
  participant2Id: string;
  participant1?: Partial<User>;
  participant2?: Partial<User>;
  offerId?: string;
  offerTitle?: string;
  requestId?: string;
  requestTitle?: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadCount?: number;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  receiverId: string;
  content: string;
  read: boolean;
  createdAt: string;
}

export interface Favorite {
  id: string;
  userId: string;
  itemType: 'offer' | 'request' | 'teacher';
  itemId: string;
  createdAt: string;
  itemDetails?: TeachingOffer | LearnerRequest | (TeacherProfile & { user: User });
}

export interface Review {
  id: string;
  teacherId: string;
  authorId: string;
  authorName?: string;
  authorAvatar?: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt: string;
}

export interface Report {
  id: string;
  reporterId: string;
  reporterName?: string;
  targetType: 'profile' | 'offer' | 'request' | 'message';
  targetId: string;
  targetTitle?: string;
  reason: 'inappropriate' | 'scam' | 'misinformation' | 'abusive' | 'other';
  description: string;
  status: 'pending' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'message' | 'review' | 'report' | 'system';
  title: string;
  message: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface FilterOptions {
  search?: string;
  category?: string;
  subject?: string;
  level?: string;
  city?: string;
  mode?: TeachingMode | 'all';
  maxPrice?: number;
  minRating?: number;
  language?: string;
  availability?: string;
  sort?: 'recent' | 'price_asc' | 'price_desc' | 'rating';
}

export type PaymentProvider = 'paydunya';

export type PaymentPlanType = 'teacher_pass' | 'learner_pass';

export type PaymentStatus = 'pending' | 'completed' | 'cancelled' | 'failed' | 'expired';

export interface PaymentTransaction {
  id: string;
  userId: string;
  userType: 'teacher' | 'learner';
  userEmail?: string;
  userName?: string;
  planType: PaymentPlanType;
  planTitle: string;
  amount: number; // 800 FCFA pour Enseignant, 500 FCFA pour Apprenant
  currency: string; // 'FCFA' / 'XOF'
  paymentProvider: PaymentProvider;
  transactionRef: string; // Référence interne unique Leunkeulé (ex: LK-800-xxxx)
  paydunyaToken?: string; // Token de la facture PayDunya
  paydunyaInvoiceUrl?: string; // Lien de redirection vers la page de paiement PayDunya
  paydunyaReceiptUrl?: string; // Reçu officiel PayDunya si disponible
  status: PaymentStatus;
  statusMessage?: string;
  paidAt?: string;
  verifiedAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}
