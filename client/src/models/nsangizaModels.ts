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
  username?: string;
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
  createdByAdmin?: boolean;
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
  username?: string;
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
  partners: PartnerItem[];
  testimonials: TestimonialItem[];
}

export interface PartnerItem {
  id: string;
  name: string;
  logoUrl: string;
  websiteUrl: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role?: string;
  quote: string;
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

export const LANGUAGE_CODES: LanguageCode[] = ['en', 'rw', 'fr'];

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  rw: 'Kinyarwanda',
  fr: 'Français',
};

export const LANGUAGE_SHORT_LABELS: Record<LanguageCode, string> = {
  en: 'EN',
  rw: 'RW',
  fr: 'FR',
};

export const CONSULTATION_LABELS: Record<ConsultationType, string> = {
  CHAT: 'Secure chat',
  AUDIO: 'Audio call',
  VIDEO: 'Video call',
  IN_PERSON: 'In-person consultation',
};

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

export const NSANGIZA_CONTACT = {
  phones: ['+250 794 040 120', '+250 787 377 750'],
  email: 'nsangizahub@gmail.com',
  socialLinkedin: 'https://www.linkedin.com/company/nsangizahub',
  socialX: 'https://x.com/nsangizahub',
  socialInstagram: 'https://www.instagram.com/nsangizahub',
  socialFacebook: 'https://www.facebook.com/nsangizahub',
} as const;

export function parseContactPhones(value: string | undefined): string[] {
  return (value ?? '')
    .split(/[,;\n]+/)
    .map((phone) => phone.trim())
    .filter(Boolean);
}

export function buildTelHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export const EMPTY_SITE_CONTENT: SiteContentConfig = {
  heroEyebrow: '',
  heroTitle: '',
  heroSubtitle: '',
  heroPrimaryCta: '',
  heroSecondaryCta: '',
  heroImageUrl: '',
  pillarTitle: '',
  pillarSubtitle: '',
  mentalHealthTitle: '',
  mentalHealthDescription: '',
  businessTitle: '',
  businessDescription: '',
  seminarsEyebrow: '',
  seminarsTitle: '',
  seminarsImageUrl: '',
  educationalDisclaimer: '',
  teamHeading: '',
  teamSubtitle: '',
  ctaTitle: '',
  ctaSubtitle: '',
  ctaImageUrl: '',
  contactEmail: NSANGIZA_CONTACT.email,
  contactPhone: NSANGIZA_CONTACT.phones.join(', '),
  workAddress: '',
  workingHours: '',
  socialLinkedin: NSANGIZA_CONTACT.socialLinkedin,
  socialX: NSANGIZA_CONTACT.socialX,
  socialInstagram: NSANGIZA_CONTACT.socialInstagram,
  socialFacebook: NSANGIZA_CONTACT.socialFacebook,
  socialYoutube: '',
  socialTiktok: '',
  legalLastUpdated: '',
  privacyIntro: '',
  termsIntro: '',
  aboutTitle: '',
  aboutSubtitle: '',
  aboutHeading: '',
  aboutBody: '',
  aboutHighlights: [],
  servicesTitle: '',
  servicesSubtitle: '',
  partners: [],
  testimonials: [],
};
