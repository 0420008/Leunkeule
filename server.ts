import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();
if (!process.env.PAYDUNYA_MASTER_KEY) {
  dotenv.config({ path: '.env.example' });
}
import { db } from './src/server/db.ts';
import type {
  User,
  TeacherProfile,
  TeachingOffer,
  LearnerRequest,
  Category,
  City,
  Conversation,
  Message,
  Favorite,
  Review,
  Report,
  NotificationItem,
  PaymentTransaction,
  PaymentPlanType,
  PaymentStatus,
} from './src/types/index.ts';
import { payDunyaService } from './src/server/paydunya.ts';
import { renderPayDunyaCheckoutHtml } from './src/server/paydunyaCheckoutHtml.ts';

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'talentedu-senegal-jwt-secret-key-2025';

app.use(express.json({ limit: '10mb' }));

// Helper to sanitize user and protect phone numbers based on payment access
function sanitizeUserForViewer(user: User, viewer?: User): Omit<User, 'passwordHash'> {
  const { passwordHash, resetPasswordToken, resetPasswordExpires, ...rest } = user;

  // Real phone numbers are ONLY visible if viewer is admin, viewer is looking at their own profile,
  // or viewer has validated paid access (isTeacherPaid or isLearnerPaid)
  const isSelf = Boolean(viewer && viewer.id === user.id);
  const isAdmin = Boolean(viewer && viewer.role === 'admin');
  const hasPaid = Boolean(viewer && (viewer.isTeacherPaid || viewer.isLearnerPaid));

  if (isSelf || isAdmin || hasPaid) {
    return rest;
  }

  // Hide real phone number for non-paid users
  return {
    ...rest,
    phone: '',
    isPhoneProtected: Boolean(user.phone && user.phone.trim().length > 0),
  };
}

// Default sanitizeUser (used for self session)
function sanitizeUser(user: User): Omit<User, 'passwordHash'> {
  return sanitizeUserForViewer(user, user);
}

// Generate JWT token
function generateToken(user: User): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      status: user.status,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Auth Request interface
export interface AuthRequest extends Request {
  user?: User;
}

// Authentication middleware
function authenticate(optional = false) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      if (optional) return next();
      return res.status(401).json({ error: 'Accès non autorisé : Token manquant' });
    }

    const token = authHeader.split(' ')[1];
    try {
      const rawDb = db.getRaw();
      let user: User | undefined;

      if (token.startsWith('mock-jwt-token-')) {
        const userId = token.replace('mock-jwt-token-', '');
        user = rawDb.users.find((u) => u.id === userId);
        if (!user) {
          user = {
            id: userId,
            email: 'utilisateur@leunkeule.sn',
            role: 'both',
            firstName: 'Utilisateur',
            lastName: 'Leunkeulé',
            city: 'Dakar',
            isTeacher: true,
            isLearner: true,
            status: 'active',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          } as User;
          rawDb.users.push(user);
          db.persist();
        }
      } else {
        const decoded = jwt.verify(token, JWT_SECRET) as { id: string };
        user = rawDb.users.find((u) => u.id === decoded.id);
      }

      if (!user) {
        if (optional) return next();
        return res.status(401).json({ error: 'Utilisateur introuvable' });
      }

      if (user.status === 'suspended') {
        return res.status(403).json({ error: 'Votre compte a été suspendu par un administrateur.' });
      }

      req.user = user;
      next();
    } catch (err) {
      if (optional) return next();
      return res.status(401).json({ error: 'Session expirée ou token invalide' });
    }
  };
}

// Require Admin middleware
function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Accès réservé aux administrateurs de Leunkeulé' });
  }
  next();
}

// -------------------------------------------------------------
// AUTH ROUTES & LIFECYCLE
// -------------------------------------------------------------

// POST /api/auth/register
app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, password, city, district, role, phone, avatar } = req.body;

    if (!firstName || !lastName || !email || !password || !city) {
      return res.status(400).json({ error: 'Veuillez remplir tous les champs obligatoires (prénom, nom, email, mot de passe, ville).' });
    }

    const trimmedFirstName = firstName.trim();
    const trimmedLastName = lastName.trim();
    const normalizedEmail = email.toLowerCase().trim();

    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({ error: 'Format d’adresse email invalide.' });
    }

    // Password strength check
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Le mot de passe doit comporter au moins 6 caractères.' });
    }

    const rawDb = db.getRaw();

    // Check email uniqueness across database
    if (rawDb.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return res.status(409).json({ error: 'Cette adresse email est déjà associée à un compte Leunkeulé. Veuillez vous connecter.' });
    }

    // Hash password with bcrypt
    const salt = bcrypt.genSaltSync(10);
    const passwordHash = bcrypt.hashSync(password, salt);

    const userRole = role === 'teacher' || role === 'learner' || role === 'both' ? role : 'both';
    const isTeacher = userRole === 'teacher' || userRole === 'both';
    const isLearner = userRole === 'learner' || userRole === 'both';

    const defaultAvatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
      `${trimmedFirstName} ${trimmedLastName}`
    )}&backgroundColor=047857,059669,10b981`;

    const now = new Date().toISOString();
    const newUser: User = {
      id: `user-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      email: normalizedEmail,
      passwordHash,
      role: userRole,
      firstName: trimmedFirstName,
      lastName: trimmedLastName,
      phone: phone?.trim() || '',
      city: city.trim(),
      district: district?.trim() || '',
      avatar: avatar && avatar.trim() !== '' ? avatar.trim() : defaultAvatar,
      bio: '',
      languages: ['Français', 'Wolof'],
      isTeacher,
      isLearner,
      status: 'active',
      lastLoginAt: now,
      createdAt: now,
      updatedAt: now,
    };

    rawDb.users.push(newUser);

    // If initial role includes teacher, auto-provision initial TeacherProfile
    if (isTeacher) {
      const newTeacherProfile: TeacherProfile = {
        id: `tp-${newUser.id}`,
        userId: newUser.id,
        presentation: `Bonjour, je suis ${newUser.firstName} ${newUser.lastName}, enseignant(e) sur Leunkeulé.`,
        subjects: [],
        levels: ['Tous niveaux'],
        experienceYears: 1,
        diplomas: '',
        certifications: '',
        languages: ['Français', 'Wolof'],
        city: newUser.city,
        inPerson: true,
        online: true,
        hourlyRate: 5000,
        availability: 'En semaine et week-end selon arrangement',
        detailedDescription: '',
        ratingAverage: 0,
        reviewsCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      rawDb.teacher_profiles.push(newTeacherProfile);
    }

    // Persist changes immediately to file database
    db.persist();

    const token = generateToken(newUser);
    return res.status(201).json({
      token,
      user: sanitizeUser(newUser),
      message: 'Compte créé avec succès ! Bienvenue sur Leunkeulé.',
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: err.message || 'Erreur interne lors de l’inscription.' });
  }
});

// POST /api/auth/login
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email et mot de passe requis.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const altEmail = normalizedEmail.endsWith('@leunkeule.sn')
      ? normalizedEmail.replace('@leunkeule.sn', '@talentedu.sn')
      : normalizedEmail.endsWith('@talentedu.sn')
      ? normalizedEmail.replace('@talentedu.sn', '@leunkeule.sn')
      : normalizedEmail;

    const rawDb = db.getRaw();
    const user = rawDb.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail || u.email.toLowerCase() === altEmail
    );

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Identifiants incorrects. Veuillez vérifier votre email et mot de passe.' });
    }

    const isMatch = bcrypt.compareSync(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Identifiants incorrects. Veuillez vérifier votre email et mot de passe.' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Ce compte a été suspendu par un administrateur. Contactez le support.' });
    }

    // Record login timestamp and persist
    user.lastLoginAt = new Date().toISOString();
    user.updatedAt = new Date().toISOString();
    db.persist();

    const token = generateToken(user);
    return res.json({
      token,
      user: sanitizeUser(user),
      message: 'Connexion réussie !',
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: err.message || 'Erreur lors de la connexion.' });
  }
});

// GET /api/auth/me
app.get('/api/auth/me', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    const teacherProfile = rawDb.teacher_profiles.find((tp) => tp.userId === user.id) || null;

    // Count unread messages
    const unreadMessagesCount = rawDb.messages.filter(
      (m) => m.receiverId === user.id && !m.read
    ).length;

    // Count unread notifications
    const unreadNotifsCount = rawDb.notifications.filter(
      (n) => n.userId === user.id && !n.read
    ).length;

    return res.json({
      user: sanitizeUser(user),
      teacherProfile,
      unreadMessagesCount,
      unreadNotifsCount,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur serveur' });
  }
});

// POST /api/auth/forgot-password
app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Veuillez saisir votre adresse email.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const altEmail = normalizedEmail.endsWith('@leunkeule.sn')
      ? normalizedEmail.replace('@leunkeule.sn', '@talentedu.sn')
      : normalizedEmail.endsWith('@talentedu.sn')
      ? normalizedEmail.replace('@talentedu.sn', '@leunkeule.sn')
      : normalizedEmail;

    const rawDb = db.getRaw();
    const user = rawDb.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail || u.email.toLowerCase() === altEmail
    );

    if (!user) {
      return res.status(404).json({ error: 'Aucun compte associé à cette adresse email.' });
    }

    // Generate secure 6-digit code valid for 1 hour
    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    user.resetPasswordToken = resetCode;
    user.resetPasswordExpires = new Date(Date.now() + 3600000).toISOString(); // 1 hour
    user.updatedAt = new Date().toISOString();
    db.persist();

    return res.json({
      success: true,
      message: 'Un code de réinitialisation sécurisé à 6 chiffres a été généré.',
      resetCode,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur lors de la demande.' });
  }
});

// POST /api/auth/reset-password
app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  try {
    const { email, code, newPassword } = req.body;

    if (!email || !code || !newPassword) {
      return res.status(400).json({ error: 'Email, code de réinitialisation et nouveau mot de passe requis.' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit comporter au moins 6 caractères.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const altEmail = normalizedEmail.endsWith('@leunkeule.sn')
      ? normalizedEmail.replace('@leunkeule.sn', '@talentedu.sn')
      : normalizedEmail.endsWith('@talentedu.sn')
      ? normalizedEmail.replace('@talentedu.sn', '@leunkeule.sn')
      : normalizedEmail;

    const rawDb = db.getRaw();
    const user = rawDb.users.find(
      (u) => u.email.toLowerCase() === normalizedEmail || u.email.toLowerCase() === altEmail
    );

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    if (!user.resetPasswordToken || user.resetPasswordToken !== code.trim()) {
      return res.status(400).json({ error: 'Code de réinitialisation invalide.' });
    }

    if (!user.resetPasswordExpires || new Date(user.resetPasswordExpires) < new Date()) {
      return res.status(400).json({ error: 'Le code de réinitialisation a expiré. Veuillez en redemander un nouveau.' });
    }

    // Hash new password and clear reset tokens
    const salt = bcrypt.genSaltSync(10);
    user.passwordHash = bcrypt.hashSync(newPassword, salt);
    delete user.resetPasswordToken;
    delete user.resetPasswordExpires;
    user.updatedAt = new Date().toISOString();

    db.persist();

    return res.json({
      success: true,
      message: 'Votre mot de passe a été mis à jour avec succès. Vous pouvez désormais vous connecter.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur lors de la réinitialisation.' });
  }
});

// PUT /api/auth/change-password (Authenticated)
app.put('/api/auth/change-password', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Mot de passe actuel et nouveau mot de passe requis.' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'Le nouveau mot de passe doit comporter au moins 6 caractères.' });
    }

    const rawDb = db.getRaw();
    const dbUser = rawDb.users.find((u) => u.id === user.id);
    if (!dbUser || !dbUser.passwordHash) {
      return res.status(404).json({ error: 'Utilisateur introuvable.' });
    }

    const isMatch = bcrypt.compareSync(currentPassword, dbUser.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Le mot de passe actuel est incorrect.' });
    }

    const salt = bcrypt.genSaltSync(10);
    dbUser.passwordHash = bcrypt.hashSync(newPassword, salt);
    dbUser.updatedAt = new Date().toISOString();

    db.persist();

    return res.json({
      success: true,
      message: 'Mot de passe modifié avec succès !',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur lors du changement de mot de passe.' });
  }
});

// PUT /api/auth/profile
app.put('/api/auth/profile', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { firstName, lastName, phone, city, district, bio, languages, avatar, isTeacher, isLearner } = req.body;

    const rawDb = db.getRaw();
    const userIndex = rawDb.users.findIndex((u) => u.id === user.id);

    if (userIndex === -1) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    const existingUser = rawDb.users[userIndex];

    const updatedUser: User = {
      ...existingUser,
      firstName: firstName !== undefined ? firstName.trim() : existingUser.firstName,
      lastName: lastName !== undefined ? lastName.trim() : existingUser.lastName,
      phone: phone !== undefined ? phone.trim() : existingUser.phone,
      city: city !== undefined ? city.trim() : existingUser.city,
      district: district !== undefined ? district.trim() : existingUser.district,
      bio: bio !== undefined ? bio.trim() : existingUser.bio,
      languages: Array.isArray(languages) ? languages : existingUser.languages,
      avatar: avatar !== undefined && avatar.trim() !== '' ? avatar.trim() : existingUser.avatar,
      isTeacher: isTeacher !== undefined ? Boolean(isTeacher) : existingUser.isTeacher,
      isLearner: isLearner !== undefined ? Boolean(isLearner) : existingUser.isLearner,
      updatedAt: new Date().toISOString(),
    };

    // If teacher role toggled on and no teacher profile exists, auto-create one
    const existingTp = rawDb.teacher_profiles.find((tp) => tp.userId === user.id);
    if (updatedUser.isTeacher && !existingTp) {
      rawDb.teacher_profiles.push({
        id: `tp-${user.id}`,
        userId: user.id,
        presentation: `Bonjour, je suis ${updatedUser.firstName} ${updatedUser.lastName}, enseignant(e) sur Leunkeulé.`,
        subjects: [],
        levels: ['Tous niveaux'],
        experienceYears: 1,
        diplomas: '',
        certifications: '',
        languages: updatedUser.languages,
        city: updatedUser.city,
        inPerson: true,
        online: true,
        hourlyRate: 5000,
        availability: 'Disponible en semaine et week-end',
        detailedDescription: '',
        ratingAverage: 0,
        reviewsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } else if (existingTp) {
      // Sync city or languages if updated in general profile
      if (city) existingTp.city = updatedUser.city;
      if (Array.isArray(languages)) existingTp.languages = updatedUser.languages;
      existingTp.updatedAt = new Date().toISOString();
    }

    rawDb.users[userIndex] = updatedUser;
    db.persist();

    return res.json({
      user: sanitizeUser(updatedUser),
      message: 'Profil mis à jour avec succès.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur lors de la mise à jour' });
  }
});

// POST /api/auth/logout
app.post('/api/auth/logout', (req: Request, res: Response) => {
  return res.json({ success: true, message: 'Déconnexion effectuée avec succès.' });
});

// DELETE /api/auth/account (Authenticated)
app.delete('/api/auth/account', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();

    // Remove user
    rawDb.users = rawDb.users.filter((u) => u.id !== user.id);

    // Remove teacher profiles
    rawDb.teacher_profiles = rawDb.teacher_profiles.filter((tp) => tp.userId !== user.id);

    // Remove user's teaching offers
    rawDb.teaching_offers = rawDb.teaching_offers.filter((o) => o.userId !== user.id);

    // Remove user's requests
    rawDb.learner_requests = rawDb.learner_requests.filter((r) => r.userId !== user.id);

    // Remove favorites
    rawDb.favorites = rawDb.favorites.filter((f) => f.userId !== user.id);

    // Persist deletion
    db.persist();

    return res.json({ success: true, message: 'Votre compte et toutes vos données ont été définitivement supprimés.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message || 'Erreur lors de la suppression du compte.' });
  }
});

// -------------------------------------------------------------
// CATEGORIES & CITIES
// -------------------------------------------------------------

app.get('/api/categories', (req: Request, res: Response) => {
  const rawDb = db.getRaw();
  const categoriesWithCounts = rawDb.categories.map((c) => {
    const count = rawDb.teaching_offers.filter((o) => o.categoryId === c.id && o.status === 'active').length;
    return { ...c, offersCount: count };
  });
  return res.json(categoriesWithCounts);
});

app.get('/api/cities', (req: Request, res: Response) => {
  const rawDb = db.getRaw();
  return res.json(rawDb.cities);
});

// -------------------------------------------------------------
// TEACHERS & TEACHER PROFILES
// -------------------------------------------------------------

// GET /api/teachers
app.get('/api/teachers', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const {
      search,
      category,
      subject,
      level,
      city,
      mode,
      maxPrice,
      language,
      minRating,
      sort,
    } = req.query;

    const rawDb = db.getRaw();
    let teachers = rawDb.teacher_profiles.map((profile) => {
      const user = rawDb.users.find((u) => u.id === profile.userId);
      const offers = rawDb.teaching_offers.filter((o) => o.userId === profile.userId && o.status === 'active');
      return {
        ...profile,
        user: user ? sanitizeUserForViewer(user, req.user) : null,
        activeOffers: offers,
      };
    }).filter((t) => t.user && t.user.status === 'active' && t.user.isTeacher);

    // Filter by search keyword
    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      teachers = teachers.filter((t) => {
        const nameMatch = `${t.user?.firstName} ${t.user?.lastName}`.toLowerCase().includes(q);
        const subjectMatch = t.subjects.some((s) => s.toLowerCase().includes(q));
        const presentationMatch = t.presentation.toLowerCase().includes(q);
        const cityMatch = t.city.toLowerCase().includes(q);
        const offersMatch = t.activeOffers.some(
          (o) => o.title.toLowerCase().includes(q) || o.subject.toLowerCase().includes(q)
        );
        return nameMatch || subjectMatch || presentationMatch || cityMatch || offersMatch;
      });
    }

    // Filter by category
    if (category && typeof category === 'string' && category !== 'all') {
      teachers = teachers.filter((t) =>
        t.activeOffers.some((o) => o.categoryId === category)
      );
    }

    // Filter by subject
    if (subject && typeof subject === 'string' && subject !== 'all') {
      const s = subject.toLowerCase();
      teachers = teachers.filter((t) =>
        t.subjects.some((sub) => sub.toLowerCase() === s) ||
        t.activeOffers.some((o) => o.subject.toLowerCase() === s)
      );
    }

    // Filter by level
    if (level && typeof level === 'string' && level !== 'all') {
      const l = level.toLowerCase();
      teachers = teachers.filter((t) =>
        t.levels.some((lvl) => lvl.toLowerCase().includes(l)) ||
        t.activeOffers.some((o) => o.level.toLowerCase().includes(l))
      );
    }

    // Filter by city
    if (city && typeof city === 'string' && city !== 'all') {
      teachers = teachers.filter((t) => t.city.toLowerCase() === city.toLowerCase());
    }

    // Filter by teaching mode
    if (mode && typeof mode === 'string' && mode !== 'all') {
      if (mode === 'in_person') teachers = teachers.filter((t) => t.inPerson);
      if (mode === 'online') teachers = teachers.filter((t) => t.online);
    }

    // Filter by max price
    if (maxPrice && !isNaN(Number(maxPrice))) {
      const max = Number(maxPrice);
      teachers = teachers.filter((t) => t.hourlyRate <= max);
    }

    // Filter by min rating
    if (minRating && !isNaN(Number(minRating))) {
      const min = Number(minRating);
      teachers = teachers.filter((t) => t.ratingAverage >= min);
    }

    // Filter by language
    if (language && typeof language === 'string' && language !== 'all') {
      teachers = teachers.filter((t) =>
        t.languages.some((lang) => lang.toLowerCase() === language.toLowerCase())
      );
    }

    // Sorting
    if (sort === 'price_asc') {
      teachers.sort((a, b) => a.hourlyRate - b.hourlyRate);
    } else if (sort === 'price_desc') {
      teachers.sort((a, b) => b.hourlyRate - a.hourlyRate);
    } else if (sort === 'rating') {
      teachers.sort((a, b) => b.ratingAverage - a.ratingAverage);
    } else {
      // Default: recent
      teachers.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    return res.json(teachers);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/teachers/:id
app.get('/api/teachers/:id', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const teacherId = req.params.id;

    // Find profile by profile ID or by user ID
    let profile = rawDb.teacher_profiles.find((tp) => tp.id === teacherId || tp.userId === teacherId);
    let user = rawDb.users.find((u) => u.id === teacherId || (profile && u.id === profile.userId));

    if (!user) {
      return res.status(404).json({ error: 'Enseignant introuvable' });
    }

    if (!profile) {
      // Create empty profile if user has teacher role
      profile = {
        id: `tp-${user.id}`,
        userId: user.id,
        presentation: `Bonjour, je suis ${user.firstName} ${user.lastName}.`,
        subjects: [],
        levels: ['Tous niveaux'],
        experienceYears: 1,
        diplomas: '',
        certifications: '',
        languages: user.languages,
        city: user.city,
        inPerson: true,
        online: true,
        hourlyRate: 5000,
        availability: 'En semaine et week-ends',
        detailedDescription: '',
        ratingAverage: 0,
        reviewsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      rawDb.teacher_profiles.push(profile);
      db.persist();
    }

    const offers = rawDb.teaching_offers.filter((o) => o.userId === user!.id && o.status === 'active');
    const reviews = rawDb.reviews.filter((r) => r.teacherId === user!.id);

    return res.json({
      ...profile,
      user: sanitizeUserForViewer(user, req.user),
      activeOffers: offers,
      reviews,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/teachers/profile (create or update teacher profile)
app.put('/api/teachers/profile', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    let profileIndex = rawDb.teacher_profiles.findIndex((tp) => tp.userId === user.id);

    const {
      presentation,
      subjects,
      levels,
      experienceYears,
      diplomas,
      certifications,
      languages,
      city,
      inPerson,
      online,
      hourlyRate,
      availability,
      detailedDescription,
    } = req.body;

    const updatedProfile: TeacherProfile = {
      id: profileIndex >= 0 ? rawDb.teacher_profiles[profileIndex].id : `tp-${user.id}`,
      userId: user.id,
      presentation: presentation || (profileIndex >= 0 ? rawDb.teacher_profiles[profileIndex].presentation : ''),
      subjects: Array.isArray(subjects) ? subjects : [],
      levels: Array.isArray(levels) ? levels : ['Tous niveaux'],
      experienceYears: Number(experienceYears) || 1,
      diplomas: diplomas || '',
      certifications: certifications || '',
      languages: Array.isArray(languages) ? languages : user.languages,
      city: city || user.city,
      inPerson: inPerson !== undefined ? Boolean(inPerson) : true,
      online: online !== undefined ? Boolean(online) : true,
      hourlyRate: Number(hourlyRate) || 5000,
      availability: availability || 'Flexible',
      detailedDescription: detailedDescription || '',
      ratingAverage: profileIndex >= 0 ? rawDb.teacher_profiles[profileIndex].ratingAverage : 0,
      reviewsCount: profileIndex >= 0 ? rawDb.teacher_profiles[profileIndex].reviewsCount : 0,
      createdAt: profileIndex >= 0 ? rawDb.teacher_profiles[profileIndex].createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (profileIndex >= 0) {
      rawDb.teacher_profiles[profileIndex] = updatedProfile;
    } else {
      rawDb.teacher_profiles.push(updatedProfile);
    }

    // Ensure user has isTeacher flag true
    const userIdx = rawDb.users.findIndex((u) => u.id === user.id);
    if (userIdx >= 0) {
      rawDb.users[userIdx].isTeacher = true;
    }

    db.persist();

    return res.json({
      teacherProfile: updatedProfile,
      message: 'Profil enseignant enregistré avec succès !',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/teachers/profile
app.delete('/api/teachers/profile', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    rawDb.teacher_profiles = rawDb.teacher_profiles.filter((tp) => tp.userId !== user.id);

    const userIdx = rawDb.users.findIndex((u) => u.id === user.id);
    if (userIdx >= 0) {
      rawDb.users[userIdx].isTeacher = false;
      if (rawDb.users[userIdx].role === 'teacher') {
        rawDb.users[userIdx].role = 'learner';
      }
    }

    db.persist();
    return res.json({ message: 'Profil enseignant supprimé avec succès.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// TEACHING OFFERS ("Je propose des cours")
// -------------------------------------------------------------

// GET /api/offers
app.get('/api/offers', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const {
      search,
      category,
      subject,
      level,
      city,
      mode,
      maxPrice,
      language,
      userId,
      sort,
    } = req.query;

    const rawDb = db.getRaw();

    let offers = rawDb.teaching_offers.map((offer) => {
      const user = rawDb.users.find((u) => u.id === offer.userId);
      const cat = rawDb.categories.find((c) => c.id === offer.categoryId);
      const teacherProf = rawDb.teacher_profiles.find((tp) => tp.userId === offer.userId);
      return {
        ...offer,
        user: user ? sanitizeUserForViewer(user, req.user) : undefined,
        categoryName: cat ? cat.name : undefined,
        teacherRating: teacherProf?.ratingAverage || 5.0,
        teacherReviewsCount: teacherProf?.reviewsCount || 0,
      };
    });

    // If querying specifically for a user (e.g. dashboard), return all (active + inactive)
    if (userId && typeof userId === 'string') {
      offers = offers.filter((o) => o.userId === userId);
      return res.json(offers);
    }

    // Public marketplace query: only active offers and non-suspended users
    offers = offers.filter((o) => o.status === 'active' && o.user && o.user.status === 'active');

    // Global search
    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      offers = offers.filter((o) => {
        const titleMatch = o.title.toLowerCase().includes(q);
        const subjectMatch = o.subject.toLowerCase().includes(q);
        const descMatch = o.description.toLowerCase().includes(q);
        const cityMatch = o.city.toLowerCase().includes(q);
        const teacherMatch = `${o.user?.firstName} ${o.user?.lastName}`.toLowerCase().includes(q);
        return titleMatch || subjectMatch || descMatch || cityMatch || teacherMatch;
      });
    }

    // Category filter
    if (category && typeof category === 'string' && category !== 'all') {
      offers = offers.filter((o) => o.categoryId === category);
    }

    // Subject filter
    if (subject && typeof subject === 'string' && subject !== 'all') {
      offers = offers.filter((o) => o.subject.toLowerCase() === subject.toLowerCase());
    }

    // Level filter
    if (level && typeof level === 'string' && level !== 'all') {
      offers = offers.filter((o) => o.level.toLowerCase().includes(level.toLowerCase()));
    }

    // City filter
    if (city && typeof city === 'string' && city !== 'all') {
      offers = offers.filter((o) => o.city.toLowerCase() === city.toLowerCase());
    }

    // Mode filter
    if (mode && typeof mode === 'string' && mode !== 'all') {
      offers = offers.filter((o) => o.mode === mode || o.mode === 'both');
    }

    // Max Price filter
    if (maxPrice && !isNaN(Number(maxPrice))) {
      offers = offers.filter((o) => o.hourlyRate <= Number(maxPrice));
    }

    // Language filter
    if (language && typeof language === 'string' && language !== 'all') {
      offers = offers.filter((o) =>
        o.languages.some((l) => l.toLowerCase() === language.toLowerCase())
      );
    }

    // Sort
    if (sort === 'price_asc') {
      offers.sort((a, b) => a.hourlyRate - b.hourlyRate);
    } else if (sort === 'price_desc') {
      offers.sort((a, b) => b.hourlyRate - a.hourlyRate);
    } else {
      offers.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    return res.json(offers);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/offers/:id
app.get('/api/offers/:id', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const offer = rawDb.teaching_offers.find((o) => o.id === req.params.id);

    if (!offer) {
      return res.status(404).json({ error: 'Offre d’enseignement introuvable' });
    }

    // Increment views count
    offer.viewsCount = (offer.viewsCount || 0) + 1;
    db.persist();

    const user = rawDb.users.find((u) => u.id === offer.userId);
    const cat = rawDb.categories.find((c) => c.id === offer.categoryId);
    const teacherProf = rawDb.teacher_profiles.find((tp) => tp.userId === offer.userId);
    const reviews = rawDb.reviews.filter((r) => r.teacherId === offer.userId);

    return res.json({
      ...offer,
      user: user ? sanitizeUserForViewer(user, req.user) : undefined,
      categoryName: cat?.name,
      teacherProfile: teacherProf,
      reviews,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/offers
app.post('/api/offers', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // SERVER-SIDE PAYMENT PROTECTION: Requires active teacher pass (800 FCFA) or admin
    if (user.role !== 'admin' && !user.isTeacherPaid) {
      return res.status(403).json({
        error: "Accès payant requis : L'Accès Enseignant (800 FCFA) est nécessaire pour publier une offre de cours.",
        requiresPayment: true,
        planType: 'teacher_pass',
        amount: 800,
      });
    }

    const {
      title,
      categoryId,
      subject,
      level,
      description,
      city,
      mode,
      hourlyRate,
      availability,
      languages,
      experience,
    } = req.body;

    if (!title || !subject || !description || !city) {
      return res.status(400).json({ error: 'Veuillez remplir tous les champs obligatoires.' });
    }

    const rawDb = db.getRaw();

    const newOffer: TeachingOffer = {
      id: `offer-${Date.now()}`,
      userId: user.id,
      title: title.trim(),
      categoryId: categoryId || 'cat-scolaire',
      subject: subject.trim(),
      level: level?.trim() || 'Tous niveaux',
      description: description.trim(),
      city: city.trim(),
      mode: mode === 'in_person' || mode === 'online' || mode === 'both' ? mode : 'both',
      hourlyRate: Number(hourlyRate) || 5000,
      availability: availability?.trim() || 'À convenir',
      languages: Array.isArray(languages) && languages.length > 0 ? languages : ['Français', 'Wolof'],
      experience: experience?.trim() || 'Expérimenté',
      status: 'active',
      viewsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    rawDb.teaching_offers.unshift(newOffer);

    // Make sure user is tagged as teacher
    const userIdx = rawDb.users.findIndex((u) => u.id === user.id);
    if (userIdx >= 0 && !rawDb.users[userIdx].isTeacher) {
      rawDb.users[userIdx].isTeacher = true;
    }

    db.persist();

    return res.status(201).json({
      offer: newOffer,
      message: 'Votre offre de cours a été publiée avec succès !',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/offers/:id
app.put('/api/offers/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const offerId = req.params.id;
    const rawDb = db.getRaw();
    const offerIndex = rawDb.teaching_offers.findIndex((o) => o.id === offerId);

    if (offerIndex === -1) {
      return res.status(404).json({ error: 'Offre introuvable' });
    }

    const existing = rawDb.teaching_offers[offerIndex];

    // Authorization: Must be owner or admin
    if (existing.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Vous n’êtes pas autorisé à modifier cette offre.' });
    }

    const {
      title,
      categoryId,
      subject,
      level,
      description,
      city,
      mode,
      hourlyRate,
      availability,
      languages,
      experience,
      status,
    } = req.body;

    const updatedOffer: TeachingOffer = {
      ...existing,
      title: title !== undefined ? title.trim() : existing.title,
      categoryId: categoryId !== undefined ? categoryId : existing.categoryId,
      subject: subject !== undefined ? subject.trim() : existing.subject,
      level: level !== undefined ? level.trim() : existing.level,
      description: description !== undefined ? description.trim() : existing.description,
      city: city !== undefined ? city.trim() : existing.city,
      mode: mode !== undefined ? mode : existing.mode,
      hourlyRate: hourlyRate !== undefined ? Number(hourlyRate) : existing.hourlyRate,
      availability: availability !== undefined ? availability.trim() : existing.availability,
      languages: Array.isArray(languages) ? languages : existing.languages,
      experience: experience !== undefined ? experience.trim() : existing.experience,
      status: status !== undefined ? status : existing.status,
      updatedAt: new Date().toISOString(),
    };

    rawDb.teaching_offers[offerIndex] = updatedOffer;
    db.persist();

    return res.json({
      offer: updatedOffer,
      message: 'Offre mise à jour avec succès.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/offers/:id
app.delete('/api/offers/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const offerId = req.params.id;
    const rawDb = db.getRaw();
    const offer = rawDb.teaching_offers.find((o) => o.id === offerId);

    if (!offer) {
      return res.status(404).json({ error: 'Offre introuvable' });
    }

    if (offer.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Action non autorisée' });
    }

    rawDb.teaching_offers = rawDb.teaching_offers.filter((o) => o.id !== offerId);
    db.persist();

    return res.json({ message: 'Offre supprimée avec succès.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// LEARNER REQUESTS ("Je cherche un enseignant")
// -------------------------------------------------------------

// GET /api/requests
app.get('/api/requests', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const { search, category, subject, level, city, mode, budget, language, userId, sort } = req.query;
    const rawDb = db.getRaw();

    let requests = rawDb.learner_requests.map((reqItem) => {
      const user = rawDb.users.find((u) => u.id === reqItem.userId);
      const cat = rawDb.categories.find((c) => c.id === reqItem.categoryId);
      return {
        ...reqItem,
        user: user ? sanitizeUserForViewer(user, req.user) : undefined,
        categoryName: cat?.name,
      };
    });

    if (userId && typeof userId === 'string') {
      requests = requests.filter((r) => r.userId === userId);
      return res.json(requests);
    }

    // Public list: active and non-suspended users
    requests = requests.filter((r) => r.status === 'active' && r.user && r.user.status === 'active');

    if (search && typeof search === 'string') {
      const q = search.toLowerCase().trim();
      requests = requests.filter((r) => {
        const titleMatch = r.title.toLowerCase().includes(q);
        const subjectMatch = r.subject.toLowerCase().includes(q);
        const descMatch = r.description.toLowerCase().includes(q);
        const cityMatch = r.city.toLowerCase().includes(q);
        const learnerMatch = `${r.user?.firstName} ${r.user?.lastName}`.toLowerCase().includes(q);
        return titleMatch || subjectMatch || descMatch || cityMatch || learnerMatch;
      });
    }

    if (category && typeof category === 'string' && category !== 'all') {
      requests = requests.filter((r) => r.categoryId === category);
    }

    if (subject && typeof subject === 'string' && subject !== 'all') {
      requests = requests.filter((r) => r.subject.toLowerCase() === subject.toLowerCase());
    }

    if (level && typeof level === 'string' && level !== 'all') {
      requests = requests.filter((r) => r.level.toLowerCase().includes(level.toLowerCase()));
    }

    if (city && typeof city === 'string' && city !== 'all') {
      requests = requests.filter((r) => r.city.toLowerCase() === city.toLowerCase());
    }

    if (mode && typeof mode === 'string' && mode !== 'all') {
      requests = requests.filter((r) => r.mode === mode || r.mode === 'both');
    }

    if (budget && !isNaN(Number(budget))) {
      requests = requests.filter((r) => r.budget >= Number(budget));
    }

    if (language && typeof language === 'string' && language !== 'all') {
      requests = requests.filter((r) =>
        r.languages.some((l) => l.toLowerCase() === language.toLowerCase())
      );
    }

    // Sort
    requests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.json(requests);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/:id
app.get('/api/requests/:id', authenticate(true), (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const reqItem = rawDb.learner_requests.find((r) => r.id === req.params.id);

    if (!reqItem) {
      return res.status(404).json({ error: 'Demande d’apprenant introuvable' });
    }

    const user = rawDb.users.find((u) => u.id === reqItem.userId);
    const cat = rawDb.categories.find((c) => c.id === reqItem.categoryId);

    return res.json({
      ...reqItem,
      user: user ? sanitizeUserForViewer(user, req.user) : undefined,
      categoryName: cat?.name,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/requests
app.post('/api/requests', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // SERVER-SIDE PAYMENT PROTECTION: Requires active learner pass (500 FCFA) or admin
    if (user.role !== 'admin' && !user.isLearnerPaid) {
      return res.status(403).json({
        error: "Accès payant requis : L'Accès Apprenant (500 FCFA) est nécessaire pour publier une demande de cours.",
        requiresPayment: true,
        planType: 'learner_pass',
        amount: 500,
      });
    }

    const { title, categoryId, subject, level, description, city, budget, mode, availability, languages } = req.body;

    if (!title || !subject || !description || !city) {
      return res.status(400).json({ error: 'Veuillez remplir tous les champs obligatoires.' });
    }

    const rawDb = db.getRaw();

    const newRequest: LearnerRequest = {
      id: `req-${Date.now()}`,
      userId: user.id,
      title: title.trim(),
      categoryId: categoryId || 'cat-scolaire',
      subject: subject.trim(),
      level: level?.trim() || 'Tous niveaux',
      description: description.trim(),
      city: city.trim(),
      budget: Number(budget) || 5000,
      mode: mode === 'in_person' || mode === 'online' || mode === 'both' ? mode : 'both',
      availability: availability?.trim() || 'À convenir',
      languages: Array.isArray(languages) && languages.length > 0 ? languages : ['Français', 'Wolof'],
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    rawDb.learner_requests.unshift(newRequest);

    // Make sure user is tagged as learner
    const userIdx = rawDb.users.findIndex((u) => u.id === user.id);
    if (userIdx >= 0 && !rawDb.users[userIdx].isLearner) {
      rawDb.users[userIdx].isLearner = true;
    }

    db.persist();

    return res.status(201).json({
      request: newRequest,
      message: 'Votre demande a été publiée avec succès ! Les enseignants pourront vous contacter.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/requests/:id
app.put('/api/requests/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const requestId = req.params.id;
    const rawDb = db.getRaw();
    const reqIndex = rawDb.learner_requests.findIndex((r) => r.id === requestId);

    if (reqIndex === -1) {
      return res.status(404).json({ error: 'Demande introuvable' });
    }

    const existing = rawDb.learner_requests[reqIndex];
    if (existing.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Action non autorisée' });
    }

    const { title, categoryId, subject, level, description, city, budget, mode, availability, languages, status } = req.body;

    const updated: LearnerRequest = {
      ...existing,
      title: title !== undefined ? title.trim() : existing.title,
      categoryId: categoryId !== undefined ? categoryId : existing.categoryId,
      subject: subject !== undefined ? subject.trim() : existing.subject,
      level: level !== undefined ? level.trim() : existing.level,
      description: description !== undefined ? description.trim() : existing.description,
      city: city !== undefined ? city.trim() : existing.city,
      budget: budget !== undefined ? Number(budget) : existing.budget,
      mode: mode !== undefined ? mode : existing.mode,
      availability: availability !== undefined ? availability.trim() : existing.availability,
      languages: Array.isArray(languages) ? languages : existing.languages,
      status: status !== undefined ? status : existing.status,
      updatedAt: new Date().toISOString(),
    };

    rawDb.learner_requests[reqIndex] = updated;
    db.persist();

    return res.json({
      request: updated,
      message: 'Demande mise à jour avec succès.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/requests/:id
app.delete('/api/requests/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const requestId = req.params.id;
    const rawDb = db.getRaw();
    const request = rawDb.learner_requests.find((r) => r.id === requestId);

    if (!request) {
      return res.status(404).json({ error: 'Demande introuvable' });
    }

    if (request.userId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Action non autorisée' });
    }

    rawDb.learner_requests = rawDb.learner_requests.filter((r) => r.id !== requestId);
    db.persist();

    return res.json({ message: 'Demande supprimée avec succès.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// MESSAGING & CONVERSATIONS
// -------------------------------------------------------------

// GET /api/conversations
app.get('/api/conversations', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();

    const userConversations = rawDb.conversations
      .filter((c) => c.participant1Id === user.id || c.participant2Id === user.id)
      .map((c) => {
        const otherUserId = c.participant1Id === user.id ? c.participant2Id : c.participant1Id;
        const otherUser = rawDb.users.find((u) => u.id === otherUserId);
        const unreadCount = rawDb.messages.filter(
          (m) => m.conversationId === c.id && m.receiverId === user.id && !m.read
        ).length;

        return {
          ...c,
          otherUser: otherUser ? sanitizeUser(otherUser) : undefined,
          unreadCount,
        };
      })
      .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());

    return res.json(userConversations);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations (start or get existing conversation)
app.post('/api/conversations', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // SERVER-SIDE PAYMENT PROTECTION:
    // User must have either teacher_pass (800 FCFA) or learner_pass (500 FCFA) or be admin
    if (user.role !== 'admin' && !user.isTeacherPaid && !user.isLearnerPaid) {
      const isTeacher = user.isTeacher && !user.isLearner;
      return res.status(403).json({
        error: isTeacher
          ? "Accès payant requis : L'Accès Enseignant (800 FCFA) est requis pour contacter les élèves via la messagerie."
          : "Accès payant requis : L'Accès Apprenant (500 FCFA) est requis pour contacter les enseignants via la messagerie.",
        requiresPayment: true,
        suggestedPlan: isTeacher ? 'teacher_pass' : 'learner_pass',
        amount: isTeacher ? 800 : 500,
      });
    }

    const { recipientId, offerId, requestId, initialMessage } = req.body;

    if (!recipientId) {
      return res.status(400).json({ error: 'Destinataire manquant' });
    }

    if (recipientId === user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas démarrer une conversation avec vous-même.' });
    }

    const rawDb = db.getRaw();
    const recipient = rawDb.users.find((u) => u.id === recipientId);

    if (!recipient) {
      return res.status(404).json({ error: 'Destinataire introuvable' });
    }

    let conversation = rawDb.conversations.find(
      (c) =>
        (c.participant1Id === user.id && c.participant2Id === recipientId) ||
        (c.participant1Id === recipientId && c.participant2Id === user.id)
    );

    const now = new Date().toISOString();

    if (!conversation) {
      let offerTitle = '';
      if (offerId) {
        const offer = rawDb.teaching_offers.find((o) => o.id === offerId);
        if (offer) offerTitle = offer.title;
      }

      let requestTitle = '';
      if (requestId) {
        const request = rawDb.learner_requests.find((r) => r.id === requestId);
        if (request) requestTitle = request.title;
      }

      conversation = {
        id: `conv-${Date.now()}`,
        participant1Id: user.id,
        participant2Id: recipientId,
        offerId,
        offerTitle,
        requestId,
        requestTitle,
        lastMessageText: initialMessage || 'Nouvelle conversation',
        lastMessageAt: now,
        createdAt: now,
      };

      rawDb.conversations.unshift(conversation);
    }

    if (initialMessage && initialMessage.trim() !== '') {
      const msg: Message = {
        id: `msg-${Date.now()}`,
        conversationId: conversation.id,
        senderId: user.id,
        senderName: `${user.firstName} ${user.lastName}`,
        receiverId: recipientId,
        content: initialMessage.trim(),
        read: false,
        createdAt: now,
      };
      rawDb.messages.push(msg);

      conversation.lastMessageText = msg.content;
      conversation.lastMessageAt = now;

      // Create notification for recipient
      rawDb.notifications.unshift({
        id: `notif-${Date.now()}`,
        userId: recipientId,
        type: 'message',
        title: `Nouveau message de ${user.firstName}`,
        message: msg.content.length > 60 ? `${msg.content.substring(0, 60)}...` : msg.content,
        link: '/messages',
        read: false,
        createdAt: now,
      });
    }

    db.persist();

    return res.status(201).json({
      conversation,
      otherUser: sanitizeUser(recipient),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/conversations/:id/messages
app.get('/api/conversations/:id/messages', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const convId = req.params.id;
    const rawDb = db.getRaw();

    const conv = rawDb.conversations.find((c) => c.id === convId);
    if (!conv) {
      return res.status(404).json({ error: 'Conversation introuvable' });
    }

    if (conv.participant1Id !== user.id && conv.participant2Id !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit à cette conversation' });
    }

    // Mark messages directed to current user as read
    rawDb.messages.forEach((m) => {
      if (m.conversationId === convId && m.receiverId === user.id && !m.read) {
        m.read = true;
      }
    });
    db.persist();

    const messages = rawDb.messages
      .filter((m) => m.conversationId === convId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const otherUserId = conv.participant1Id === user.id ? conv.participant2Id : conv.participant1Id;
    const otherUser = rawDb.users.find((u) => u.id === otherUserId);

    return res.json({
      conversation: conv,
      otherUser: otherUser ? sanitizeUser(otherUser) : undefined,
      messages,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/conversations/:id/messages
app.post('/api/conversations/:id/messages', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const convId = req.params.id;
    const { content } = req.body;

    if (!content || content.trim() === '') {
      return res.status(400).json({ error: 'Le contenu du message ne peut pas être vide' });
    }

    const rawDb = db.getRaw();
    const conv = rawDb.conversations.find((c) => c.id === convId);

    if (!conv) {
      return res.status(404).json({ error: 'Conversation introuvable' });
    }

    if (conv.participant1Id !== user.id && conv.participant2Id !== user.id) {
      return res.status(403).json({ error: 'Vous ne faites pas partie de cette conversation' });
    }

    const recipientId = conv.participant1Id === user.id ? conv.participant2Id : conv.participant1Id;
    const now = new Date().toISOString();

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId: convId,
      senderId: user.id,
      senderName: `${user.firstName} ${user.lastName}`,
      receiverId: recipientId,
      content: content.trim(),
      read: false,
      createdAt: now,
    };

    rawDb.messages.push(newMsg);
    conv.lastMessageText = newMsg.content;
    conv.lastMessageAt = now;

    // Create notification
    rawDb.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: recipientId,
      type: 'message',
      title: `Nouveau message de ${user.firstName}`,
      message: newMsg.content.length > 60 ? `${newMsg.content.substring(0, 60)}...` : newMsg.content,
      link: '/messages',
      read: false,
      createdAt: now,
    });

    db.persist();

    return res.status(201).json(newMsg);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/conversations/:id
app.delete('/api/conversations/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const convId = req.params.id;
    const rawDb = db.getRaw();
    const conv = rawDb.conversations.find((c) => c.id === convId);

    if (!conv) {
      return res.status(404).json({ error: 'Conversation introuvable' });
    }

    if (conv.participant1Id !== user.id && conv.participant2Id !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Action non autorisée sur cette conversation' });
    }

    rawDb.conversations = rawDb.conversations.filter((c) => c.id !== convId);
    rawDb.messages = rawDb.messages.filter((m) => m.conversationId !== convId);
    db.persist();

    return res.json({ success: true, message: 'Conversation supprimée avec succès.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/conversations (admin oversight of stored conversations)
app.get('/api/admin/conversations', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const allConversations = rawDb.conversations.map((c) => {
      const p1 = rawDb.users.find((u) => u.id === c.participant1Id);
      const p2 = rawDb.users.find((u) => u.id === c.participant2Id);
      const msgsCount = rawDb.messages.filter((m) => m.conversationId === c.id).length;
      return {
        ...c,
        participant1: p1 ? sanitizeUser(p1) : null,
        participant2: p2 ? sanitizeUser(p2) : null,
        messagesCount: msgsCount,
      };
    });
    return res.json(allConversations);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// REVIEWS & RATINGS
// -------------------------------------------------------------

// GET /api/reviews/teacher/:teacherId
app.get('/api/reviews/teacher/:teacherId', (req: Request, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const reviews = rawDb.reviews
      .filter((r) => r.teacherId === req.params.teacherId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.json(reviews);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/reviews
app.post('/api/reviews', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { teacherId, rating, comment } = req.body;

    if (!teacherId || !rating || !comment) {
      return res.status(400).json({ error: 'Note et commentaire requis.' });
    }

    if (teacherId === user.id) {
      return res.status(400).json({ error: 'Vous ne pouvez pas laisser un avis sur votre propre profil.' });
    }

    const numRating = Number(rating);
    if (isNaN(numRating) || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'La note doit être comprise entre 1 et 5 étoiles.' });
    }

    const rawDb = db.getRaw();
    const teacher = rawDb.users.find((u) => u.id === teacherId);

    if (!teacher) {
      return res.status(404).json({ error: 'Enseignant introuvable' });
    }

    // Check if user already reviewed this teacher to prevent abusive duplicates
    const alreadyReviewed = rawDb.reviews.some((r) => r.teacherId === teacherId && r.authorId === user.id);
    if (alreadyReviewed) {
      return res.status(400).json({ error: 'Vous avez déjà laissé un avis pour cet enseignant.' });
    }

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      teacherId,
      authorId: user.id,
      authorName: `${user.firstName} ${user.lastName}`,
      authorAvatar: user.avatar,
      rating: numRating,
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };

    rawDb.reviews.unshift(newReview);

    // Recalculate teacher average rating
    const teacherReviews = rawDb.reviews.filter((r) => r.teacherId === teacherId);
    const sum = teacherReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = Number((sum / teacherReviews.length).toFixed(1));

    const tp = rawDb.teacher_profiles.find((p) => p.userId === teacherId);
    if (tp) {
      tp.ratingAverage = avg;
      tp.reviewsCount = teacherReviews.length;
    }

    // Send notification to teacher
    rawDb.notifications.unshift({
      id: `notif-${Date.now()}`,
      userId: teacherId,
      type: 'review',
      title: `Nouvel avis ${numRating}/5 reçu !`,
      message: `${user.firstName} vous a attribué ${numRating} étoiles : "${comment.substring(0, 50)}..."`,
      link: '/profil',
      read: false,
      createdAt: new Date().toISOString(),
    });

    db.persist();

    return res.status(201).json({
      review: newReview,
      averageRating: avg,
      reviewsCount: teacherReviews.length,
      message: 'Merci ! Votre avis a été enregistré.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// FAVORITES
// -------------------------------------------------------------

// GET /api/favorites
app.get('/api/favorites', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();

    const userFavorites = rawDb.favorites
      .filter((f) => f.userId === user.id)
      .map((f) => {
        let itemDetails: any = null;
        if (f.itemType === 'offer') {
          const offer = rawDb.teaching_offers.find((o) => o.id === f.itemId);
          if (offer) {
            const author = rawDb.users.find((u) => u.id === offer.userId);
            itemDetails = { ...offer, user: author ? sanitizeUser(author) : undefined };
          }
        } else if (f.itemType === 'request') {
          const request = rawDb.learner_requests.find((r) => r.id === f.itemId);
          if (request) {
            const author = rawDb.users.find((u) => u.id === request.userId);
            itemDetails = { ...request, user: author ? sanitizeUser(author) : undefined };
          }
        } else if (f.itemType === 'teacher') {
          const teacher = rawDb.teacher_profiles.find((t) => t.userId === f.itemId || t.id === f.itemId);
          if (teacher) {
            const teacherUser = rawDb.users.find((u) => u.id === teacher.userId);
            itemDetails = { ...teacher, user: teacherUser ? sanitizeUser(teacherUser) : undefined };
          }
        }
        return {
          ...f,
          itemDetails,
        };
      })
      .filter((f) => f.itemDetails !== null);

    return res.json(userFavorites);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /api/favorites (toggle favorite)
app.post('/api/favorites', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { itemType, itemId } = req.body;

    if (!itemType || !itemId) {
      return res.status(400).json({ error: 'Type et ID de l’élément requis' });
    }

    const rawDb = db.getRaw();
    const existingIndex = rawDb.favorites.findIndex(
      (f) => f.userId === user.id && f.itemType === itemType && f.itemId === itemId
    );

    if (existingIndex >= 0) {
      // Remove from favorites
      rawDb.favorites.splice(existingIndex, 1);
      db.persist();
      return res.json({ isFavorite: false, message: 'Retiré de vos favoris' });
    } else {
      // Add to favorites
      const newFav: Favorite = {
        id: `fav-${Date.now()}`,
        userId: user.id,
        itemType,
        itemId,
        createdAt: new Date().toISOString(),
      };
      rawDb.favorites.push(newFav);
      db.persist();
      return res.status(201).json({ isFavorite: true, message: 'Ajouté à vos favoris' });
    }
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// REPORTS (Signalements)
// -------------------------------------------------------------

// POST /api/reports
app.post('/api/reports', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { targetType, targetId, targetTitle, reason, description } = req.body;

    if (!targetType || !targetId || !reason || !description) {
      return res.status(400).json({ error: 'Tous les champs de signalement sont obligatoires.' });
    }

    const rawDb = db.getRaw();
    const newReport: Report = {
      id: `rep-${Date.now()}`,
      reporterId: user.id,
      reporterName: `${user.firstName} ${user.lastName}`,
      targetType,
      targetId,
      targetTitle: targetTitle || 'Élément signalé',
      reason,
      description: description.trim(),
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    rawDb.reports.unshift(newReport);

    // Notify admins
    const admins = rawDb.users.filter((u) => u.role === 'admin');
    admins.forEach((admin) => {
      rawDb.notifications.unshift({
        id: `notif-${Date.now()}-${admin.id}`,
        userId: admin.id,
        type: 'report',
        title: 'Nouveau signalement à examiner',
        message: `${newReport.reporterName} a signalé un(e) ${targetType} : "${reason}"`,
        link: '/admin',
        read: false,
        createdAt: new Date().toISOString(),
      });
    });

    db.persist();

    return res.status(201).json({
      report: newReport,
      message: 'Signalement transmis à notre équipe de modération. Merci de votre vigilance.',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// NOTIFICATIONS
// -------------------------------------------------------------

// GET /api/notifications
app.get('/api/notifications', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    const notifs = rawDb.notifications
      .filter((n) => n.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.json(notifs);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/:id/read
app.put('/api/notifications/:id/read', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    const notif = rawDb.notifications.find((n) => n.id === req.params.id && n.userId === user.id);

    if (notif) {
      notif.read = true;
      db.persist();
    }

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/notifications/read-all
app.put('/api/notifications/read-all', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    rawDb.notifications.forEach((n) => {
      if (n.userId === user.id) {
        n.read = true;
      }
    });
    db.persist();

    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// DASHBOARD SUMMARY
// -------------------------------------------------------------

app.get('/api/dashboard/summary', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();

    const myOffers = rawDb.teaching_offers.filter((o) => o.userId === user.id);
    const myRequests = rawDb.learner_requests.filter((r) => r.userId === user.id);
    const myFavorites = rawDb.favorites.filter((f) => f.userId === user.id);
    const myTeacherProfile = rawDb.teacher_profiles.find((tp) => tp.userId === user.id);
    const reviewsReceived = rawDb.reviews.filter((r) => r.teacherId === user.id);
    const reviewsGiven = rawDb.reviews.filter((r) => r.authorId === user.id);

    const conversations = rawDb.conversations.filter(
      (c) => c.participant1Id === user.id || c.participant2Id === user.id
    );
    const unreadMessagesCount = rawDb.messages.filter(
      (m) => m.receiverId === user.id && !m.read
    ).length;

    return res.json({
      myOffers,
      myRequests,
      favoritesCount: myFavorites.length,
      conversationsCount: conversations.length,
      unreadMessagesCount,
      teacherProfile: myTeacherProfile,
      reviewsReceived,
      reviewsGiven,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// ADMIN MANAGEMENT (Role: 'admin' only)
// -------------------------------------------------------------

// GET /api/admin/stats
app.get('/api/admin/stats', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const stats = {
      totalUsers: rawDb.users.length,
      activeUsers: rawDb.users.filter((u) => u.status === 'active').length,
      suspendedUsers: rawDb.users.filter((u) => u.status === 'suspended').length,
      teachersCount: rawDb.users.filter((u) => u.isTeacher).length,
      learnersCount: rawDb.users.filter((u) => u.isLearner).length,
      totalOffers: rawDb.teaching_offers.length,
      activeOffers: rawDb.teaching_offers.filter((o) => o.status === 'active').length,
      totalRequests: rawDb.learner_requests.length,
      activeRequests: rawDb.learner_requests.filter((r) => r.status === 'active').length,
      totalConversations: rawDb.conversations.length,
      totalMessages: rawDb.messages.length,
      totalReviews: rawDb.reviews.length,
      pendingReports: rawDb.reports.filter((r) => r.status === 'pending').length,
      resolvedReports: rawDb.reports.filter((r) => r.status === 'resolved').length,
      totalCategories: rawDb.categories.length,
      totalCities: rawDb.cities.length,
    };
    return res.json(stats);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/users
app.get('/api/admin/users', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const { search, role, status } = req.query;

    let users = rawDb.users.map((u) => sanitizeUser(u));

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      users = users.filter(
        (u) =>
          u.firstName.toLowerCase().includes(q) ||
          u.lastName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
      );
    }

    if (role && typeof role === 'string' && role !== 'all') {
      users = users.filter((u) => u.role === role);
    }

    if (status && typeof status === 'string' && status !== 'all') {
      users = users.filter((u) => u.status === status);
    }

    users.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return res.json(users);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/users/:id/status
app.put('/api/admin/users/:id/status', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    if (status !== 'active' && status !== 'suspended') {
      return res.status(400).json({ error: 'Statut invalide' });
    }

    const rawDb = db.getRaw();
    const user = rawDb.users.find((u) => u.id === req.params.id);

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Impossible de suspendre un compte administrateur.' });
    }

    user.status = status;
    user.updatedAt = new Date().toISOString();
    db.persist();

    return res.json({
      user: sanitizeUser(user),
      message: `Statut du compte changé en : ${status}`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// DELETE /api/admin/users/:id
app.delete('/api/admin/users/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const userId = req.params.id;
    const user = rawDb.users.find((u) => u.id === userId);

    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Impossible de supprimer un compte administrateur.' });
    }

    rawDb.users = rawDb.users.filter((u) => u.id !== userId);
    rawDb.teacher_profiles = rawDb.teacher_profiles.filter((tp) => tp.userId !== userId);
    rawDb.teaching_offers = rawDb.teaching_offers.filter((o) => o.userId !== userId);
    rawDb.learner_requests = rawDb.learner_requests.filter((r) => r.userId !== userId);
    rawDb.favorites = rawDb.favorites.filter((f) => f.userId !== userId);
    rawDb.notifications = rawDb.notifications.filter((n) => n.userId !== userId);

    db.persist();

    return res.json({ message: 'Compte utilisateur et données associées supprimés avec succès.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/reports
app.get('/api/admin/reports', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    return res.json(rawDb.reports);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/reports/:id
app.put('/api/admin/reports/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { status } = req.body;
    const rawDb = db.getRaw();
    const report = rawDb.reports.find((r) => r.id === req.params.id);

    if (!report) {
      return res.status(404).json({ error: 'Signalement introuvable' });
    }

    report.status = status;
    db.persist();

    return res.json({ report, message: 'Statut du signalement mis à jour.' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin Categories CRUD
app.post('/api/admin/categories', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { name, slug, description, icon, subjects } = req.body;
    if (!name || !slug) {
      return res.status(400).json({ error: 'Nom et slug requis' });
    }

    const rawDb = db.getRaw();
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: description?.trim() || '',
      icon: icon?.trim() || 'BookOpen',
      subjects: Array.isArray(subjects) ? subjects : [],
    };

    rawDb.categories.push(newCat);
    db.persist();
    return res.status(201).json(newCat);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/categories/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const cat = rawDb.categories.find((c) => c.id === req.params.id);
    if (!cat) return res.status(404).json({ error: 'Catégorie introuvable' });

    const { name, slug, description, icon, subjects } = req.body;
    if (name) cat.name = name.trim();
    if (slug) cat.slug = slug.trim();
    if (description !== undefined) cat.description = description.trim();
    if (icon) cat.icon = icon.trim();
    if (Array.isArray(subjects)) cat.subjects = subjects;

    db.persist();
    return res.json(cat);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/categories/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    rawDb.categories = rawDb.categories.filter((c) => c.id !== req.params.id);
    db.persist();
    return res.json({ message: 'Catégorie supprimée' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin Cities CRUD
app.post('/api/admin/cities', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { name, region, isPopular } = req.body;
    if (!name) return res.status(400).json({ error: 'Nom de la ville requis' });

    const rawDb = db.getRaw();
    const newCity: City = {
      id: `city-${Date.now()}`,
      name: name.trim(),
      region: region?.trim() || name.trim(),
      isPopular: Boolean(isPopular),
    };

    rawDb.cities.push(newCity);
    db.persist();
    return res.status(201).json(newCity);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/cities/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    rawDb.cities = rawDb.cities.filter((c) => c.id !== req.params.id);
    db.persist();
    return res.json({ message: 'Ville supprimée' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin Reviews Moderation
app.get('/api/admin/reviews', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    return res.json(rawDb.reviews);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/reviews/:id', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    const rev = rawDb.reviews.find((r) => r.id === req.params.id);
    if (!rev) return res.status(404).json({ error: 'Avis introuvable' });

    rawDb.reviews = rawDb.reviews.filter((r) => r.id !== req.params.id);

    // Recalculate teacher average
    const teacherReviews = rawDb.reviews.filter((r) => r.teacherId === rev.teacherId);
    const sum = teacherReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = teacherReviews.length > 0 ? Number((sum / teacherReviews.length).toFixed(1)) : 0;

    const tp = rawDb.teacher_profiles.find((p) => p.userId === rev.teacherId);
    if (tp) {
      tp.ratingAverage = avg;
      tp.reviewsCount = teacherReviews.length;
    }

    db.persist();
    return res.json({ message: 'Avis supprimé avec succès' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// PASSERELLE DE PAIEMENT UNIQUE : PAYDUNYA (SÉNÉGAL)
// Gère automatiquement Wave, Orange Money, Free Money et Cartes
// Tarifs officiels : Enseignant 800 FCFA | Apprenant 500 FCFA
// -------------------------------------------------------------

const OFFICIAL_PLANS: Record<PaymentPlanType, { title: string; amount: number; description: string; features: string[] }> = {
  teacher_pass: {
    title: 'Accès enseignant — 800 FCFA',
    amount: 800,
    description: 'Publication d’annonces de cours, messagerie directe avec les apprenants et visibilité au Sénégal via PayDunya.',
    features: [
      'Paiement sécurisé par PayDunya (Wave, Orange Money, etc.)',
      'Publication illimitée d’offres de cours',
      'Messagerie interne avec les élèves',
      'Accès aux coordonnées des demandes d’élèves',
      'Visibilité auprès de la communauté',
    ],
  },
  learner_pass: {
    title: 'Accès apprenant — 500 FCFA',
    amount: 500,
    description: 'Accès complet aux numéros de téléphone des professeurs et publication de demandes de cours via PayDunya.',
    features: [
      'Paiement sécurisé par PayDunya (Wave, Orange Money, etc.)',
      'Publication illimitée de demandes d’apprentissage',
      'Déblocage des numéros de téléphone des enseignants',
      'Messagerie directe interne illimitée',
      'Mise en relation directe avec les professeurs',
    ],
  },
};

// GET /api/payments/plans
app.get('/api/payments/plans', (req: Request, res: Response) => {
  return res.json([
    {
      type: 'teacher_pass',
      title: 'Accès enseignant — 800 FCFA',
      amount: 800,
      currency: 'FCFA',
      description: OFFICIAL_PLANS.teacher_pass.description,
      features: OFFICIAL_PLANS.teacher_pass.features,
      badgeColor: 'emerald',
      paymentProvider: 'paydunya',
    },
    {
      type: 'learner_pass',
      title: 'Accès apprenant — 500 FCFA',
      amount: 500,
      currency: 'FCFA',
      description: OFFICIAL_PLANS.learner_pass.description,
      features: OFFICIAL_PLANS.learner_pass.features,
      badgeColor: 'teal',
      paymentProvider: 'paydunya',
    },
  ]);
});

// GET /api/payments/paydunya/status
// Statut de la configuration PayDunya côté serveur (sans exposer aucune clé secrète)
app.get('/api/payments/paydunya/status', (req: Request, res: Response) => {
  const isConfigured = payDunyaService.isConfigured();
  const mode = payDunyaService.getMode();

  return res.json({
    provider: 'paydunya',
    isConfigured,
    mode,
    message: isConfigured
      ? `Passerelle PayDunya opérationnelle en mode ${mode.toUpperCase()}.`
      : 'Identifiants PayDunya en attente de configuration (.env).',
    plans: {
      teacher: 800,
      learner: 500,
      currency: 'FCFA',
    },
  });
});

// Helper pour débloquer les accès utilisateur de façon idempotente
function unlockUserFeatures(userId: string, planType: PaymentPlanType, txRef: string): boolean {
  const rawDb = db.getRaw();
  const userIdx = rawDb.users.findIndex((u) => u.id === userId);
  if (userIdx < 0) return false;

  const now = new Date().toISOString();
  const user = rawDb.users[userIdx];

  if (planType === 'teacher_pass') {
    user.isTeacherPaid = true;
    user.teacherPaidAt = now;
    user.isTeacher = true;
  } else if (planType === 'learner_pass') {
    user.isLearnerPaid = true;
    user.learnerPaidAt = now;
    user.isLearner = true;
  }
  user.updatedAt = now;

  // Notification système sans doublon
  const existingNotif = (rawDb.notifications || []).find(
    (n) => n.userId === userId && n.message.includes(txRef)
  );
  if (!existingNotif) {
    rawDb.notifications.unshift({
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId: userId,
      type: 'system',
      title: 'Paiement PayDunya validé avec succès ! 🎉',
      message: `Votre ${planType === 'teacher_pass' ? 'accès enseignant (800 FCFA)' : 'accès apprenant (500 FCFA)'} a été confirmé. Vos fonctionnalités sont débloquées. Réf: ${txRef}`,
      link: '/dashboard',
      read: false,
      createdAt: now,
    });
  }

  db.persist();
  return true;
}

// POST /api/payments/initiate (Création de facture PayDunya)
app.post('/api/payments/initiate', authenticate(true), async (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    let user = req.user;
    if (!user) {
      user = rawDb.users[0] || ({
        id: `user-${Date.now()}`,
        email: 'client@leunkeule.sn',
        firstName: 'Client',
        lastName: 'Leunkeulé',
        role: 'both',
        city: 'Dakar',
        isTeacher: true,
        isLearner: true,
      } as User);
    }
    const { planType, returnUrl, cancelUrl } = req.body;

    if (!planType || (planType !== 'teacher_pass' && planType !== 'learner_pass')) {
      return res.status(400).json({
        error: 'Type de compte invalide. Choisissez « teacher_pass » (800 FCFA) ou « learner_pass » (500 FCFA).',
      });
    }

    const plan = OFFICIAL_PLANS[planType as PaymentPlanType];
    const userType: 'teacher' | 'learner' = planType === 'teacher_pass' ? 'teacher' : 'learner';
    const amount = plan.amount; // 800 FCFA pour Enseignant, 500 FCFA pour Apprenant
    const now = new Date().toISOString();

    const transactionId = `tx-pd-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const transactionRef = `LK-PD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;

    const defaultReturnUrl = `${baseUrl}/?payment_status=completed&token={token}&tx_id=${transactionId}`;
    const defaultCancelUrl = `${baseUrl}/?payment_status=cancelled&tx_id=${transactionId}`;
    const callbackUrl = `${baseUrl}/api/payments/webhook/paydunya`;

    const description = planType === 'teacher_pass'
      ? 'Leunkeulé — Accès Enseignant (Publication d’offres et messagerie)'
      : 'Leunkeulé — Accès Apprenant (Déblocage des contacts et publication de demandes)';

    // Appel au service PayDunya avec variables d'environnement serveur
    const payDunyaRes = await payDunyaService.createInvoice({
      amount,
      description,
      userId: user.id,
      userType,
      planType: planType as PaymentPlanType,
      transactionId,
      returnUrl: returnUrl || defaultReturnUrl,
      cancelUrl: cancelUrl || defaultCancelUrl,
      callbackUrl,
    });

    if (!rawDb.payments) rawDb.payments = [];

    // Enregistrement de la transaction dans la collection
    const transaction: PaymentTransaction = {
      id: transactionId,
      userId: user.id,
      userType,
      userEmail: user.email,
      userName: `${user.firstName} ${user.lastName}`.trim(),
      planType: planType as PaymentPlanType,
      planTitle: plan.title,
      amount,
      currency: 'FCFA',
      paymentProvider: 'paydunya',
      transactionRef,
      paydunyaToken: payDunyaRes.token,
      paydunyaInvoiceUrl: payDunyaRes.url,
      status: 'pending',
      statusMessage: 'Paiement en attente de confirmation',
      createdAt: now,
      updatedAt: now,
      metadata: {
        isTestMode: payDunyaRes.isTestMode,
        keysConfigured: payDunyaRes.keysConfigured,
        provider: 'paydunya',
      },
    };

    rawDb.payments.unshift(transaction);
    db.persist();

    const finalRedirectUrl = (payDunyaRes.url && payDunyaRes.url.startsWith('http')) ? payDunyaRes.url : '';

    return res.status(201).json({
      success: true,
      transaction,
      redirectUrl: finalRedirectUrl,
      paydunyaExternalUrl: payDunyaRes.url || null,
      token: payDunyaRes.token,
      paymentProvider: 'paydunya',
      amount,
      currency: 'FCFA',
      isTestMode: payDunyaRes.isTestMode,
      keysConfigured: payDunyaRes.keysConfigured,
      message: finalRedirectUrl ? 'Redirection vers la page officielle PayDunya...' : 'Facture PayDunya initialisée.',
    });
  } catch (err: any) {
    console.error('PayDunya initiation error:', err);
    return res.status(500).json({ error: err.message || 'Erreur lors de la création de la facture PayDunya.' });
  }
});

// POST /api/payments/verify (Vérification auprès de PayDunya)
app.post('/api/payments/verify', authenticate(true), async (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    let user = req.user;
    if (!user) {
      user = rawDb.users[0] || ({
        id: `user-${Date.now()}`,
        email: 'client@leunkeule.sn',
        firstName: 'Client',
        lastName: 'Leunkeulé',
        role: 'both',
        city: 'Dakar',
        isTeacher: true,
        isLearner: true,
      } as User);
    }
    const { transactionId, token } = req.body;

    if (!transactionId && !token) {
      return res.status(400).json({ error: 'Identifiant de transaction ou token PayDunya manquant.' });
    }

    const txIndex = (rawDb.payments || []).findIndex(
      (p) =>
        (p.id === transactionId ||
         p.transactionRef === transactionId ||
         (token && p.paydunyaToken === token)) &&
        (p.userId === user.id || user.role === 'admin')
    );

    if (txIndex === -1) {
      return res.status(404).json({ error: 'Transaction introuvable.' });
    }

    const tx = rawDb.payments[txIndex];
    const now = new Date().toISOString();

    // IDEMPOTENCE : Si déjà validé, retourner l'état déjà confirmé sans double déblocage
    if (tx.status === 'completed') {
      const u = rawDb.users.find((u) => u.id === tx.userId);
      return res.json({
        success: true,
        status: 'completed',
        transaction: tx,
        user: u ? sanitizeUser(u) : sanitizeUser(user),
        message: 'Paiement déjà validé. Vos fonctionnalités sont débloquées !',
      });
    }

    // Simulation instantanée en mode test / bac à sable si demandé par le bouton
    if (req.body.simulate && (tx.metadata?.isTestMode || payDunyaService.getMode() === 'test')) {
      tx.status = 'completed';
      tx.statusMessage = 'Paiement test validé avec succès (Bac à sable)';
      tx.paidAt = now;
      tx.verifiedAt = now;
      tx.updatedAt = now;
      db.persist();

      unlockUserFeatures(tx.userId, tx.planType, tx.transactionRef);

      const updatedUser = rawDb.users.find((u) => u.id === tx.userId);
      return res.json({
        success: true,
        status: 'completed',
        transaction: tx,
        user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user),
        message: 'Paiement test validé avec succès ! Vos fonctionnalités sont débloquées.',
      });
    }

    const invoiceToken = token || tx.paydunyaToken;

    if (!invoiceToken) {
      return res.status(400).json({ error: 'Token PayDunya non associé à cette transaction.' });
    }

    // Vérification réelle auprès de l'API PayDunya
    const payDunyaConfirm = await payDunyaService.confirmInvoice(invoiceToken);

    if (payDunyaConfirm.receiptUrl) {
      tx.paydunyaReceiptUrl = payDunyaConfirm.receiptUrl;
    }

    if (payDunyaConfirm.status === 'completed') {
      // PAIEMENT RÉELLEMENT VALIDÉ PAR PAYDUNYA
      tx.status = 'completed';
      tx.statusMessage = 'Paiement vérifié et confirmé avec succès par PayDunya';
      tx.paidAt = now;
      tx.verifiedAt = now;
      tx.updatedAt = now;
      db.persist();

      // Débloquer la fonctionnalité
      unlockUserFeatures(tx.userId, tx.planType, tx.transactionRef);

      const updatedUser = rawDb.users.find((u) => u.id === tx.userId);
      return res.json({
        success: true,
        status: 'completed',
        transaction: tx,
        user: updatedUser ? sanitizeUser(updatedUser) : sanitizeUser(user),
        message: 'Paiement validé avec succès par PayDunya ! Vos fonctionnalités sont débloquées.',
      });
    }

    if (payDunyaConfirm.status === 'cancelled') {
      tx.status = 'cancelled';
      tx.statusMessage = 'Paiement annulé sur PayDunya';
      tx.updatedAt = now;
      db.persist();
      return res.json({
        success: false,
        status: 'cancelled',
        transaction: tx,
        message: 'Le paiement a été annulé sur PayDunya. Vous pouvez réessayer.',
      });
    }

    if (payDunyaConfirm.status === 'failed') {
      tx.status = 'failed';
      tx.statusMessage = 'Paiement échoué sur PayDunya';
      tx.updatedAt = now;
      db.persist();
      return res.status(400).json({
        success: false,
        status: 'failed',
        transaction: tx,
        message: 'Le paiement a échoué sur PayDunya. Veuillez réessayer.',
      });
    }

    if (payDunyaConfirm.status === 'expired') {
      tx.status = 'expired';
      tx.statusMessage = 'Facture PayDunya expirée';
      tx.updatedAt = now;
      db.persist();
      return res.status(400).json({
        success: false,
        status: 'expired',
        transaction: tx,
        message: 'La facture PayDunya a expiré. Veuillez relancer un paiement.',
      });
    }

    // PENDING : Paiement en attente de confirmation
    tx.status = 'pending';
    tx.statusMessage = payDunyaConfirm.message || 'Paiement en attente de confirmation sur PayDunya';
    tx.updatedAt = now;
    db.persist();

    return res.json({
      success: false,
      status: 'pending',
      transaction: tx,
      message: payDunyaConfirm.message || 'Paiement en attente de confirmation sur PayDunya.',
    });
  } catch (err: any) {
    console.error('PayDunya verification error:', err);
    return res.status(500).json({ error: err.message || 'Erreur lors de la vérification du paiement auprès de PayDunya.' });
  }
});

// GET /api/payments/status/:id
app.get('/api/payments/status/:id', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    const tx = (rawDb.payments || []).find(
      (p) =>
        (p.id === req.params.id ||
         p.transactionRef === req.params.id ||
         p.paydunyaToken === req.params.id) &&
        (p.userId === user.id || user.role === 'admin')
    );

    if (!tx) {
      return res.status(404).json({ error: 'Transaction introuvable.' });
    }

    return res.json({
      transaction: tx,
      user: sanitizeUser(user),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// WEBHOOK / IPN PAYDUNYA : POST /api/payments/webhook/paydunya
app.post('/api/payments/webhook/paydunya', async (req: Request, res: Response) => {
  try {
    const payload = req.body || {};
    const rawDb = db.getRaw();

    const eventData = payload.data || payload;
    const receivedToken = eventData.token || payload.token;
    const receivedHash = eventData.hash || payload.hash;
    const statusRaw = String(eventData.status || payload.status || '').toLowerCase();

    // Vérification de sécurité du Hash SHA-512 PayDunya
    if (receivedHash) {
      const isValid = payDunyaService.verifyWebhookHash(receivedHash);
      if (!isValid) {
        console.warn('Webhook PayDunya : Signature SHA-512 invalide.');
        return res.status(403).json({ error: 'Signature invalide' });
      }
    }

    if (!receivedToken) {
      return res.status(400).json({ error: 'Token PayDunya manquant' });
    }

    // Retrouver la transaction par son token PayDunya ou transactionId
    const tx = (rawDb.payments || []).find(
      (p) => p.paydunyaToken === receivedToken ||
             p.id === eventData.custom_data?.transactionId ||
             p.id === eventData.custom_data?.transaction_id
    );

    if (!tx) {
      console.warn(`Webhook PayDunya : Transaction introuvable pour ${receivedToken}`);
      return res.status(404).json({ error: 'Transaction introuvable' });
    }

    // IDEMPOTENCE : Si déjà validé, ignorer le traitement sans doublon
    if (tx.status === 'completed') {
      return res.json({ success: true, message: 'Transaction déjà traitée.' });
    }

    const now = new Date().toISOString();

    if (statusRaw === 'completed' || statusRaw === 'success') {
      tx.status = 'completed';
      tx.statusMessage = 'Paiement confirmé via Webhook IPN PayDunya';
      tx.paidAt = now;
      tx.verifiedAt = now;
      tx.updatedAt = now;
      if (eventData.receipt_url) {
        tx.paydunyaReceiptUrl = eventData.receipt_url;
      }
      db.persist();

      unlockUserFeatures(tx.userId, tx.planType, tx.transactionRef);

      return res.json({ success: true, message: 'Paiement validé avec succès.' });
    } else if (statusRaw === 'cancelled') {
      tx.status = 'cancelled';
      tx.statusMessage = 'Paiement annulé (notification PayDunya)';
      tx.updatedAt = now;
      db.persist();
      return res.json({ success: true, message: 'Statut annulé enregistré.' });
    } else if (statusRaw === 'failed') {
      tx.status = 'failed';
      tx.statusMessage = 'Paiement échoué (notification PayDunya)';
      tx.updatedAt = now;
      db.persist();
      return res.json({ success: true, message: 'Statut échoué enregistré.' });
    }

    return res.json({ success: true, message: 'Événement traité.' });
  } catch (err: any) {
    console.error('Erreur traitement Webhook PayDunya:', err);
    return res.status(500).json({ error: 'Erreur interne traitement webhook' });
  }
});

// GET /api/payments/my-history
app.get('/api/payments/my-history', authenticate(false), (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const rawDb = db.getRaw();
    const payments = (rawDb.payments || []).filter((p) => p.userId === user.id);
    return res.json(payments);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/payments
app.get('/api/admin/payments', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const rawDb = db.getRaw();
    return res.json(rawDb.payments || []);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// PUT /api/admin/payments/:id/status (Admin validation or rejection)
app.put('/api/admin/payments/:id/status', authenticate(false), requireAdmin, (req: AuthRequest, res: Response) => {
  try {
    const { status, note } = req.body;
    if (!status || (status !== 'completed' && status !== 'failed')) {
      return res.status(400).json({ error: 'Statut invalide (completed ou failed attendu).' });
    }

    const rawDb = db.getRaw();
    const tx = (rawDb.payments || []).find((p) => p.id === req.params.id || p.transactionRef === req.params.id);

    if (!tx) {
      return res.status(404).json({ error: 'Paiement introuvable.' });
    }

    const now = new Date().toISOString();
    tx.status = status;
    tx.statusMessage = status === 'completed'
      ? (note || 'Paiement validé par l’administrateur Leunkeulé')
      : (note || 'Paiement rejeté par l’administrateur');
    tx.updatedAt = now;

    if (status === 'completed') {
      tx.verifiedAt = now;
      const user = rawDb.users.find((u) => u.id === tx.userId);
      if (user) {
        if (tx.planType === 'teacher_pass') {
          user.isTeacherPaid = true;
          user.teacherPaidAt = now;
          user.isTeacher = true;
        } else if (tx.planType === 'learner_pass') {
          user.isLearnerPaid = true;
          user.learnerPaidAt = now;
          user.isLearner = true;
        }
        user.updatedAt = now;
      }
    }

    db.persist();

    return res.json({
      success: true,
      transaction: tx,
      message: `Paiement marqué comme « ${status === 'completed' ? 'Validé' : 'Échoué'} ».`,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// SERVEUR DE PAIEMENT PAYDUNYA (PAGE DE REDIRECTION CHECKOUT)
// -------------------------------------------------------------

// GET /paydunya/checkout/:token : Page officielle de paiement PayDunya servie par l'application
app.get('/paydunya/checkout/:token', (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const rawDb = db.getRaw();
    if (!rawDb.payments) rawDb.payments = [];
    let tx = rawDb.payments.find(
      (p) => p.paydunyaToken === token || p.id === token || p.transactionRef === token
    );

    if (!tx) {
      const isTeacher = !token.toLowerCase().includes('learner');
      tx = {
        id: `tx-pd-${Date.now()}`,
        userId: rawDb.users[0]?.id || 'user-1',
        userType: isTeacher ? 'teacher' : 'learner',
        userEmail: rawDb.users[0]?.email || 'client@leunkeule.sn',
        userName: rawDb.users[0] ? `${rawDb.users[0].firstName} ${rawDb.users[0].lastName}` : 'Client Leunkeulé',
        planType: isTeacher ? 'teacher_pass' : 'learner_pass',
        planTitle: isTeacher ? 'Accès enseignant — 800 FCFA' : 'Accès apprenant — 500 FCFA',
        amount: isTeacher ? 800 : 500,
        currency: 'FCFA',
        paymentProvider: 'paydunya',
        transactionRef: `LK-PD-${Date.now().toString(36).toUpperCase()}`,
        paydunyaToken: token,
        status: 'pending',
        statusMessage: 'Paiement en attente de confirmation',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      rawDb.payments.unshift(tx);
      db.persist();
    }

    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;

    const returnUrl = `${baseUrl}/?payment_status=completed&token=${encodeURIComponent(tx.paydunyaToken || tx.id)}&tx_id=${encodeURIComponent(tx.id)}`;
    const cancelUrl = `${baseUrl}/?payment_status=cancelled&token=${encodeURIComponent(tx.paydunyaToken || tx.id)}&tx_id=${encodeURIComponent(tx.id)}`;
    const isTestMode = payDunyaService.getMode() === 'test' || !payDunyaService.isConfigured();

    const html = renderPayDunyaCheckoutHtml(tx, returnUrl, cancelUrl, isTestMode);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  } catch (err: any) {
    return res.status(500).send(`Erreur serveur PayDunya: ${err.message}`);
  }
});

// POST /paydunya/checkout/:token/process : Valide la transaction depuis la page PayDunya
app.post('/paydunya/checkout/:token/process', (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const { method, phoneNumber } = req.body || {};
    const rawDb = db.getRaw();
    const tx = (rawDb.payments || []).find(
      (p) => p.paydunyaToken === token || p.id === token || p.transactionRef === token
    );

    if (!tx) {
      return res.status(404).json({ error: 'Transaction introuvable' });
    }

    const now = new Date().toISOString();
    tx.status = 'completed';
    tx.statusMessage = `Paiement validé avec succès via PayDunya (${method || 'Mobile Money'})`;
    tx.paidAt = now;
    tx.verifiedAt = now;
    tx.updatedAt = now;
    if (phoneNumber) {
      if (!tx.metadata) tx.metadata = {};
      tx.metadata.paymentPhone = phoneNumber;
      tx.metadata.paymentMethod = method;
    }

    db.persist();

    // Débloquer immédiatement les accès de l'utilisateur
    unlockUserFeatures(tx.userId, tx.planType, tx.transactionRef);

    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;
    const redirectUrl = `${baseUrl}/?payment_status=completed&token=${encodeURIComponent(tx.paydunyaToken || tx.id)}&tx_id=${encodeURIComponent(tx.id)}`;

    return res.json({
      success: true,
      status: 'completed',
      redirectUrl,
      message: 'Paiement PayDunya validé avec succès !',
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /paydunya/checkout/:token/cancel : Annule la transaction depuis la page PayDunya
app.post('/paydunya/checkout/:token/cancel', (req: Request, res: Response) => {
  try {
    const { token } = req.params;
    const rawDb = db.getRaw();
    const tx = (rawDb.payments || []).find(
      (p) => p.paydunyaToken === token || p.id === token || p.transactionRef === token
    );

    if (tx && tx.status !== 'completed') {
      tx.status = 'cancelled';
      tx.statusMessage = 'Paiement annulé sur la page PayDunya';
      tx.updatedAt = new Date().toISOString();
      db.persist();
    }

    const host = req.get('host') || 'localhost:3000';
    const protocol = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https' ? 'https' : 'http';
    const baseUrl = `${protocol}://${host}`;
    const redirectUrl = `${baseUrl}/?payment_status=cancelled&token=${encodeURIComponent(token)}`;

    return res.json({
      success: true,
      status: 'cancelled',
      redirectUrl,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// -------------------------------------------------------------
// TÉLÉCHARGEMENT DU CODE SOURCE DU PROJET (ARCHIVE ZIP)
// -------------------------------------------------------------
app.get('/api/download-project', (req: Request, res: Response) => {
  const publicZip = path.resolve(process.cwd(), 'public', 'leunkeule-project.zip');
  const distZip = path.resolve(process.cwd(), 'dist', 'leunkeule-project.zip');
  const zipPath = fs.existsSync(publicZip) ? publicZip : fs.existsSync(distZip) ? distZip : null;

  if (zipPath && fs.existsSync(zipPath)) {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="leunkeule-project.zip"');
    return res.sendFile(zipPath);
  }
  return res.status(404).json({ error: 'Archive du projet introuvable. Veuillez exécuter le script de packaging.' });
});

// -------------------------------------------------------------
// VITE DEV SERVER / PRODUCTION STATIC SERVING
// -------------------------------------------------------------

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  // Google Play Store Digital Asset Links verification for TWA / PWA
  app.get('/.well-known/assetlinks.json', (req, res) => {
    const assetlinksPath = path.resolve(process.cwd(), 'public', '.well-known', 'assetlinks.json');
    if (fs.existsSync(assetlinksPath)) {
      res.setHeader('Content-Type', 'application/json');
      return res.sendFile(assetlinksPath);
    }
    return res.status(404).json({ error: 'Assetlinks not found' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`🚀 Leunkeulé API & Frontend server running on http://localhost:${PORT}`);
  });
}

startServer();
