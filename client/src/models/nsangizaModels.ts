export type Role =
  | 'USER'
  | 'PROFESSIONAL'
  | 'ADMIN'
  | 'SUPER_ADMIN'
  | 'MODERATOR'
  | 'SUPERVISOR';

export type ServiceCategory = 'MENTAL_HEALTH' | 'BUSINESS_ADVISORY';
export type VerificationStatus =
  | 'VERIFIED'
  | 'PENDING_REVIEW'
  | 'CHANGES_REQUESTED'
  | 'REJECTED'
  | 'NOT_SUBMITTED';
export type ConsultationType = 'CHAT' | 'AUDIO' | 'VIDEO' | 'IN_PERSON';
export type AppointmentStatus =
  | 'REQUESTED'
  | 'CONFIRMED'
  | 'RESCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED';
export type PaymentStatus =
  | 'PENDING_PROVIDER'
  | 'PENDING'
  | 'AWAITING_DUAL_CONFIRMATION'
  | 'USER_CONFIRMED'
  | 'PROFESSIONAL_CONFIRMED'
  | 'PAID'
  | 'DISPUTED'
  | 'FAILED'
  | 'REFUNDED';
export type PaymentMethod = 'MTN_MOMO' | 'AIRTEL_MONEY' | 'BANK_TRANSFER' | 'CARD';
export type LanguageCode = 'en' | 'rw' | 'fr';

export type PageId =
  | 'home'
  | 'about'
  | 'services'
  | 'directory'
  | 'resources'
  | 'privacy'
  | 'terms'
  | 'workspace';

export interface SocialLinks {
  linkedin?: string;
  twitter?: string;
  instagram?: string;
  facebook?: string;
  website?: string;
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  phone?: string;
  city?: string;
  bio?: string;
  avatarUrl?: string;
  socialLinks?: SocialLinks;
  preferredLanguage?: LanguageCode;
  role: Role;
  linkedProfessionalId?: string;
}

export interface CredentialDocument {
  id: string;
  category: ServiceCategory;
  docType: string;
  fileName: string;
  fileUrl?: string;
  fileSizeKb?: number;
  uploadedAt: string;
  notes?: string;
  verifiedByAdmin?: boolean;
  verifiedAt?: string;
}

export interface ProfessionalProfile {
  id: string;
  ownerUserId?: string;
  name: string;
  title: string;
  providerType: string;
  categories: ServiceCategory[];
  specialisations: string[];
  city: string;
  languages: LanguageCode[];
  consultationTypes: ConsultationType[];
  priceRwf: number;
  yearsExperience: number;
  qualifications: string;
  licenseNumber?: string;
  biography: string;
  availabilitySlots: string[];
  mentalHealthVerification: VerificationStatus;
  businessAssessmentStatus: VerificationStatus;
  mentalHealthReviewNote?: string;
  businessReviewNote?: string;
  credentialDocs?: CredentialDocument[];
  onboardingSubmittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks?: SocialLinks;
  availableNow?: boolean;
  active?: boolean;
  imageUrl: string;
  isDemoPreview: boolean;
}

export interface PublicStaffProfile {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  bio: string;
  imageUrl?: string;
  contactEmail?: string;
  socialLinks?: SocialLinks;
  published: boolean;
  updatedAt: string;
}

export type ManagedUserStatus = 'ACTIVE' | 'SUSPENDED';

export interface ManagedUserRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  district: string;
  role: Role;
  status: ManagedUserStatus;
  avatarUrl?: string;
  bio?: string;
  socialLinks?: SocialLinks;
  linkedProfessionalId?: string;
  createdAt: string;
}

export interface SiteContentConfig {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl: string;
  pillarTitle: string;
  pillarSubtitle: string;
  mentalHealthTitle: string;
  mentalHealthDescription: string;
  businessTitle: string;
  businessDescription: string;
  seminarsEyebrow: string;
  seminarsTitle: string;
  seminarsImageUrl: string;
  educationalDisclaimer: string;
  teamHeading: string;
  teamSubtitle: string;
  ctaTitle: string;
  ctaSubtitle: string;
  ctaImageUrl: string;
  contactEmail: string;
  contactPhone: string;
  workAddress: string;
  workingHours: string;
  socialLinkedin: string;
  socialX: string;
  socialInstagram: string;
  socialFacebook: string;
  socialYoutube: string;
  socialTiktok: string;
  legalLastUpdated: string;
  privacyIntro: string;
  termsIntro: string;
  aboutTitle: string;
  aboutSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  aboutHighlights: string[];
  servicesTitle: string;
  servicesSubtitle: string;
}

export interface AppointmentItem {
  id: string;
  userId: string;
  userName: string;
  professionalId: string;
  professionalName: string;
  category: ServiceCategory;
  consultationType: ConsultationType;
  scheduledDate: string;
  scheduledTime: string;
  status: AppointmentStatus;
  priceRwf: number;
  paymentStatus: PaymentStatus;
  notes: string;
  followUpNote?: string;
  callLive?: boolean;
  createdAt: string;
}

export type CheckInDomain =
  | 'Emotional Balance'
  | 'Stress & Pressure'
  | 'Sleep & Rest'
  | 'Energy & Routine'
  | 'Focus & Clarity'
  | 'Social Connection'
  | 'Self-Compassion'
  | 'Work & Life Balance'
  | 'Physical Grounding'
  | 'Hope & Outlook';

export interface CheckInOption {
  id: string;
  label: string;
  /** 1 (needs care) to 4 (thriving) */
  score: 1 | 2 | 3 | 4;
  guidance?: string;
}

export interface CheckInQuestion {
  id: string;
  domain: CheckInDomain;
  prompt: string;
  options: CheckInOption[];
  active: boolean;
}

export interface CheckInDomainScore {
  domain: string;
  percent: number;
}

export interface CheckInEntry {
  id: string;
  date: string;
  mood: number;
  stress: number;
  reflection: string;
  tags?: string[];
  scorePercent?: number;
  tierLabel?: string;
  domainScores?: CheckInDomainScore[];
  recommendations?: string[];
  questionCount?: number;
}

export interface ConsultationMessage {
  id: string;
  appointmentId: string;
  senderUserId?: string;
  recipientId?: string;
  senderRole: 'USER' | 'PROFESSIONAL';
  senderName: string;
  body: string;
  sentAt: string;
}

export const MOOD_TAGS = [
  'Calm',
  'Hopeful',
  'Focused',
  'Grateful',
  'Tired',
  'Overwhelmed',
] as const;

export interface EducationalResource {
  id: string;
  title: string;
  category: ServiceCategory;
  topic: string;
  language: LanguageCode;
  readTime: string;
  publishedDate: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  imageAlt: string;
}

export interface SeminarItem {
  id: string;
  title: string;
  category: ServiceCategory;
  format: 'ONLINE' | 'IN_PERSON';
  location: string;
  date: string;
  time: string;
  priceRwf: number;
  hostName: string;
  description: string;
  capacity: number;
  registeredCount: number;
}

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: ServiceCategory;
  language: LanguageCode;
  pages: number;
  priceRwf: number;
  summary: string;
  imageUrl: string;
  imageAlt: string;
}

export interface PaymentRecord {
  id: string;
  appointmentId?: string;
  userId?: string;
  professionalId?: string;
  reference: string;
  purpose: 'CONSULTATION' | 'SEMINAR' | 'BOOK';
  itemTitle: string;
  amountRwf: number;
  status: PaymentStatus;
  method?: PaymentMethod;
  transactionRef?: string;
  userConfirmedPaid?: boolean;
  userConfirmedAt?: string;
  professionalConfirmedReceived?: boolean;
  professionalConfirmedAt?: string;
  adminVerified?: boolean;
  adminVerifiedAt?: string;
  providerNote: string;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  kind:
    | 'BOOKING_REQUEST'
    | 'BOOKING_CONFIRMED'
    | 'MESSAGE'
    | 'PAYMENT_UPDATE'
    | 'VERIFICATION_DECISION'
    | 'INCOMING_CALL';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface UserLocationRecord {
  lat: number;
  lng: number;
  accuracyMeters: number;
  nearestCity: string;
  distanceKm: number;
  sharingEnabled: boolean;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface EmergencyContact {
  id: string;
  label: string;
  number: string;
  detail: string;
}

export interface LegalSection {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export const NSANGIZA_ASSETS = {
  heroCounselor: '/src/assets/images/nsangiza_hero_counseling_1797965285723.jpg',
  psychAline: '/src/assets/images/nsangiza_psych_aline_1797965622100.jpg',
  advisorMale: '/src/assets/images/nsangiza_advisor_male_1797965607738.jpg',
  advisorFemale: '/src/assets/images/nsangiza_advisor_female_1797965606416.jpg',
  familyWellbeing: '/src/assets/images/nsangiza_family_wellbeing_1797965608873.jpg',
  journalGuide: '/src/assets/images/nsangiza_journal_guide_1797965608451.jpg',
  businessAdvisory: '/src/assets/images/nsangiza_business_advisory_1797965284573.jpg',
  seminarWorkshop: '/src/assets/images/nsangiza_seminar_workshop_1797965286621.jpg',
  aboutReading: '/src/assets/images/about_reading_woman_1797964241950.jpg',
  aboutNurse: '/src/assets/images/about_nurse_thumb_1797964241511.jpg',
  videoClinic: '/src/assets/images/video_doctor_clinic_1797963508521.jpg',
  heroDoctor: '/src/assets/images/hero_doctor_portrait_1797963506575.jpg',
  ctaClinician: '/src/assets/images/cta_senior_clinician_1797963507448.jpg',
  avatar1: '/src/assets/images/avatar_testimonial_1_1797963506921.jpg',
  avatar2: '/src/assets/images/avatar_testimonial_2_1797963506812.jpg',
  avatar3: '/src/assets/images/avatar_testimonial_3_1797963508164.jpg',
  blogMeal: '/src/assets/images/blog_meal_plan_1797964241256.jpg',
  blogFood: '/src/assets/images/blog_food_medicine_1797964241726.jpg',
  blogSmoothie: '/src/assets/images/blog_green_smoothie_1797964242142.jpg',
} as const;

export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'em-1',
    label: 'Rwanda Emergency Police',
    number: '112',
    detail: 'Immediate safety and life-threatening emergencies across Rwanda.',
  },
  {
    id: 'em-2',
    label: 'Health Emergency / SAMU',
    number: '912',
    detail: 'Urgent medical ambulance and crisis triage support.',
  },
  {
    id: 'em-3',
    label: 'RBC Mental Health Hotline',
    number: '114',
    detail: 'National public health information and referral guidance.',
  },
];

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  rw: 'Kinyarwanda',
  fr: 'Français',
};

export const CONSULTATION_LABELS: Record<ConsultationType, string> = {
  CHAT: 'Secure chat',
  AUDIO: 'Audio call',
  VIDEO: 'Video call',
  IN_PERSON: 'In-person consultation',
};

export const INITIAL_PROFESSIONALS: ProfessionalProfile[] = [
  {
    id: 'prof-1',
    name: 'Dr. Aline Uwimana',
    title: 'Counselling Psychologist',
    providerType: 'Counselling Psychologist',
    categories: ['MENTAL_HEALTH'],
    specialisations: ['Anxiety & Stress', 'Trauma Recovery', 'Burnout Support'],
    city: 'Kigali',
    languages: ['en', 'rw', 'fr'],
    consultationTypes: ['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'],
    priceRwf: 25000,
    yearsExperience: 9,
    qualifications: 'MSc Clinical & Counselling Psychology',
    biography:
      'Supports adults, students, and working professionals in developing practical emotional regulation, grief processing, and healthy boundaries.',
    availabilitySlots: ['09:00', '11:00', '14:30', '16:00'],
    mentalHealthVerification: 'VERIFIED',
    businessAssessmentStatus: 'NOT_SUBMITTED',
    imageUrl: NSANGIZA_ASSETS.psychAline,
    isDemoPreview: true,
  },
  {
    id: 'prof-2',
    name: 'Dr. Jean-Paul Habimana',
    title: 'Clinical Psychologist',
    providerType: 'Clinical Psychologist',
    categories: ['MENTAL_HEALTH'],
    specialisations: ['Depression Support', 'Sleep & Mood', 'Family Wellbeing'],
    city: 'Huye',
    languages: ['rw', 'fr'],
    consultationTypes: ['AUDIO', 'VIDEO', 'IN_PERSON'],
    priceRwf: 22000,
    yearsExperience: 11,
    qualifications: 'PhD Psychology',
    biography:
      'Provides structured psychological support and evidence-informed coping strategies tailored for individuals and families across southern Rwanda.',
    availabilitySlots: ['08:30', '10:30', '15:00'],
    mentalHealthVerification: 'VERIFIED',
    businessAssessmentStatus: 'NOT_SUBMITTED',
    imageUrl: NSANGIZA_ASSETS.videoClinic,
    isDemoPreview: true,
  },
  {
    id: 'prof-3',
    name: 'Grace Mukamana',
    title: 'Wellbeing & Youth Counsellor',
    providerType: 'Mental Health Counsellor',
    categories: ['MENTAL_HEALTH'],
    specialisations: ['Youth & Student Support', 'Anxiety & Stress', 'Workplace Wellbeing'],
    city: 'Musanze',
    languages: ['en', 'rw'],
    consultationTypes: ['CHAT', 'AUDIO', 'VIDEO'],
    priceRwf: 18000,
    yearsExperience: 6,
    qualifications: 'BA Counselling Psychology',
    licenseNumber: 'RW-PSY-PEND-2026-014',
    biography:
      'Guides university students and early-career professionals through academic pressure, transitions, and daily stress management.',
    availabilitySlots: ['10:00', '13:30', '16:30'],
    mentalHealthVerification: 'PENDING_REVIEW',
    businessAssessmentStatus: 'NOT_SUBMITTED',
    onboardingSubmittedAt: '2026-12-19 14:20 CAT',
    credentialDocs: [
      {
        id: 'doc-3a',
        category: 'MENTAL_HEALTH',
        docType: 'Degree Certificate',
        fileName: 'BA_Counselling_Psychology_Degree.pdf',
        uploadedAt: '2026-12-19',
        notes: 'Submitted for administrator review.',
      },
      {
        id: 'doc-3b',
        category: 'MENTAL_HEALTH',
        docType: 'National ID / Practice Reference',
        fileName: 'Practice_Reference_Letter_Musanze.pdf',
        uploadedAt: '2026-12-19',
        notes: 'Issued by supervising clinic.',
      },
    ],
    imageUrl: NSANGIZA_ASSETS.avatar3,
    isDemoPreview: true,
  },
  {
    id: 'prof-4',
    name: 'Eric Ndayisenga',
    title: 'Business Strategy & Startup Advisor',
    providerType: 'Business Advisor',
    categories: ['BUSINESS_ADVISORY'],
    specialisations: ['Startup Feasibility', 'Business Plans', 'Marketing & Sales'],
    city: 'Kigali',
    languages: ['en', 'rw', 'fr'],
    consultationTypes: ['CHAT', 'VIDEO', 'IN_PERSON'],
    priceRwf: 30000,
    yearsExperience: 12,
    qualifications: 'MBA Entrepreneurship & Growth',
    biography:
      'Helps founders validate startup feasibility, sharpen pricing and sales execution, and build investor-ready operational roadmaps.',
    availabilitySlots: ['09:30', '14:00', '16:00'],
    mentalHealthVerification: 'NOT_SUBMITTED',
    businessAssessmentStatus: 'VERIFIED',
    imageUrl: NSANGIZA_ASSETS.advisorMale,
    isDemoPreview: true,
  },
  {
    id: 'prof-5',
    name: 'Claire Tuyishime',
    title: 'Operations & Finance Advisor',
    providerType: 'Management Consultant',
    categories: ['BUSINESS_ADVISORY', 'MENTAL_HEALTH'],
    specialisations: ['Finance & Cashflow', 'Operations', 'Workplace Wellbeing'],
    city: 'Rubavu',
    languages: ['en', 'fr'],
    consultationTypes: ['AUDIO', 'VIDEO', 'IN_PERSON'],
    priceRwf: 28000,
    yearsExperience: 8,
    qualifications: 'MSc Finance & Organisational Development',
    biography:
      'Advises growing SMEs on financial planning, team structure, and sustainable leadership while awaiting separate mental-health credential review.',
    availabilitySlots: ['11:00', '14:00', '17:00'],
    mentalHealthVerification: 'PENDING_REVIEW',
    businessAssessmentStatus: 'VERIFIED',
    imageUrl: NSANGIZA_ASSETS.advisorFemale,
    isDemoPreview: true,
  },
];

export const INITIAL_RESOURCES: EducationalResource[] = [
  {
    id: 'res-1',
    title: 'Understanding Daily Stress Signals and Healthy Recovery',
    category: 'MENTAL_HEALTH',
    topic: 'Psycholiteracy',
    language: 'en',
    readTime: '5 min read',
    publishedDate: 'December 14, 2026',
    excerpt:
      'Learn how persistent stress shows up in sleep, focus, and mood, plus everyday grounding habits that support resilience.',
    content:
      'Stress is a natural biological response, but prolonged pressure without recovery erodes sleep, patience, and concentration. Noticing early physical signals—tight shoulders, racing thoughts at bedtime, or sudden irritability—gives you an opportunity to pause, breathe slowly, reach out to trusted support, or schedule a private consultation. This article is educational and is not a medical diagnosis or treatment plan.',
    imageUrl: NSANGIZA_ASSETS.aboutReading,
    imageAlt: 'Person reading calmly in a sunlit room',
  },
  {
    id: 'res-2',
    title: 'Gutegura Urugo n’Umuryango mu Mutuzo n’Ubwumvikane',
    category: 'MENTAL_HEALTH',
    topic: 'Family Wellbeing',
    language: 'rw',
    readTime: '4 min read',
    publishedDate: 'December 10, 2026',
    excerpt:
      'Inama z’ubumenyi rusange zifasha imiryango kuvugana mu bwubahane no kwirinda umunaniro ukabije.',
    content:
      'Ibiganiro bihoraho mu muryango bifasha buri wese kumva ategewe amatwi kandi afite umutekano w’amarangamutima. Gufata akanya ko gutegana amatwi nta gucira undi urubanza bigabanya amakimbirane kandi bikongerera abana n’abakuru icyizere. Aya makuru ni ay’ubumenyi rusange gusa; ntasimbura isuzuma cyangwa ubuvuzi bw’inzobere.',
    imageUrl: NSANGIZA_ASSETS.familyWellbeing,
    imageAlt: 'Rwandan couple having a calm conversation over tea at home',
  },
  {
    id: 'res-3',
    title: 'Validating a Startup Idea Before Heavy Investment',
    category: 'BUSINESS_ADVISORY',
    topic: 'Startup Feasibility',
    language: 'en',
    readTime: '6 min read',
    publishedDate: 'December 6, 2026',
    excerpt:
      'A practical five-step framework for Rwandan founders testing demand, pricing, and delivery channels early.',
    content:
      'Before committing capital to inventory or long leases, interview at least fifteen prospective customers about the problem they currently pay to solve. Run a small paid pilot, track unit costs honestly, and review whether repeat purchases appear naturally. Structured feasibility work protects your savings and strengthens your final business plan.',
    imageUrl: NSANGIZA_ASSETS.advisorMale,
    imageAlt: 'Business strategy advisor in a modern Kigali office',
  },
  {
    id: 'res-4',
    title: 'Structurer la trésorerie d’une PME en croissance',
    category: 'BUSINESS_ADVISORY',
    topic: 'Finance & Operations',
    language: 'fr',
    readTime: '5 min read',
    publishedDate: 'December 2, 2026',
    excerpt:
      'Les habitudes hebdomadaires simples pour suivre les encaissements, anticiper les charges fixes et sécuriser votre marge.',
    content:
      'Une entreprise rentable peut néanmoins rencontrer des difficultés de trésorerie lorsque les délais de paiement clients s’allongent. Tenez un tableau prévisionnel sur douze semaines, séparez strictement les comptes personnels et professionnels, et planifiez des rappels respectueux pour vos factures en attente.',
    imageUrl: NSANGIZA_ASSETS.seminarWorkshop,
    imageAlt: 'Workshop attendees learning financial planning',
  },
];

export const INITIAL_SEMINARS: SeminarItem[] = [
  {
    id: 'sem-1',
    title: 'Managing Workplace Burnout & Emotional Boundaries',
    category: 'MENTAL_HEALTH',
    format: 'ONLINE',
    location: 'Online Video Room',
    date: '2027-01-12',
    time: '18:00 CAT',
    priceRwf: 5000,
    hostName: 'Dr. Aline Uwimana',
    description:
      'Interactive psychoeducation seminar covering early burnout warning signs, recovery routines, and sustainable communication at work.',
    capacity: 60,
    registeredCount: 38,
  },
  {
    id: 'sem-2',
    title: 'Supporting Teen & University Mental Resilience',
    category: 'MENTAL_HEALTH',
    format: 'IN_PERSON',
    location: 'Kigali Innovation & Wellbeing Hall',
    date: '2027-01-19',
    time: '10:00 CAT',
    priceRwf: 0,
    hostName: 'Dr. Jean-Paul Habimana',
    description:
      'Collective learning class for parents, educators, and young adults focused on constructive dialogue and stress literacy.',
    capacity: 45,
    registeredCount: 29,
  },
  {
    id: 'sem-3',
    title: 'Business Plan & Cashflow Readiness Clinic',
    category: 'BUSINESS_ADVISORY',
    format: 'ONLINE',
    location: 'Online Video Room',
    date: '2027-01-24',
    time: '17:30 CAT',
    priceRwf: 10000,
    hostName: 'Eric Ndayisenga',
    description:
      'Hands-on session guiding entrepreneurs through revenue assumptions, operating budgets, and sales channel prioritisation.',
    capacity: 40,
    registeredCount: 24,
  },
];

export const INITIAL_BOOKS: BookItem[] = [
  {
    id: 'book-1',
    title: 'Everyday Emotional Literacy',
    author: 'Nsangiza Hub Editorial Series',
    category: 'MENTAL_HEALTH',
    language: 'en',
    pages: 148,
    priceRwf: 8000,
    summary:
      'An educational workbook covering sleep habits, stress tracking, and compassionate self-reflection. Educational material only.',
    imageUrl: NSANGIZA_ASSETS.journalGuide,
    imageAlt: 'Linen-bound wellbeing journals on a sage table',
  },
  {
    id: 'book-2',
    title: 'Quiet Strength & Family Dialogue',
    author: 'Nsangiza Hub Editorial Series',
    category: 'MENTAL_HEALTH',
    language: 'rw',
    pages: 112,
    priceRwf: 6500,
    summary:
      'Guided reflection exercises supporting respectful listening and everyday resilience across households.',
    imageUrl: NSANGIZA_ASSETS.familyWellbeing,
    imageAlt: 'Calm couple speaking warmly over tea',
  },
  {
    id: 'book-3',
    title: 'Practical Growth Playbook for SMEs',
    author: 'Nsangiza Hub Business Desk',
    category: 'BUSINESS_ADVISORY',
    language: 'en',
    pages: 184,
    priceRwf: 12000,
    summary:
      'Step-by-step templates for marketing calendars, sales pipelines, hiring checklists, and monthly cashflow reviews.',
    imageUrl: NSANGIZA_ASSETS.businessAdvisory,
    imageAlt: 'Business mentoring session for growing enterprises',
  },
];

export const INITIAL_APPOINTMENTS: AppointmentItem[] = [
  {
    id: 'apt-101',
    userId: 'usr-demo',
    userName: 'Demo Member',
    professionalId: 'prof-1',
    professionalName: 'Dr. Aline Uwimana',
    category: 'MENTAL_HEALTH',
    consultationType: 'VIDEO',
    scheduledDate: '2026-12-29',
    scheduledTime: '14:30',
    status: 'CONFIRMED',
    priceRwf: 25000,
    paymentStatus: 'PENDING_PROVIDER',
    notes: 'Follow-up on weekly stress management and sleep rhythm.',
    createdAt: '2026-12-20T09:15:00.000Z',
  },
  {
    id: 'apt-102',
    userId: 'usr-demo',
    userName: 'Demo Member',
    professionalId: 'prof-4',
    professionalName: 'Eric Ndayisenga',
    category: 'BUSINESS_ADVISORY',
    consultationType: 'IN_PERSON',
    scheduledDate: '2027-01-05',
    scheduledTime: '09:30',
    status: 'REQUESTED',
    priceRwf: 30000,
    paymentStatus: 'PENDING_PROVIDER',
    notes: 'Reviewing Q1 sales plan and startup feasibility assumptions.',
    createdAt: '2026-12-21T11:40:00.000Z',
  },
];

export const INITIAL_CHECKINS: CheckInEntry[] = [
  {
    id: 'chk-1',
    date: '2026-12-16',
    mood: 3,
    stress: 4,
    reflection: 'Busy workweek, looking forward to evening walks.',
    tags: ['Tired', 'Overwhelmed'],
  },
  {
    id: 'chk-2',
    date: '2026-12-19',
    mood: 4,
    stress: 3,
    reflection: 'Slept earlier and felt steadier during morning meetings.',
    tags: ['Focused', 'Hopeful'],
  },
  {
    id: 'chk-3',
    date: '2026-12-22',
    mood: 4,
    stress: 2,
    reflection: 'Feeling calmer after journaling and planning the week.',
    tags: ['Calm', 'Grateful'],
  },
];

export const INITIAL_MESSAGES: ConsultationMessage[] = [
  {
    id: 'msg-1',
    appointmentId: 'apt-101',
    senderRole: 'PROFESSIONAL',
    senderName: 'Dr. Aline Uwimana',
    body: 'Hello, looking forward to our session on 29 Dec. Feel free to share one topic you would like to prioritise.',
    sentAt: '2026-12-21 10:15 CAT',
  },
  {
    id: 'msg-2',
    appointmentId: 'apt-101',
    senderRole: 'USER',
    senderName: 'Demo Member',
    body: 'Thank you! I would like to review evening wind-down habits and setting boundaries around late messages.',
    sentAt: '2026-12-21 14:40 CAT',
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-1',
    appointmentId: 'apt-101',
    userId: 'usr-demo',
    professionalId: 'prof-1',
    reference: 'NSH-TX-2026-0101',
    purpose: 'CONSULTATION',
    itemTitle: 'Psychological Consultation · Dr. Aline Uwimana',
    amountRwf: 25000,
    status: 'AWAITING_DUAL_CONFIRMATION',
    method: 'MTN_MOMO',
    userConfirmedPaid: false,
    professionalConfirmedReceived: false,
    adminVerified: false,
    providerNote:
      'Awaiting both client payment confirmation and counsellor receipt verification before marking paid.',
    createdAt: '2026-12-20',
  },
  {
    id: 'pay-2',
    appointmentId: 'apt-102',
    userId: 'usr-demo',
    professionalId: 'prof-4',
    reference: 'NSH-TX-2026-0102',
    purpose: 'CONSULTATION',
    itemTitle: 'Business Advisory · Eric Ndayisenga',
    amountRwf: 30000,
    status: 'PENDING_PROVIDER',
    method: 'MTN_MOMO',
    userConfirmedPaid: false,
    professionalConfirmedReceived: false,
    adminVerified: false,
    providerNote: 'Awaiting real payment confirmation from both sides before marking paid.',
    createdAt: '2026-12-21',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-1',
    actor: 'System Guard',
    action: 'Staff Profiles Policy',
    target: 'Public staff profiles managed via Admin Console',
    timestamp: '2026-12-22 08:00 CAT',
  },
  {
    id: 'aud-2',
    actor: 'System Guard',
    action: 'Payment Verification Guard',
    target: 'Dual-side payment confirmation enabled for all bookings',
    timestamp: '2026-12-22 08:02 CAT',
  },
];

export const DEFAULT_SITE_CONTENT: SiteContentConfig = {
  heroEyebrow: 'Mental Health & Business Care · Rwanda',
  heroTitle: 'Your Safe Space to Talk, Grow & Thrive',
  heroSubtitle:
    'Connect with verified psychologists, counsellors, and business advisors across all 30 Rwanda districts.',
  heroPrimaryCta: 'Find Mental Health Support',
  heroSecondaryCta: 'Business Advisory',
  heroImageUrl: NSANGIZA_ASSETS.heroCounselor,
  pillarTitle: 'Two focused pillars of support, one trusted platform',
  pillarSubtitle:
    '80% of Nsangiza Hub centres on psychological wellbeing, paired with practical business guidance for entrepreneurs and growing teams.',
  mentalHealthTitle: 'Psychological Support & Mental Health',
  mentalHealthDescription:
    'Confidential one-to-one psychological consultations, private wellbeing check-ins, psycholiteracy guides, seminars, and wellbeing books. Verification is reviewed independently from business advisory credentials.',
  businessTitle: 'Business Counselling & Development',
  businessDescription:
    'Guidance on startup feasibility, business plans, marketing and sales, operations, finance, and organisational development.',
  seminarsEyebrow: 'Seminars & Collective Classes',
  seminarsTitle: 'Learn together in online and in-person sessions',
  seminarsImageUrl: NSANGIZA_ASSETS.seminarWorkshop,
  educationalDisclaimer:
    'Educational content is for general learning and is not a medical diagnosis or treatment plan.',
  teamHeading: 'Nsangiza Hub Team',
  teamSubtitle: 'Public staff profiles managed by administrators.',
  ctaTitle: 'Begin your next chapter in a safe space.',
  ctaSubtitle:
    'Explore verified professionals, upcoming seminars, or sign in to manage appointments and check-ins privately.',
  ctaImageUrl: NSANGIZA_ASSETS.businessAdvisory,
  contactEmail: 'info@nsangizahub.rw',
  contactPhone: '+250 788 000 000',
  workAddress: 'KG 7 Ave, Kacyiru, Gasabo District, Kigali, Rwanda',
  workingHours: 'Mon – Fri: 08:00 – 18:00 CAT · Sat: 09:00 – 13:00 CAT',
  socialLinkedin: 'https://linkedin.com/company/nsangizahub',
  socialX: 'https://x.com/nsangizahub',
  socialInstagram: 'https://instagram.com/nsangizahub',
  socialFacebook: 'https://facebook.com/nsangizahub',
  socialYoutube: '',
  socialTiktok: '',
  legalLastUpdated: 'December 23, 2026',
  privacyIntro:
    'Nsangiza Hub is committed to protecting the confidentiality, dignity, and personal data of every visitor, member, and professional across Rwanda in accordance with Rwanda Law N° 058/2021 relating to the protection of personal data and privacy.',
  termsIntro:
    'Welcome to Nsangiza Hub. By accessing our website, mobile application, directory, learning hub, or workspaces, you agree to these Terms & Conditions governing psychological support discovery, business counselling, educational content, and payments.',
  aboutTitle: 'About Nsangiza Hub',
  aboutSubtitle:
    'Built around psychological safety, professional integrity, and sustainable entrepreneurial growth in Rwanda.',
  aboutHeading: 'Our scope and responsibility',
  aboutBody:
    'Nsangiza Hub intentionally focuses on two complementary areas: Psychological Support & Mental Health (80% platform emphasis) and Business Counselling & Development. We avoid generic social networking so private conversations and professional records stay calm and protected.',
  aboutHighlights: [
    'Separate verification workflows for mental-health professionals and business advisors',
    'Educational articles and books clearly distinguished from diagnosis or treatment',
    'Dual-side payment confirmation required before any booking is marked paid',
    'Role-based access control protecting private check-ins, documents, and call notes',
  ],
  servicesTitle: 'Services',
  servicesSubtitle:
    'Verified one-to-one support, seminars, books, and structured educational resources across our two service areas.',
};

export const DEFAULT_PRIVACY_SECTIONS: LegalSection[] = [
  {
    id: 'law-alignment',
    title: '1. Data Protection Commitment & Legal Framework',
    paragraphs: [
      'Nsangiza Hub operates in accordance with Rwanda Law N° 058/2021 of 13 October 2021 relating to the protection of personal data and privacy, as well as applicable confidentiality principles for psychological support and business advisory services.',
      'We act as a data controller for platform account records, verification dossiers, site preferences, and communication metadata, while respecting strict privacy walls around private client-to-professional conversations.',
    ],
  },
  {
    id: 'data-collected',
    title: '2. Information We Collect',
    items: [
      'Account & profile details: full name, email address, phone number, preferred language (English, Kinyarwanda, or French), selected Rwanda district, and account role.',
      'Professional verification records: biography, academic qualifications, professional license or registration number, specialisation areas, consultation fees, availability slots, and uploaded credential documents (PDF, JPG, PNG, or WebP).',
      'Booking & payment verification records: appointment date, time, category, consultation format, payment method reference, dual-side confirmation timestamps, and generated PDF receipt metadata.',
      'Private wellbeing entries: personal check-ins, mood/stress scores, reflections, and tags created inside a member workspace.',
      'Optional device permissions: browser/mobile notification permission for appointment and message alerts, and optional GPS location strictly after explicit user consent to suggest nearby Rwanda districts.',
    ],
  },
  {
    id: 'confidentiality',
    title: '3. Private Chats, Calls & Administrator Access Boundaries',
    paragraphs: [
      'Direct messages between a member and their requested professional are isolated strictly to that booking thread. No professional can view another professional’s client messages, and platform administrators cannot read private consultation chat threads, open personal mood check-ins, or enter live audio/video call rooms.',
      'Administrators operate platform governance only: verifying professional credential documents before approval, managing website content and staff profiles, monitoring aggregate platform status, and reviewing payment disputes when escalated.',
    ],
  },
  {
    id: 'credentials',
    title: '4. Professional Credential Documents & Storage',
    paragraphs: [
      'Documents uploaded during professional onboarding (such as academic degrees, national council licenses, or business registration certificates) are inspected manually by an authorised administrator before any category can be approved. Approval is strictly blocked until every uploaded document for that category is reviewed.',
      'Profile portraits and public editorial media may be processed through Cloudinary image optimisation services using secure HTTPS delivery. Sensitive credential documents are never displayed on the public directory.',
    ],
  },
  {
    id: 'how-used',
    title: '5. How We Use Your Information',
    items: [
      'To authenticate accounts, route bookings, and deliver real-time appointment notifications.',
      'To enforce independent verification for Mental Health and Business Advisory service categories.',
      'To record dual-side payment confirmation and generate downloadable PDF verification receipts containing booking and provider details.',
      'To improve platform usability, accessibility, and multi-language educational content across Rwanda.',
      'To prevent fraud, abusive conduct, impersonation, and unauthorised access.',
    ],
  },
  {
    id: 'cookies-pwa',
    title: '6. Cookies, Local Storage & Offline PWA Caching',
    paragraphs: [
      'Nsangiza Hub uses lightweight browser storage and Progressive Web App (PWA) service worker caching to keep essential public resources fast, remember your language preference, and allow direct installation on mobile and desktop devices.',
      'Authenticated sessions are handled safely in memory, and users may clear browser storage, revoke notification permissions, or disable GPS location sharing at any time inside their workspace or device settings.',
    ],
  },
  {
    id: 'retention',
    title: '7. Data Retention & Safeguarding Exceptions',
    paragraphs: [
      'We retain account, appointment, and verification records only as long as necessary to provide platform services, maintain professional auditability, or comply with applicable Rwandan laws and accounting rules.',
      'Where there is a credible, imminent risk of serious harm to a person, or where required by a lawful court order under Rwandan law, relevant safety or legal disclosures may be escalated solely as permitted by law.',
    ],
  },
  {
    id: 'rights',
    title: '8. Your Privacy Rights',
    items: [
      'Right to access: request confirmation and a copy of the personal data held about you.',
      'Right to rectification: correct inaccurate or outdated profile, district, or credential details.',
      'Right to erasure: request deletion of your account and non-mandatory records, subject to legal retention obligations.',
      'Right to withdraw consent: turn off optional notifications, GPS location sharing, or newsletter updates at any time.',
      'Right to complain: contact our Data Protection Office via the details on this page, or lodge a complaint with Rwanda’s National Cyber Security Authority (NCSA) Data Protection Office.',
    ],
  },
];

export const DEFAULT_TERMS_SECTIONS: LegalSection[] = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms & Eligibility',
    paragraphs: [
      'By accessing, registering for, installing as a Progressive Web App, or booking services through Nsangiza Hub, you agree to be bound by these Terms & Conditions and our Privacy Policy. If you do not agree, please discontinue use of the platform.',
      'You must be at least 18 years old to create an independent booking account, register as a professional, or confirm payments. Minors may access educational materials under appropriate parent or guardian supervision.',
    ],
  },
  {
    id: 'scope',
    title: '2. Educational Content vs. Clinical Diagnosis or Treatment',
    paragraphs: [
      'All articles, seminars, books, breathing tools, mood check-ins, and general resources published on Nsangiza Hub are provided strictly for psycholiteracy, personal wellbeing awareness, and business education. They do NOT constitute medical diagnosis, emergency psychiatric intervention, psychotherapy prescription, or guaranteed legal/financial outcomes.',
      'Direct consultations are provided independently by verified professionals under their respective scopes of practice. Always consult licensed emergency or hospital services for urgent medical or mental-health crises.',
    ],
  },
  {
    id: 'verification',
    title: '3. Separate Professional Verification Tracks',
    paragraphs: [
      'Nsangiza Hub enforces independent verification for two distinct service categories: Mental Health Support and Business Advisory. Approval in one category never automatically verifies or implies competence in the other.',
      'Every professional must complete their mandatory onboarding profile—including accurate qualifications, license/registration number, Rwanda district, consultation fees, availability slots, and uploaded supporting documents—and remain in Pending Review until an administrator reviews and checks off every required document. Misrepresenting credentials leads to immediate suspension and removal.',
    ],
  },
  {
    id: 'bookings',
    title: '4. Bookings, Live Calls & Cancellations',
    items: [
      'Members may browse verified professionals by district, language, and format, and submit appointment requests with preferred dates and times.',
      'Professionals may accept, reschedule, complete, or decline requests and may launch a secure live session room before, during, or after the scheduled time when available.',
      'Cancellations or rescheduling requests should be communicated through the dedicated booking thread as early as possible so both parties can plan respectfully.',
    ],
  },
  {
    id: 'payments',
    title: '5. Dual-Side Payment Verification & PDF Receipts',
    paragraphs: [
      'Session payments are never marked Paid automatically from a single click. Both the client (confirming payment sent) and the professional (confirming funds received)—or an authorised administrator resolving a verified dispute with a transaction reference—must confirm before the status advances to PAID.',
      'Once payment reaches PAID status, members can download a verified PDF Payment Receipt containing the booking details, professional details, transaction reference, confirmation timestamps, and Nsangiza Hub platform verification metadata.',
    ],
  },
  {
    id: 'conduct',
    title: '6. Acceptable Use & Prohibited Conduct',
    items: [
      'Do not harass, threaten, impersonate, or discriminate against any member, professional, or staff member.',
      'Do not upload false, forged, or unauthorised identity or licensing documents during onboarding.',
      'Do not record, screenshot, redistribute, or publicly expose private consultation conversations or live calls without explicit lawful consent from all participants.',
      'Do not attempt to bypass access controls, inspect another user’s private threads, scrape directory records, or interfere with platform security.',
    ],
  },
  {
    id: 'ip',
    title: '7. Intellectual Property',
    paragraphs: [
      'The Nsangiza Hub name, bespoke NH monogram logo, platform interface, original articles, educational guides, and curated site content are protected by intellectual property laws. You may read, print, or download materials strictly for personal, non-commercial educational use unless written permission is granted.',
    ],
  },
  {
    id: 'liability',
    title: '8. Disclaimers & Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by Rwandan law, Nsangiza Hub provides the platform on an "as available" basis and does not guarantee uninterrupted network connectivity, specific therapeutic results, or business profitability from advisory consultations.',
      'Nothing in these Terms limits liability for fraud, wilful misconduct, or rights that cannot legally be excluded under applicable law.',
    ],
  },
  {
    id: 'termination',
    title: '9. Suspension, Termination & Governing Law',
    paragraphs: [
      'We may suspend or terminate accounts that breach these Terms, submit falsified verification documents, or compromise user safety. Users may stop using the platform and request account deletion at any time.',
      'These Terms are governed by and construed in accordance with the laws of the Republic of Rwanda. Any dispute that cannot be resolved amicably through our support team shall fall under the competent courts of Kigali, Rwanda.',
    ],
  },
];

export const INITIAL_MANAGED_USERS: ManagedUserRecord[] = [
  {
    id: 'usr-demo',
    name: 'Demo Member',
    email: 'member@nsangizahub.demo',
    phone: '+250788000101',
    district: 'Gasabo',
    role: 'USER',
    status: 'ACTIVE',
    createdAt: '2026-12-18',
  },
  {
    id: 'usr-pro-demo',
    name: 'Dr. Aline Uwimana',
    email: 'counsellor@nsangizahub.demo',
    phone: '+250788000102',
    district: 'Gasabo',
    role: 'PROFESSIONAL',
    status: 'ACTIVE',
    avatarUrl: NSANGIZA_ASSETS.psychAline,
    linkedProfessionalId: 'prof-1',
    createdAt: '2026-12-18',
  },
  {
    id: 'usr-admin-demo',
    name: 'Platform Administrator',
    email: 'admin@nsangizahub.demo',
    phone: '+250788000103',
    district: 'Nyarugenge',
    role: 'ADMIN',
    status: 'ACTIVE',
    createdAt: '2026-12-18',
  },
];

export const CHECKIN_DOMAINS: CheckInDomain[] = [
  'Emotional Balance',
  'Stress & Pressure',
  'Sleep & Rest',
  'Energy & Routine',
  'Focus & Clarity',
  'Social Connection',
  'Self-Compassion',
  'Work & Life Balance',
  'Physical Grounding',
  'Hope & Outlook',
];

export const DEFAULT_CHECKIN_QUESTIONS: CheckInQuestion[] = [
  {
    id: 'cq-emotional-1',
    domain: 'Emotional Balance',
    prompt: 'How steady have your emotions felt over the past 24 hours?',
    active: true,
    options: [
      { id: 'o1', label: 'Calm, grounded, and emotionally steady', score: 4, guidance: 'Keep honoring the small routines that help you feel centered.' },
      { id: 'o2', label: 'Mostly steady with a few passing ups and downs', score: 3, guidance: 'Notice what helped you recover from brief dips today.' },
      { id: 'o3', label: 'Easily upset, restless, or emotionally drained', score: 2, guidance: 'Take a 5-minute pause away from screens to breathe slowly.' },
      { id: 'o4', label: 'Heavy, overwhelmed, or hard to carry alone', score: 1, guidance: 'Consider talking privately with a trusted friend or verified counsellor.' },
    ],
  },
  {
    id: 'cq-stress-1',
    domain: 'Stress & Pressure',
    prompt: 'How heavy does your stress or mental pressure feel right now?',
    active: true,
    options: [
      { id: 'o1', label: 'Light and very manageable', score: 4, guidance: 'Your current pace looks sustainable.' },
      { id: 'o2', label: 'Moderate, but I can still handle my priorities', score: 3, guidance: 'Write down your top 2 tasks so the rest can wait.' },
      { id: 'o3', label: 'High — my mind feels crowded and tense', score: 2, guidance: 'Unclench your jaw and shoulders; try 4-4-6 breathing.' },
      { id: 'o4', label: 'Very intense — it feels difficult to cope today', score: 1, guidance: 'Reduce non-essential demands today and reach out for support.' },
    ],
  },
  {
    id: 'cq-sleep-1',
    domain: 'Sleep & Rest',
    prompt: 'How rested did you feel when you woke up this morning?',
    active: true,
    options: [
      { id: 'o1', label: 'Deeply rested and refreshed', score: 4, guidance: 'Consistent sleep supports both mood and clear thinking.' },
      { id: 'o2', label: 'Fairly rested, though I woke once or twice', score: 3, guidance: 'Dim screens 30 minutes before bed tonight.' },
      { id: 'o3', label: 'Tired — sleep felt light or too short', score: 2, guidance: 'Aim for a quiet wind-down routine and drink water first.' },
      { id: 'o4', label: 'Exhausted — I barely slept or woke anxious', score: 1, guidance: 'Persistent sleep loss is a strong signal to check in with a professional.' },
    ],
  },
  {
    id: 'cq-energy-1',
    domain: 'Energy & Routine',
    prompt: 'How is your physical and mental energy for today’s activities?',
    active: true,
    options: [
      { id: 'o1', label: 'Energized and ready to move through my day', score: 4, guidance: 'Channel that energy into one meaningful goal.' },
      { id: 'o2', label: 'Steady enough for my regular routine', score: 3, guidance: 'Short breaks keep steady energy from dropping.' },
      { id: 'o3', label: 'Low — even small tasks take extra effort', score: 2, guidance: 'Have a balanced meal, hydrate, and step into fresh air.' },
      { id: 'o4', label: 'Completely depleted or burnt out', score: 1, guidance: 'Give yourself permission to rest deeply and ask for practical help.' },
    ],
  },
  {
    id: 'cq-focus-1',
    domain: 'Focus & Clarity',
    prompt: 'How easily have you been able to focus and make decisions today?',
    active: true,
    options: [
      { id: 'o1', label: 'Clear-headed and focused on what matters', score: 4, guidance: 'Protect one quiet focus block for important work.' },
      { id: 'o2', label: 'Able to concentrate with occasional distractions', score: 3, guidance: 'Silence non-urgent notifications for 45 minutes.' },
      { id: 'o3', label: 'Scattered — jumping between thoughts often', score: 2, guidance: 'Do a quick brain-dump on paper to lighten mental clutter.' },
      { id: 'o4', label: 'Foggy or frozen when trying to decide', score: 1, guidance: 'Break the next step into something tiny you can finish in 5 minutes.' },
    ],
  },
  {
    id: 'cq-connection-1',
    domain: 'Social Connection',
    prompt: 'How supported and connected do you feel with people around you?',
    active: true,
    options: [
      { id: 'o1', label: 'Warmly supported and comfortable opening up', score: 4, guidance: 'Sharing gratitude strengthens trusted relationships.' },
      { id: 'o2', label: 'Connected to at least one person I trust', score: 3, guidance: 'A brief check-in call or message can lift your mood.' },
      { id: 'o3', label: 'Somewhat isolated or keeping things to myself', score: 2, guidance: 'Send a simple hello to someone safe in your circle today.' },
      { id: 'o4', label: 'Very alone or misunderstood right now', score: 1, guidance: 'You do not have to carry this alone — a confidential chat is here for you.' },
    ],
  },
  {
    id: 'cq-compassion-1',
    domain: 'Self-Compassion',
    prompt: 'How kindly have you been speaking to yourself lately?',
    active: true,
    options: [
      { id: 'o1', label: 'Patient, realistic, and encouraging', score: 4, guidance: 'Self-respect builds lasting emotional resilience.' },
      { id: 'o2', label: 'Mostly fair, with some moments of self-doubt', score: 3, guidance: 'Speak to yourself the way you would support a close friend.' },
      { id: 'o3', label: 'Critical or frustrated about what is unfinished', score: 2, guidance: 'Notice one small thing you handled well today.' },
      { id: 'o4', label: 'Harsh on myself or feeling like I am falling short', score: 1, guidance: 'Heavy self-criticism eases faster when explored with a compassionate counsellor.' },
    ],
  },
  {
    id: 'cq-balance-1',
    domain: 'Work & Life Balance',
    prompt: 'How well are work, business, or study demands balanced with rest?',
    active: true,
    options: [
      { id: 'o1', label: 'Well balanced — clear time for rest and personal life', score: 4, guidance: 'Healthy boundaries protect long-term performance.' },
      { id: 'o2', label: 'Mostly balanced with a busy stretch', score: 3, guidance: 'Schedule a firm stop time for work or study today.' },
      { id: 'o3', label: 'Tipped heavily toward responsibilities over rest', score: 2, guidance: 'Block 30 uninterrupted minutes tonight solely for recovery.' },
      { id: 'o4', label: 'Overloaded with no breathing room at all', score: 1, guidance: 'Step back and review priorities with a mentor, advisor, or counsellor.' },
    ],
  },
  {
    id: 'cq-physical-1',
    domain: 'Physical Grounding',
    prompt: 'What is your body signalling to you right now?',
    active: true,
    options: [
      { id: 'o1', label: 'Relaxed, comfortable, and at ease', score: 4, guidance: 'Keep checking in with your body before tension builds.' },
      { id: 'o2', label: 'A little stiff or tired, nothing intense', score: 3, guidance: 'Stand up, roll your shoulders, and stretch for 2 minutes.' },
      { id: 'o3', label: 'Noticeable tension, headaches, or tight chest', score: 2, guidance: 'Use the Breathing Pacer for 3 slow rounds right now.' },
      { id: 'o4', label: 'Strong physical strain, trembling, or exhaustion', score: 1, guidance: 'Pause safely, breathe slowly, and seek care if symptoms persist.' },
    ],
  },
  {
    id: 'cq-hope-1',
    domain: 'Hope & Outlook',
    prompt: 'When you think about the coming week, how do you feel?',
    active: true,
    options: [
      { id: 'o1', label: 'Hopeful and quietly confident', score: 4, guidance: 'Note what feels promising so you can return to it on harder days.' },
      { id: 'o2', label: 'Cautiously optimistic — taking it one day at a time', score: 3, guidance: 'One realistic step a day keeps momentum calm and steady.' },
      { id: 'o3', label: 'Uncertain or mildly worried about what lies ahead', score: 2, guidance: 'Focus on what is inside your control over the next 24 hours.' },
      { id: 'o4', label: 'Discouraged or struggling to see a clear way forward', score: 1, guidance: 'Speaking with a caring professional can help lighten the path ahead.' },
    ],
  },
];


