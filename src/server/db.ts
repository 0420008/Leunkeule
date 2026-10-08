import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import {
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
} from '../types/index.ts';

export interface DatabaseSchema {
  users: User[];
  teacher_profiles: TeacherProfile[];
  teaching_offers: TeachingOffer[];
  learner_requests: LearnerRequest[];
  categories: Category[];
  cities: City[];
  conversations: Conversation[];
  messages: Message[];
  favorites: Favorite[];
  reviews: Review[];
  reports: Report[];
  notifications: NotificationItem[];
  payments: PaymentTransaction[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'database.json');

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.ensureDataDir();
    this.data = this.loadData();
  }

  private ensureDataDir() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  }

  private loadData(): DatabaseSchema {
    if (fs.existsSync(DB_PATH)) {
      try {
        const fileContent = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed: DatabaseSchema = JSON.parse(fileContent);
        if (!parsed.payments) parsed.payments = [];
        return parsed;
      } catch (err) {
        console.error('Failed to parse database file, re-initializing seed data', err);
      }
    }

    const initial = this.getInitialSeedData();
    this.saveData(initial);
    return initial;
  }

  private saveData(dataToSave?: DatabaseSchema) {
    try {
      this.ensureDataDir();
      const content = JSON.stringify(dataToSave || this.data, null, 2);
      fs.writeFileSync(DB_PATH, content, 'utf-8');
    } catch (err) {
      console.error('Failed to save database file:', err);
    }
  }

  public getRaw(): DatabaseSchema {
    return this.data;
  }

  public persist() {
    this.saveData();
  }

  // Initial Seed Data with Senegalese cultural context
  private getInitialSeedData(): DatabaseSchema {
    const salt = bcrypt.genSaltSync(10);
    const defaultPassword = bcrypt.hashSync('pass123', salt);
    const adminPassword = bcrypt.hashSync('admin123', salt);

    const now = new Date().toISOString();
    const oneDayAgo = new Date(Date.now() - 86400000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

    const categories: Category[] = [
      {
        id: 'cat-religieux',
        name: 'Religieux',
        slug: 'religieux',
        description: 'Apprentissage du Noble Coran, Tajwid, Fiqh, Arabe religieux et Hadiths.',
        icon: 'BookOpen',
        subjects: ['Coran', 'Tajwid', 'Arabe', 'Hadith', 'Fiqh'],
      },
      {
        id: 'cat-langues',
        name: 'Langues',
        slug: 'langues',
        description: 'Perfectionnement et initiation en langues locales et internationales.',
        icon: 'Languages',
        subjects: ['Français', 'Anglais', 'Wolof', 'Espagnol', 'Arabe'],
      },
      {
        id: 'cat-scolaire',
        name: 'Scolaire',
        slug: 'scolaire',
        description: 'Soutien scolaire primaire, collège, lycée (BFEM, BAC) et supérieur.',
        icon: 'GraduationCap',
        subjects: ['Mathématiques', 'Physique', 'Chimie', 'Français', 'Histoire-Géographie', 'Philosophie'],
      },
      {
        id: 'cat-informatique',
        name: 'Informatique & Digital',
        slug: 'informatique',
        description: 'Bureautique, programmation, data, bureautique pro et intelligence artificielle.',
        icon: 'Code',
        subjects: ['Informatique', 'Excel', 'Word', 'PowerPoint', 'Programmation', 'Intelligence artificielle'],
      },
      {
        id: 'cat-professionnel',
        name: 'Professionnel & Entrepreneuriat',
        slug: 'professionnel',
        description: 'Compétences métiers, gestion, marketing, comptabilité et création de business.',
        icon: 'Briefcase',
        subjects: ['Marketing', 'Design', 'Communication', 'Comptabilité', 'Entrepreneuriat'],
      },
    ];

    const cities: City[] = [
      { id: 'city-dakar', name: 'Dakar', region: 'Dakar', isPopular: true },
      { id: 'city-thies', name: 'Thiès', region: 'Thiès', isPopular: true },
      { id: 'city-saint-louis', name: 'Saint-Louis', region: 'Saint-Louis', isPopular: true },
      { id: 'city-touba', name: 'Touba', region: 'Diourbel', isPopular: true },
      { id: 'city-kaolack', name: 'Kaolack', region: 'Kaolack', isPopular: true },
      { id: 'city-ziguinchor', name: 'Ziguinchor', region: 'Ziguinchor', isPopular: true },
      { id: 'city-diourbel', name: 'Diourbel', region: 'Diourbel', isPopular: false },
      { id: 'city-louga', name: 'Louga', region: 'Louga', isPopular: false },
      { id: 'city-mbour', name: 'Mbour', region: 'Thiès', isPopular: true },
      { id: 'city-rufisque', name: 'Rufisque', region: 'Dakar', isPopular: true },
      { id: 'city-kolda', name: 'Kolda', region: 'Kolda', isPopular: false },
      { id: 'city-tambacounda', name: 'Tambacounda', region: 'Tambacounda', isPopular: false },
    ];

    const users: User[] = [
      {
        id: 'user-admin',
        email: 'admin@talentedu.sn',
        passwordHash: adminPassword,
        role: 'admin',
        firstName: 'Alioune',
        lastName: 'Gueye',
        phone: '+221 77 123 45 67',
        city: 'Dakar',
        district: 'Plateau',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
        bio: 'Administrateur Leunkeulé. En charge de la sécurité, modération et qualité des cours au Sénégal.',
        languages: ['Français', 'Wolof', 'Anglais'],
        isTeacher: true,
        isLearner: true,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-teacher-moussa',
        email: 'moussa.diallo@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'teacher',
        firstName: 'Moussa',
        lastName: 'Diallo',
        phone: '+221 78 234 56 78',
        city: 'Touba',
        district: 'Darou Marnane',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
        bio: 'Oustaz diplômé d’études islamiques et arabes. Mémorisation du Saint Coran (Hafiz) et enseignement du Tajwid depuis plus de 8 ans.',
        languages: ['Wolof', 'Arabe', 'Français'],
        isTeacher: true,
        isLearner: false,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-teacher-fatou',
        email: 'fatou.fall@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'both',
        firstName: 'Fatou',
        lastName: 'Fall',
        phone: '+221 77 345 67 89',
        city: 'Dakar',
        district: 'Almadies',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
        bio: 'Professeure d’anglais certifiée CELTA et formatrice TOEFL / IELTS. Spécialisée en conversation pour professionnels et étudiants.',
        languages: ['Français', 'Anglais', 'Wolof'],
        isTeacher: true,
        isLearner: true,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-teacher-amadou',
        email: 'amadou.ba@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'teacher',
        firstName: 'Amadou',
        lastName: 'Bâ',
        phone: '+221 76 456 78 90',
        city: 'Thiès',
        district: 'Cité Lamy',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
        bio: 'Consultant & formateur certifié Microsoft Office Specialist (Excel, Power BI, Modélisation financière). 7 ans d’expérience.',
        languages: ['Français', 'Wolof'],
        isTeacher: true,
        isLearner: false,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-teacher-aissatou',
        email: 'aissatou.sow@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'teacher',
        firstName: 'Aïssatou',
        lastName: 'Sow',
        phone: '+221 77 567 89 01',
        city: 'Saint-Louis',
        district: 'Sor',
        avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
        bio: 'Docteure en Mathématiques Appliquées, ancienne enseignante de lycée d’excellence. Préparation intensive au BAC S1, S2 et concours.',
        languages: ['Français', 'Pulaar', 'Wolof'],
        isTeacher: true,
        isLearner: false,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-teacher-cheikh',
        email: 'cheikh.ndoye@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'both',
        firstName: 'Cheikh',
        lastName: 'Ndoye',
        phone: '+221 77 678 90 12',
        city: 'Dakar',
        district: 'Mermoz',
        avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=150&auto=format&fit=crop&q=80',
        bio: 'Ingénieur logiciel full-stack. Formateur en développement web moderne (JavaScript, React, Node.js, Python).',
        languages: ['Français', 'Anglais', 'Wolof'],
        isTeacher: true,
        isLearner: true,
        status: 'active',
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'user-learner-mariama',
        email: 'mariama.diop@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'learner',
        firstName: 'Mariama',
        lastName: 'Diop',
        phone: '+221 78 789 01 23',
        city: 'Dakar',
        district: 'Ouakam',
        avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&auto=format&fit=crop&q=80',
        bio: 'Responsable commerciale souhaitant perfectionner son anglais professionnel pour développer ses partenariats à l’international.',
        languages: ['Français', 'Wolof'],
        isTeacher: false,
        isLearner: true,
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'user-learner-ibrahima',
        email: 'ibrahima.sarr@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'learner',
        firstName: 'Ibrahima',
        lastName: 'Sarr',
        phone: '+221 76 890 12 34',
        city: 'Touba',
        district: 'Gouye Mbinde',
        avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        bio: 'Père de famille à la recherche d’un maître Coran pour cours à domicile pour mes deux enfants de 9 et 12 ans.',
        languages: ['Wolof', 'Français'],
        isTeacher: false,
        isLearner: true,
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'user-learner-modou',
        email: 'modou.seck@talentedu.sn',
        passwordHash: defaultPassword,
        role: 'learner',
        firstName: 'Modou',
        lastName: 'Seck',
        phone: '+221 77 901 23 45',
        city: 'Thiès',
        district: 'Grand Thiès',
        avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
        bio: 'Élève en classe de Terminale S2, motivé pour réussir le BAC avec mention en renforçant les Maths et la Physique-Chimie.',
        languages: ['Français', 'Wolof'],
        isTeacher: false,
        isLearner: true,
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
    ];

    const teacherProfiles: TeacherProfile[] = [
      {
        id: 'tp-moussa',
        userId: 'user-teacher-moussa',
        presentation: 'Oustaz Moussa Diallo — Enseignement bienveillant et rigoureux du Coran et des règles de Tajwid.',
        subjects: ['Coran', 'Tajwid', 'Arabe'],
        levels: ['Débutant', 'Intermédiaire', 'Enfants', 'Adultes'],
        experienceYears: 8,
        diplomas: 'Diplôme Supérieur d’Études Islamiques et Langue Arabe (Université Al-Azhar / Touba)',
        certifications: 'Ijaza en récitation du Coran selon la riwaya de Warsh an Nafi',
        languages: ['Wolof', 'Arabe', 'Français'],
        city: 'Touba',
        inPerson: true,
        online: true,
        hourlyRate: 4000,
        availability: 'Tous les soirs de 17h à 21h, et les samedis et dimanches matins',
        detailedDescription: 'J’accompagne petits et grands dans l’apprentissage du Noble Coran avec la méthode Nourania pour bien articuler les lettres, puis les règles fondamentales du Tajwid. Cours personnalisés selon le rythme de chaque apprenant.',
        ratingAverage: 5.0,
        reviewsCount: 4,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'tp-fatou',
        userId: 'user-teacher-fatou',
        presentation: 'Fatou Fall — Formatrice d’anglais d’affaires & préparation aux examens internationaux.',
        subjects: ['Anglais'],
        levels: ['Débutant (A1)', 'Intermédiaire (B1-B2)', 'Avancé (C1)', 'Professionnel'],
        experienceYears: 6,
        diplomas: 'Master 2 en Études Anglophones (UCAD) & Certification CELTA Cambridge',
        certifications: 'IELTS Band 8.5 Certified, TOEFL Specialist',
        languages: ['Français', 'Anglais', 'Wolof'],
        city: 'Dakar',
        inPerson: true,
        online: true,
        hourlyRate: 6500,
        availability: 'En semaine de 18h à 21h, samedi toute la journée',
        detailedDescription: 'Apprenez à parler anglais avec aisance et confiance ! Méthode interactive basée sur des situations réelles de travail ou de voyage. Préparation intensive au TOEFL, IELTS et entretiens d’embauche.',
        ratingAverage: 4.9,
        reviewsCount: 7,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'tp-amadou',
        userId: 'user-teacher-amadou',
        presentation: 'Amadou Bâ — Formateur certifié Excel & Outils de productivité.',
        subjects: ['Excel', 'Word', 'Informatique'],
        levels: ['Tous niveaux', 'Débutant', 'Avancé', 'Professionnels & Étudiants'],
        experienceYears: 7,
        diplomas: 'Licence en Informatique de Gestion (Thiès)',
        certifications: 'Microsoft Certified: Excel Expert (Office 365)',
        languages: ['Français', 'Wolof'],
        city: 'Thiès',
        inPerson: true,
        online: true,
        hourlyRate: 5000,
        availability: 'Week-ends et cours du soir en ligne',
        detailedDescription: 'Automatisez vos calculs, créez des tableaux de bord dynamiques (TCD, formules RECHERCHEX, SI, INDEX/EQUIV) et gagnez du temps précieux dans votre travail quotidien.',
        ratingAverage: 4.8,
        reviewsCount: 5,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'tp-aissatou',
        userId: 'user-teacher-aissatou',
        presentation: 'Dr. Aïssatou Sow — Professeur de Mathématiques & Physique pour Lycée et Supérieur.',
        subjects: ['Mathématiques', 'Physique'],
        levels: ['Collège (3ème/BFEM)', 'Lycée (Seconde, Première, Terminale S1/S2)', 'Classes Préparatoires'],
        experienceYears: 10,
        diplomas: 'Doctorat en Sciences Mathématiques (UGB Saint-Louis)',
        certifications: 'Agrégation de Mathématiques',
        languages: ['Français', 'Pulaar', 'Wolof'],
        city: 'Saint-Louis',
        inPerson: true,
        online: true,
        hourlyRate: 5000,
        availability: 'Mercredis après-midi, samedis et dimanches',
        detailedDescription: 'Pédagogie structurée axée sur la compréhension en profondeur des théorèmes et la résolution d’exercices types BAC. Taux de réussite de 98% chez mes apprenants ces 5 dernières années.',
        ratingAverage: 5.0,
        reviewsCount: 6,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'tp-cheikh',
        userId: 'user-teacher-cheikh',
        presentation: 'Cheikh Ndoye — Mentor & Développeur Full-Stack Web / Mobile.',
        subjects: ['Programmation', 'Informatique', 'Intelligence artificielle'],
        levels: ['Débutant', 'Reconversion', 'Intermédiaire'],
        experienceYears: 5,
        diplomas: 'Diplôme d’Ingénieur en Génie Logiciel (ESP Dakar)',
        certifications: 'AWS Certified Cloud Practitioner, React Senior Specialist',
        languages: ['Français', 'Anglais', 'Wolof'],
        city: 'Dakar',
        inPerson: true,
        online: true,
        hourlyRate: 7000,
        availability: 'Samedis et soirs en semaine',
        detailedDescription: 'Construisez de vraies applications web du monde réel ! Apprentissage progressif : HTML, CSS Tailwind, JavaScript moderne, React, APIs REST et bases de données.',
        ratingAverage: 4.9,
        reviewsCount: 3,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
    ];

    const teachingOffers: TeachingOffer[] = [
      {
        id: 'offer-coran-touba',
        userId: 'user-teacher-moussa',
        title: 'Cours de Coran & règles de Tajwid à domicile ou en ligne',
        categoryId: 'cat-religieux',
        subject: 'Coran',
        level: 'Tous niveaux (Enfants & Adultes)',
        description: 'Apprentissage pas à pas de la lecture du Saint Coran avec la méthode Nourania. Correction minutieuse de la prononciation (Makharij al-Huruf) et règles de Tajwid. Séances adaptées aux enfants comme aux adultes.',
        city: 'Touba',
        mode: 'both',
        hourlyRate: 4000,
        availability: 'En semaine après 17h, week-ends le matin',
        languages: ['Wolof', 'Arabe', 'Français'],
        experience: '8 ans d’enseignement en Daara moderne et cours particuliers',
        status: 'active',
        viewsCount: 142,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'offer-anglais-dakar',
        userId: 'user-teacher-fatou',
        title: 'Anglais Général & Professionnel : Prise de parole & Préparation TOEFL/IELTS',
        categoryId: 'cat-langues',
        subject: 'Anglais',
        level: 'Débutant à Avancé',
        description: 'Débloquez votre expression orale ! Cours dynamiques axés sur la pratique, le vocabulaire du travail, la fluidité et la réduction de l’accent. Sessions individuelles en présentiel à Dakar ou via Google Meet.',
        city: 'Dakar',
        mode: 'both',
        hourlyRate: 6500,
        availability: 'Soirées en semaine et le samedi',
        languages: ['Français', 'Anglais', 'Wolof'],
        experience: '6 ans d’expérience avec des professionnels et candidats aux bourses',
        status: 'active',
        viewsCount: 285,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'offer-excel-thies',
        userId: 'user-teacher-amadou',
        title: 'Formation Pratique Excel : De Zéro à Tableaux de Bord de Gestion',
        categoryId: 'cat-informatique',
        subject: 'Excel',
        level: 'Tous niveaux',
        description: 'Maîtrisez le tableur numéro 1 en entreprise ! Formules indispensables (RECHERCHEX, SI, SOMME.SI.ENS), Tableaux croisés dynamiques, graphiques percutants et nettoyage de données. Cas pratiques réels fournis.',
        city: 'Thiès',
        mode: 'both',
        hourlyRate: 5000,
        availability: 'Week-ends et soirs en visio',
        languages: ['Français', 'Wolof'],
        experience: '7 ans de formation en entreprise et universités',
        status: 'active',
        viewsCount: 198,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'offer-maths-saint-louis',
        userId: 'user-teacher-aissatou',
        title: 'Soutien d’Excellence en Mathématiques & Physique (Terminale S1/S2 & BAC)',
        categoryId: 'cat-scolaire',
        subject: 'Mathématiques',
        level: 'Lycée (Terminale S1, S2)',
        description: 'Préparez votre baccalauréat avec sérénité ! Analyse, probabilités, géométrie dans l’espace, mécanique et chimie. Fiches synthétiques d’exercices corrigés et méthodologie rigoureuse pour décrocher une mention.',
        city: 'Saint-Louis',
        mode: 'both',
        hourlyRate: 5000,
        availability: 'Mercredi, samedi et dimanche',
        languages: ['Français', 'Wolof'],
        experience: '10 ans en lycée d’excellence et classes préparatoires',
        status: 'active',
        viewsCount: 310,
        createdAt: twoDaysAgo,
        updatedAt: now,
      },
      {
        id: 'offer-web-dakar',
        userId: 'user-teacher-cheikh',
        title: 'Apprenez à coder des sites et applications web modernes (React & Node.js)',
        categoryId: 'cat-informatique',
        subject: 'Programmation',
        level: 'Débutant & Reconversion',
        description: 'Formation pratique orientée projet. Vous créerez vos propres sites web interactifs en apprenant JavaScript, React, Tailwind CSS et les bases des serveurs web. Idéal pour débuter dans la tech.',
        city: 'Dakar',
        mode: 'both',
        hourlyRate: 7000,
        availability: 'Samedis et dimanches',
        languages: ['Français', 'Anglais'],
        experience: '5 ans en tant que développeur full-stack tech lead',
        status: 'active',
        viewsCount: 175,
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'offer-arabe-thies',
        userId: 'user-teacher-moussa',
        title: 'Initiation et Perfectionnement en Langue Arabe (Écrit et Parlé)',
        categoryId: 'cat-langues',
        subject: 'Arabe',
        level: 'Débutant & Intermédiaire',
        description: 'Cours d’arabe classique pour adultes et jeunes : grammaire simplifiée (Nahw), vocabulaire usuel, conjugaison et lecture fluide de textes arabes.',
        city: 'Thiès',
        mode: 'online',
        hourlyRate: 3500,
        availability: 'Mardis et jeudis à 18h',
        languages: ['Wolof', 'Arabe', 'Français'],
        experience: '8 ans d’enseignement de la langue arabe',
        status: 'active',
        viewsCount: 92,
        createdAt: oneDayAgo,
        updatedAt: now,
      },
    ];

    const learnerRequests: LearnerRequest[] = [
      {
        id: 'req-anglais-dakar',
        userId: 'user-learner-mariama',
        title: 'Je cherche un professeur d’anglais pour améliorer mon niveau à Dakar',
        categoryId: 'cat-langues',
        subject: 'Anglais',
        level: 'Intermédiaire',
        description: 'Je souhaite travailler mon anglais parlé pour des réunions professionnelles avec des partenaires anglophones. Recherche quelqu’un de très dynamique avec qui pratiquer la conversation 2 heures par semaine.',
        city: 'Dakar',
        budget: 6000,
        mode: 'both',
        availability: 'En semaine à partir de 18h30 ou le samedi matin',
        languages: ['Français', 'Anglais'],
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'req-coran-touba',
        userId: 'user-learner-ibrahima',
        title: 'Recherche enseignant du Coran à domicile pour deux enfants (9 et 12 ans)',
        categoryId: 'cat-religieux',
        subject: 'Coran',
        level: 'Débutant',
        description: 'Nous cherchons un maître Coran bienveillant et assidu pour enseigner les bases de la récitation et la mémorisation des petites sourates à domicile à Touba (quartier Gouye Mbinde).',
        city: 'Touba',
        budget: 4000,
        mode: 'in_person',
        availability: 'Mercredi après-midi et week-end',
        languages: ['Wolof'],
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'req-maths-thies',
        userId: 'user-learner-modou',
        title: 'Recherche tuteur en Mathématiques et Physique pour Terminale S2 à Thiès',
        categoryId: 'cat-scolaire',
        subject: 'Mathématiques',
        level: 'Terminale S2',
        description: 'Je prépare mon BAC S2 et j’ai des difficultés sur les intégrales, les fonctions logarithmes et les séries d’exercices de physique. Recherche cours de soutien intensif hebdomadaire.',
        city: 'Thiès',
        budget: 4500,
        mode: 'both',
        availability: 'Samedi après-midi et dimanche',
        languages: ['Français', 'Wolof'],
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
      {
        id: 'req-excel-dakar',
        userId: 'user-learner-mariama',
        title: 'Recherche formateur Excel pour gestion de stock et petites factures',
        categoryId: 'cat-informatique',
        subject: 'Excel',
        level: 'Débutant',
        description: 'Je gère une petite activité commerciale et j’ai besoin d’apprendre à créer des tableaux de suivi automatisés avec calcul automatique des marges et alertes de stock.',
        city: 'Dakar',
        budget: 5000,
        mode: 'both',
        availability: 'Dimanche ou cours en soirée',
        languages: ['Français', 'Wolof'],
        status: 'active',
        createdAt: oneDayAgo,
        updatedAt: now,
      },
    ];

    const reviews: Review[] = [
      {
        id: 'rev-1',
        teacherId: 'user-teacher-moussa',
        authorId: 'user-learner-ibrahima',
        authorName: 'Ibrahima Sarr',
        authorAvatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&auto=format&fit=crop&q=80',
        rating: 5,
        comment: 'Macha’Allah, Oustaz Moussa est d’une patience remarquable avec les enfants. En seulement quelques semaines, leur récitation s’est grandement améliorée.',
        createdAt: oneDayAgo,
      },
      {
        id: 'rev-2',
        teacherId: 'user-teacher-fatou',
        authorId: 'user-learner-mariama',
        authorName: 'Mariama Diop',
        authorAvatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&auto=format&fit=crop&q=80',
        rating: 5,
        comment: 'Fatou est exceptionnelle ! Très pédagogue, ses cours d’anglais sont vivants et m’ont permis d’animer ma première réunion en anglais sans panique.',
        createdAt: oneDayAgo,
      },
      {
        id: 'rev-3',
        teacherId: 'user-teacher-amadou',
        authorId: 'user-learner-modou',
        authorName: 'Modou Seck',
        authorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
        rating: 5,
        comment: 'Très bonne formation Excel. Les explications sont claires et les exercices correspondent exactement à ce dont on a besoin en entreprise.',
        createdAt: twoDaysAgo,
      },
      {
        id: 'rev-4',
        teacherId: 'user-teacher-aissatou',
        authorId: 'user-learner-modou',
        authorName: 'Modou Seck',
        authorAvatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
        rating: 5,
        comment: 'Le Dr. Sow m’a débloqué sur la géométrie dans l’espace et les intégrales. Ses fiches récapitulatives sont de véritables pépites pour le BAC.',
        createdAt: oneDayAgo,
      },
    ];

    const conversations: Conversation[] = [
      {
        id: 'conv-1',
        participant1Id: 'user-learner-mariama',
        participant2Id: 'user-teacher-fatou',
        offerId: 'offer-anglais-dakar',
        offerTitle: 'Anglais Général & Professionnel',
        lastMessageText: 'Parfait, nous pouvons commencer ce samedi à 10h pour le premier cours d’évaluation.',
        lastMessageAt: oneDayAgo,
        createdAt: twoDaysAgo,
      },
      {
        id: 'conv-2',
        participant1Id: 'user-learner-ibrahima',
        participant2Id: 'user-teacher-moussa',
        offerId: 'offer-coran-touba',
        offerTitle: 'Cours de Coran & règles de Tajwid',
        lastMessageText: 'Wa alaykoum salam Oustaz, seriez-vous disponible pour passer à la maison ce mercredi ?',
        lastMessageAt: oneDayAgo,
        createdAt: twoDaysAgo,
      },
    ];

    const messages: Message[] = [
      {
        id: 'msg-1',
        conversationId: 'conv-1',
        senderId: 'user-learner-mariama',
        receiverId: 'user-teacher-fatou',
        content: 'Bonjour Madame Fall, j’ai vu votre annonce pour les cours d’anglais à Dakar. Êtes-vous disponible les samedis matins ?',
        read: true,
        createdAt: twoDaysAgo,
      },
      {
        id: 'msg-2',
        conversationId: 'conv-1',
        senderId: 'user-teacher-fatou',
        receiverId: 'user-learner-mariama',
        content: 'Bonjour Mariama ! Oui tout à fait, le samedi matin est parfait. Avez-vous déjà passé un test de niveau ou souhaitez-vous un bilan lors de la première séance ?',
        read: true,
        createdAt: twoDaysAgo,
      },
      {
        id: 'msg-3',
        conversationId: 'conv-1',
        senderId: 'user-learner-mariama',
        receiverId: 'user-teacher-fatou',
        content: 'Je préfère faire un bilan avec vous pour cibler mes lacunes à l’oral.',
        read: true,
        createdAt: oneDayAgo,
      },
      {
        id: 'msg-4',
        conversationId: 'conv-1',
        senderId: 'user-teacher-fatou',
        receiverId: 'user-learner-mariama',
        content: 'Parfait, nous pouvons commencer ce samedi à 10h pour le premier cours d’évaluation.',
        read: false,
        createdAt: oneDayAgo,
      },
      {
        id: 'msg-5',
        conversationId: 'conv-2',
        senderId: 'user-learner-ibrahima',
        receiverId: 'user-teacher-moussa',
        content: 'Salam alaykoum Oustaz Moussa, j’aimerais savoir si vous donnez des cours de Coran à domicile dans le quartier Gouye Mbinde ?',
        read: true,
        createdAt: twoDaysAgo,
      },
      {
        id: 'msg-6',
        conversationId: 'conv-2',
        senderId: 'user-teacher-moussa',
        receiverId: 'user-learner-ibrahima',
        content: 'Wa alaykoum salam mon frère. Oui, je me déplace régulièrement à Gouye Mbinde.',
        read: true,
        createdAt: oneDayAgo,
      },
      {
        id: 'msg-7',
        conversationId: 'conv-2',
        senderId: 'user-learner-ibrahima',
        receiverId: 'user-teacher-moussa',
        content: 'Wa alaykoum salam Oustaz, seriez-vous disponible pour passer à la maison ce mercredi ?',
        read: false,
        createdAt: oneDayAgo,
      },
    ];

    const favorites: Favorite[] = [
      {
        id: 'fav-1',
        userId: 'user-learner-mariama',
        itemType: 'offer',
        itemId: 'offer-anglais-dakar',
        createdAt: twoDaysAgo,
      },
      {
        id: 'fav-2',
        userId: 'user-learner-ibrahima',
        itemType: 'teacher',
        itemId: 'user-teacher-moussa',
        createdAt: twoDaysAgo,
      },
      {
        id: 'fav-3',
        userId: 'user-learner-modou',
        itemType: 'offer',
        itemId: 'offer-maths-saint-louis',
        createdAt: oneDayAgo,
      },
    ];

    const reports: Report[] = [
      {
        id: 'rep-1',
        reporterId: 'user-learner-modou',
        reporterName: 'Modou Seck',
        targetType: 'offer',
        targetId: 'offer-web-dakar',
        targetTitle: 'Apprenez à coder des sites et applications web',
        reason: 'other',
        description: 'Test de signalement de démonstration pour vérifier le panneau d’administration.',
        status: 'pending',
        createdAt: oneDayAgo,
      },
    ];

    const notifications: NotificationItem[] = [
      {
        id: 'notif-1',
        userId: 'user-teacher-fatou',
        type: 'message',
        title: 'Nouveau message reçu',
        message: 'Mariama Diop vous a envoyé un message pour votre cours d’anglais.',
        link: '/messages',
        read: false,
        createdAt: oneDayAgo,
      },
      {
        id: 'notif-2',
        userId: 'user-teacher-moussa',
        type: 'review',
        title: 'Nouvel avis 5 étoiles reçu !',
        message: 'Ibrahima Sarr vous a laissé une note de 5/5 avec un commentaire.',
        link: '/profil',
        read: true,
        createdAt: oneDayAgo,
      },
      {
        id: 'notif-3',
        userId: 'user-admin',
        type: 'report',
        title: 'Nouveau signalement à vérifier',
        message: 'Un utilisateur a soumis un signalement dans l’administration.',
        link: '/admin',
        read: false,
        createdAt: oneDayAgo,
      },
    ];

    return {
      users,
      teacher_profiles: teacherProfiles,
      teaching_offers: teachingOffers,
      learner_requests: learnerRequests,
      categories,
      cities,
      conversations,
      messages,
      favorites,
      reviews,
      reports,
      notifications,
      payments: [],
    };
  }
}

export const db = new Database();
