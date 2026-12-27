import type {
  AppointmentStatus,
  CheckInDomainScore,
  CheckInEntry,
  CheckInQuestion,
  ConsultationType,
  LanguageCode,
  ProfessionalProfile,
  ServiceCategory,
  VerificationStatus,
} from '../models/nsangizaModels';

export interface DirectoryFilterState {
  search: string;
  category: 'ALL' | ServiceCategory;
  city: string;
  language: 'ALL' | LanguageCode;
  consultationType: 'ALL' | ConsultationType;
  maxPriceRwf: number | null;
  verifiedOnly: boolean;
}

export function isCategoryVerified(
  professional: ProfessionalProfile,
  category: ServiceCategory
): boolean {
  if (category === 'MENTAL_HEALTH') {
    return professional.mentalHealthVerification === 'VERIFIED';
  }
  return professional.businessAssessmentStatus === 'VERIFIED';
}

export function isFullyVerifiedForScope(
  professional: ProfessionalProfile,
  scope: 'ALL' | ServiceCategory
): boolean {
  if (scope !== 'ALL') {
    return (
      professional.categories.includes(scope) &&
      isCategoryVerified(professional, scope)
    );
  }
  return professional.categories.some((cat) =>
    isCategoryVerified(professional, cat)
  );
}

export function filterProfessionals(
  list: ProfessionalProfile[],
  filters: DirectoryFilterState
): ProfessionalProfile[] {
  const q = filters.search.trim().toLowerCase();

  return list.filter((prof) => {
    if (prof.active === false) {
      return false;
    }

    if (
      filters.category !== 'ALL' &&
      !prof.categories.includes(filters.category)
    ) {
      return false;
    }

    if (
      filters.city !== 'ALL' &&
      prof.city.toLowerCase() !== filters.city.toLowerCase()
    ) {
      return false;
    }

    if (
      filters.language !== 'ALL' &&
      !prof.languages.includes(filters.language)
    ) {
      return false;
    }

    if (
      filters.consultationType !== 'ALL' &&
      !prof.consultationTypes.includes(filters.consultationType)
    ) {
      return false;
    }

    if (
      filters.maxPriceRwf !== null &&
      prof.priceRwf > filters.maxPriceRwf
    ) {
      return false;
    }

    if (
      filters.verifiedOnly &&
      !isFullyVerifiedForScope(prof, filters.category)
    ) {
      return false;
    }

    if (q) {
      const haystack = [
        prof.name,
        prof.title,
        prof.providerType,
        prof.city,
        ...prof.specialisations,
        prof.biography,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  });
}

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  REQUESTED: ['CONFIRMED', 'RESCHEDULED', 'CANCELLED'],
  CONFIRMED: ['RESCHEDULED', 'COMPLETED', 'CANCELLED'],
  RESCHEDULED: ['CONFIRMED', 'COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionAppointment(
  current: AppointmentStatus,
  next: AppointmentStatus
): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

export function getAllowedNextStatuses(
  current: AppointmentStatus
): AppointmentStatus[] {
  return ALLOWED_TRANSITIONS[current];
}

export function calculateCheckInAverages(entries: CheckInEntry[]): {
  avgMood: number;
  avgStress: number;
  count: number;
} {
  if (entries.length === 0) {
    return { avgMood: 0, avgStress: 0, count: 0 };
  }
  const moodSum = entries.reduce((sum, e) => sum + e.mood, 0);
  const stressSum = entries.reduce((sum, e) => sum + e.stress, 0);
  return {
    avgMood: Number((moodSum / entries.length).toFixed(1)),
    avgStress: Number((stressSum / entries.length).toFixed(1)),
    count: entries.length,
  };
}

export function formatRwf(amount: number): string {
  if (amount <= 0) return 'Free';
  return `${amount.toLocaleString('en-US')} RWF`;
}

export function verificationLabel(
  category: ServiceCategory,
  status: VerificationStatus
): string {
  const prefix =
    category === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Assessment';
  if (status === 'VERIFIED') return `${prefix}: Verified`;
  if (status === 'PENDING_REVIEW') return `${prefix}: Pending Review`;
  if (status === 'CHANGES_REQUESTED') return `${prefix}: Changes Requested`;
  if (status === 'REJECTED') return `${prefix}: Rejected`;
  return `${prefix}: Not Submitted`;
}

export function validateEmailAddress(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return null;
}

export function validateLoginIdentifier(identifier: string): string | null {
  const trimmed = identifier.trim();
  if (!trimmed) return 'Please enter your email address or username.';
  if (trimmed.includes('@')) return validateEmailAddress(trimmed);
  const normalized = trimmed.toLowerCase();
  if (normalized.length < 3) return 'Username must be at least 3 characters.';
  if (!/^[a-z0-9][a-z0-9._-]{2,59}$/.test(normalized)) {
    return 'Use 3-60 letters, numbers, dots, underscores, or hyphens; start with a letter or number.';
  }
  return null;
}

export function shouldSkipPreloader(search: string): boolean {
  try {
    return new URLSearchParams(search).get('skipLoader') === '1';
  } catch {
    return false;
  }
}

export function buildIcsContent(input: {
  title: string;
  description: string;
  location: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (optional suffix like " CAT")
  durationMinutes?: number;
}): string {
  const cleanDate = input.date.replace(/[^0-9]/g, '').slice(0, 8);
  const timeMatch = input.startTime.match(/(\d{1,2}):(\d{2})/);
  const hh = timeMatch ? Number(timeMatch[1]) : 9;
  const mm = timeMatch ? Number(timeMatch[2]) : 0;
  const duration = input.durationMinutes ?? 60;

  const pad = (n: number) => String(n).padStart(2, '0');
  const startMinutesTotal = hh * 60 + mm;
  const endMinutesTotal = (startMinutesTotal + duration) % (24 * 60);

  const dtStart = `${cleanDate}T${pad(hh)}${pad(mm)}00`;
  const dtEnd = `${cleanDate}T${pad(Math.floor(endMinutesTotal / 60))}${pad(
    endMinutesTotal % 60
  )}00`;
  const escapeText = (val: string) =>
    val.replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Nsangiza Hub//Appointments & Seminars//EN',
    'BEGIN:VEVENT',
    `UID:${cleanDate}-${pad(hh)}${pad(mm)}@www.nsangizahub.rw`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeText(input.title)}`,
    `DESCRIPTION:${escapeText(input.description)}`,
    `LOCATION:${escapeText(input.location)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function buildReflectionSummary(entries: CheckInEntry[]): string {
  const avg = calculateCheckInAverages(entries);
  if (avg.count === 0) {
    return 'Nsangiza Hub — Private Reflection Summary\nNo check-ins recorded yet.';
  }
  const lines = [
    'Nsangiza Hub — Private Reflection Summary',
    `Check-ins recorded: ${avg.count}`,
    `Average mood: ${avg.avgMood}/5 | Average stress: ${avg.avgStress}/5`,
    '',
    'Recent entries:',
    ...entries.slice(0, 5).map((entry) => {
      const tags = entry.tags && entry.tags.length > 0 ? ` [${entry.tags.join(', ')}]` : '';
      return `- ${entry.date}: Mood ${entry.mood}/5, Stress ${entry.stress}/5${tags}${
        entry.reflection ? ` — "${entry.reflection}"` : ''
      }`;
    }),
  ];
  return lines.join('\n');
}

export function calculateVerificationCounts(list: ProfessionalProfile[]): {
  mentalHealthVerified: number;
  mentalHealthPending: number;
  businessVerified: number;
  businessPending: number;
} {
  return list.reduce(
    (acc, prof) => {
      if (prof.categories.includes('MENTAL_HEALTH')) {
        if (prof.mentalHealthVerification === 'VERIFIED') acc.mentalHealthVerified += 1;
        else acc.mentalHealthPending += 1;
      }
      if (prof.categories.includes('BUSINESS_ADVISORY')) {
        if (prof.businessAssessmentStatus === 'VERIFIED') acc.businessVerified += 1;
        else acc.businessPending += 1;
      }
      return acc;
    },
    {
      mentalHealthVerified: 0,
      mentalHealthPending: 0,
      businessVerified: 0,
      businessPending: 0,
    }
  );
}

export interface RegistrationValidationInput {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  password: string;
  confirmPassword: string;
}

export function validateRegistrationInput(
  input: RegistrationValidationInput
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  const emailErr = validateEmailAddress(input.email);
  if (emailErr) errors.email = emailErr;

  const cleanPhone = input.phone.replace(/[\s\-()]/g, '');
  if (!/^\+?\d{9,15}$/.test(cleanPhone)) {
    errors.phone = 'Enter a valid phone number (e.g. +250788000000).';
  }
  if (input.city.trim().length < 2) {
    errors.city = 'Please select your district.';
  }
  if (input.password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.';
  } else if (!/[A-Za-z]/.test(input.password) || !/\d/.test(input.password)) {
    errors.password = 'Include at least one letter and one number.';
  }
  if (input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export interface PaymentConfirmationCheck {
  userConfirmedPaid?: boolean;
  professionalConfirmedReceived?: boolean;
  adminVerified?: boolean;
  transactionRef?: string;
}

/**
 * Enforces dual-side payment integrity:
 * A payment may only transition to PAID when BOTH client & professional confirm,
 * OR when an administrator verifies it with a recorded transaction reference.
 */
export function canMarkPaymentPaid(payment: PaymentConfirmationCheck): boolean {
  if (payment.userConfirmedPaid && payment.professionalConfirmedReceived) {
    return true;
  }
  if (payment.adminVerified && Boolean(payment.transactionRef?.trim())) {
    return true;
  }
  return false;
}

export function nextPaymentStatusAfterSideConfirm(
  payment: PaymentConfirmationCheck & { status: string }
): 'PAID' | 'USER_CONFIRMED' | 'PROFESSIONAL_CONFIRMED' | 'AWAITING_DUAL_CONFIRMATION' {
  if (canMarkPaymentPaid(payment)) return 'PAID';
  if (payment.userConfirmedPaid) return 'USER_CONFIRMED';
  if (payment.professionalConfirmedReceived) return 'PROFESSIONAL_CONFIRMED';
  return 'AWAITING_DUAL_CONFIRMATION';
}

export interface CounsellorEarningsSummary {
  confirmedPaidRwf: number;
  awaitingConfirmationRwf: number;
  refundedRwf: number;
  disputedCount: number;
  totalTransactions: number;
}

export function buildCounsellorEarnings(
  appointments: { id: string; professionalId: string }[],
  payments: {
    appointmentId?: string;
    professionalId?: string;
    amountRwf: number;
    status: string;
    userConfirmedPaid?: boolean;
    professionalConfirmedReceived?: boolean;
    adminVerified?: boolean;
    transactionRef?: string;
  }[],
  professionalId: string
): CounsellorEarningsSummary {
  const aptIds = new Set(
    appointments.filter((a) => a.professionalId === professionalId).map((a) => a.id)
  );
  const relevant = payments.filter(
    (p) =>
      p.professionalId === professionalId ||
      (p.appointmentId && aptIds.has(p.appointmentId))
  );

  return relevant.reduce<CounsellorEarningsSummary>(
    (acc, pay) => {
      acc.totalTransactions += 1;
      if (pay.status === 'PAID' && canMarkPaymentPaid(pay)) {
        acc.confirmedPaidRwf += pay.amountRwf;
      } else if (pay.status === 'REFUNDED') {
        acc.refundedRwf += pay.amountRwf;
      } else if (pay.status === 'DISPUTED') {
        acc.disputedCount += 1;
        acc.awaitingConfirmationRwf += pay.amountRwf;
      } else if (pay.status !== 'FAILED') {
        acc.awaitingConfirmationRwf += pay.amountRwf;
      }
      return acc;
    },
    {
      confirmedPaidRwf: 0,
      awaitingConfirmationRwf: 0,
      refundedRwf: 0,
      disputedCount: 0,
      totalTransactions: 0,
    }
  );
}

export interface CounsellorClientSummary {
  userId: string;
  userName: string;
  sessionCount: number;
  latestDate: string;
  latestAppointmentId: string;
  messageCount: number;
  confirmedPaidRwf: number;
  pendingRwf: number;
  latestStatus: AppointmentStatus;
}

export function buildCounsellorClients(
  appointments: {
    id: string;
    userId: string;
    userName: string;
    professionalId: string;
    scheduledDate: string;
    status: AppointmentStatus;
  }[],
  messages: { appointmentId: string }[],
  payments: {
    appointmentId?: string;
    amountRwf: number;
    status: string;
    userConfirmedPaid?: boolean;
    professionalConfirmedReceived?: boolean;
    adminVerified?: boolean;
    transactionRef?: string;
  }[],
  professionalId: string
): CounsellorClientSummary[] {
  const byClient = new Map<string, CounsellorClientSummary>();
  const myApts = appointments
    .filter((a) => a.professionalId === professionalId)
    .sort((a, b) => b.scheduledDate.localeCompare(a.scheduledDate));

  for (const apt of myApts) {
    const existing = byClient.get(apt.userId);
    const msgCount = messages.filter((m) => m.appointmentId === apt.id).length;
    const aptPayments = payments.filter((p) => p.appointmentId === apt.id);
    const paid = aptPayments
      .filter((p) => p.status === 'PAID' && canMarkPaymentPaid(p))
      .reduce((sum, p) => sum + p.amountRwf, 0);
    const pending = aptPayments
      .filter((p) => p.status !== 'PAID' && p.status !== 'REFUNDED' && p.status !== 'FAILED')
      .reduce((sum, p) => sum + p.amountRwf, 0);

    if (!existing) {
      byClient.set(apt.userId, {
        userId: apt.userId,
        userName: apt.userName,
        sessionCount: 1,
        latestDate: apt.scheduledDate,
        latestAppointmentId: apt.id,
        messageCount: msgCount,
        confirmedPaidRwf: paid,
        pendingRwf: pending,
        latestStatus: apt.status,
      });
    } else {
      existing.sessionCount += 1;
      existing.messageCount += msgCount;
      existing.confirmedPaidRwf += paid;
      existing.pendingRwf += pending;
    }
  }

  return Array.from(byClient.values());
}

const RWANDA_HUBS: { city: string; lat: number; lng: number }[] = [
  { city: 'Kigali', lat: -1.9441, lng: 30.0619 },
  { city: 'Huye', lat: -2.5967, lng: 29.7394 },
  { city: 'Musanze', lat: -1.4998, lng: 29.6349 },
  { city: 'Rubavu', lat: -1.6741, lng: 29.2602 },
  { city: 'Muhanga', lat: -2.0846, lng: 29.7567 },
  { city: 'Nyagatare', lat: -1.2981, lng: 30.3264 },
  { city: 'Rusizi', lat: -2.4846, lng: 28.9075 },
];

export function estimateRwandaCity(
  lat: number,
  lng: number
): { city: string; distanceKm: number } {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let best = RWANDA_HUBS[0];
  let bestDist = Number.POSITIVE_INFINITY;

  for (const hub of RWANDA_HUBS) {
    const dLat = toRad(hub.lat - lat);
    const dLng = toRad(hub.lng - lng);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat)) * Math.cos(toRad(hub.lat)) * Math.sin(dLng / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const km = 6371 * c;
    if (km < bestDist) {
      bestDist = km;
      best = hub;
    }
  }

  return { city: best.city, distanceKm: Math.round(bestDist) };
}

export function buildBrandNotificationPayload(
  kind:
    | 'BOOKING_REQUEST'
    | 'BOOKING_CONFIRMED'
    | 'MESSAGE'
    | 'PAYMENT_UPDATE'
    | 'VERIFICATION_DECISION'
    | 'INCOMING_CALL',
  detail: string
): { title: string; body: string; tag: string } {
  const titles: Record<typeof kind, string> = {
    BOOKING_REQUEST: 'Nsangiza Hub · New Booking Request',
    BOOKING_CONFIRMED: 'Nsangiza Hub · Appointment Confirmed',
    MESSAGE: 'Nsangiza Hub · New Private Message',
    PAYMENT_UPDATE: 'Nsangiza Hub · Payment Confirmation Update',
    VERIFICATION_DECISION: 'Nsangiza Hub · Verification Review Update',
    INCOMING_CALL: 'Nsangiza Hub · Live Call Ready',
  };
  return {
    title: titles[kind],
    body: detail.trim() || 'Open Nsangiza Hub to review your update.',
    tag: `nsangiza-${kind.toLowerCase()}`,
  };
}

export interface SessionIdentity {
  id: string;
  role: string;
  linkedProfessionalId?: string;
}

export interface ScopedAppointment {
  id: string;
  userId: string;
  professionalId: string;
  status: AppointmentStatus;
  callLive?: boolean;
}

/**
 * Strictly isolates private 1-to-1 chats and live calls to the exact requester
 * and the exact requested professional. Admins manage the platform only and
 * NEVER have access to private user conversations or personal accounts.
 */
export function canAccessAppointmentThread(
  session: SessionIdentity | null,
  appointment: Pick<ScopedAppointment, 'userId' | 'professionalId'>
): boolean {
  if (!session) return false;
  if (session.role === 'USER') {
    return appointment.userId === session.id;
  }
  if (session.role === 'PROFESSIONAL') {
    return (
      Boolean(session.linkedProfessionalId) &&
      appointment.professionalId === session.linkedProfessionalId
    );
  }
  // ADMIN, SUPER_ADMIN, MODERATOR, SUPERVISOR cannot read private threads
  return false;
}

export function filterAppointmentsForSession<
  T extends Pick<ScopedAppointment, 'userId' | 'professionalId'>
>(session: SessionIdentity | null, appointments: T[]): T[] {
  if (!session) return [];
  return appointments.filter((apt) => canAccessAppointmentThread(session, apt));
}

/**
 * Allows professionals to start a live video/audio call at ANY time (before,
 * during, or after the scheduled slot) for non-cancelled requests, and allows
 * the matched user to join whenever confirmed, rescheduled, live, or available.
 */
export function canLaunchCallSession(
  session: SessionIdentity | null,
  appointment: ScopedAppointment,
  professionalAvailableNow = false
): boolean {
  if (!canAccessAppointmentThread(session, appointment)) return false;
  if (appointment.status === 'CANCELLED') return false;
  if (session?.role === 'PROFESSIONAL') {
    return true;
  }
  return (
    appointment.status === 'CONFIRMED' ||
    appointment.status === 'RESCHEDULED' ||
    Boolean(appointment.callLive) ||
    professionalAvailableNow
  );
}

/**
 * Enforces idempotent message insertion so reconnects never duplicate messages.
 */
export function appendUniqueMessage<T extends { id: string; appointmentId: string }>(
  existing: T[],
  incoming: T
): T[] {
  if (existing.some((m) => m.id === incoming.id)) return existing;
  return [...existing, incoming];
}

export type PlatformArea =
  | 'ADMIN_VERIFICATION'
  | 'ADMIN_PAYMENTS'
  | 'ADMIN_STAFF'
  | 'ADMIN_SEMINARS'
  | 'ADMIN_AUDIT'
  | 'PRIVATE_USER_CHAT'
  | 'PRIVATE_CHECKINS'
  | 'PRIVATE_CALL_ROOM'
  | 'USER_ACCOUNT_IMPERSONATION';

export function canRoleAccessPlatformArea(role: string, area: PlatformArea): boolean {
  // The administrative console is reserved for SUPER_ADMIN accounts only.
  const isSuperAdmin = role === 'SUPER_ADMIN';

  if (
    area === 'ADMIN_VERIFICATION' ||
    area === 'ADMIN_PAYMENTS' ||
    area === 'ADMIN_STAFF' ||
    area === 'ADMIN_SEMINARS' ||
    area === 'ADMIN_AUDIT'
  ) {
    return isSuperAdmin;
  }
  if (area === 'USER_ACCOUNT_IMPERSONATION') {
    return false;
  }
  if (
    area === 'PRIVATE_USER_CHAT' ||
    area === 'PRIVATE_CALL_ROOM'
  ) {
    return role === 'USER' || role === 'PROFESSIONAL';
  }
  if (area === 'PRIVATE_CHECKINS') {
    return role === 'USER';
  }
  return false;
}

export interface ProfessionalEligibilityResult {
  isComplete: boolean;
  percent: number;
  completedCount: number;
  totalCount: number;
  missingItems: string[];
}

/**
 * Evaluates whether a professional has completed all mandatory profile details
 * and attached at least one credential document for each selected category.
 */
export function evaluateProfessionalEligibility(
  profile: ProfessionalProfile | undefined
): ProfessionalEligibilityResult {
  if (!profile) {
    return {
      isComplete: false,
      percent: 0,
      completedCount: 0,
      totalCount: 1,
      missingItems: ['Complete your professional profile'],
    };
  }

  const checks: { ok: boolean; label: string }[] = [
    { ok: profile.title.trim().length >= 2, label: 'Professional title' },
    { ok: profile.biography.trim().length >= 25, label: 'Biography (25+ chars)' },
    { ok: profile.city.trim().length >= 2, label: 'Rwanda district' },
    { ok: profile.qualifications.trim().length >= 4, label: 'Academic qualifications' },
    {
      ok: Boolean(profile.licenseNumber && profile.licenseNumber.trim().length >= 3),
      label: 'License / registration number',
    },
    { ok: profile.specialisations.length > 0, label: 'At least one specialisation' },
    { ok: profile.languages.length > 0, label: 'Spoken languages' },
    { ok: profile.consultationTypes.length > 0, label: 'Consultation formats' },
    { ok: profile.availabilitySlots.length > 0, label: 'Available time slots' },
    { ok: Boolean(profile.imageUrl && profile.imageUrl.trim().length > 0), label: 'Profile photo' },
  ];

  const docs = profile.credentialDocs ?? [];
  for (const cat of profile.categories) {
    checks.push({
      ok: docs.some((d) => d.category === cat),
      label:
        cat === 'MENTAL_HEALTH'
          ? 'Mental Health credential document'
          : 'Business Advisory credential document',
    });
  }

  const completedCount = checks.filter((c) => c.ok).length;
  const missingItems = checks.filter((c) => !c.ok).map((c) => c.label);
  const percent = Math.round((completedCount / Math.max(1, checks.length)) * 100);

  return {
    isComplete: missingItems.length === 0,
    percent,
    completedCount,
    totalCount: checks.length,
    missingItems,
  };
}

/**
 * Enforces that an administrator can only approve a service category after
 * inspecting and checking off EVERY submitted credential document for that category.
 */
export interface AdminApprovalOptions {
  allowDirectAdminApproval?: boolean;
  detailsReviewed?: boolean;
}

export function canAdminApproveCategory(
  docs: { id: string; category: ServiceCategory }[],
  category: ServiceCategory,
  checkedDocIds: string[],
  options?: AdminApprovalOptions
): { allowed: boolean; totalDocs: number; checkedCount: number; reason?: string } {
  const categoryDocs = docs.filter((d) => d.category === category);
  const detailsReviewed = options?.detailsReviewed === true;
  if (categoryDocs.length === 0) {
    if (options?.allowDirectAdminApproval) {
      if (detailsReviewed) {
        return {
          allowed: true,
          totalDocs: 0,
          checkedCount: 0,
        };
      }
      return {
        allowed: false,
        totalDocs: 0,
        checkedCount: 0,
        reason: 'Confirm that you reviewed all professional details before approving.',
      };
    }
    return {
      allowed: false,
      totalDocs: 0,
      checkedCount: 0,
      reason: `No ${category === 'MENTAL_HEALTH' ? 'Mental Health' : 'Business Advisory'} documents uploaded yet.`,
    };
  }
  const checkedSet = new Set(checkedDocIds);
  const checkedCount = categoryDocs.filter((d) => checkedSet.has(d.id)).length;
  if (checkedCount < categoryDocs.length) {
    return {
      allowed: false,
      totalDocs: categoryDocs.length,
      checkedCount,
      reason: `Check all ${categoryDocs.length} document(s) before approving (${checkedCount}/${categoryDocs.length} reviewed).`,
    };
  }
  if (options && !detailsReviewed) {
    return {
      allowed: false,
      totalDocs: categoryDocs.length,
      checkedCount,
      reason: 'Confirm that you reviewed all professional details before approving.',
    };
  }
  return {
    allowed: true,
    totalDocs: categoryDocs.length,
    checkedCount,
  };
}

export type CheckInTier = 'THRIVING' | 'BALANCED' | 'MODERATE_LOAD' | 'HIGH_STRAIN';

export interface CheckInEvaluationResult {
  scorePercent: number;
  mood: number;
  stress: number;
  tier: CheckInTier;
  tierLabel: string;
  summary: string;
  domainScores: CheckInDomainScore[];
  recommendations: string[];
  suggestEmergencySupport: boolean;
  questionCount: number;
}

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Deterministically picks `count` distinct active check-in questions tailored
 * to a user seed, date key, and round offset so different users (and repeat
 * check-ins) see varied sets of questions from the Admin-managed bank.
 */
export function selectDynamicCheckInQuestions(
  bank: CheckInQuestion[],
  userSeed: string,
  roundOffset = 0,
  count = 5,
  dateKey?: string
): CheckInQuestion[] {
  const active = bank.filter((q) => q.active && q.options.length >= 2);
  const pool = active.length > 0 ? active : bank.filter((q) => q.options.length >= 2);
  if (pool.length <= count) {
    return pool.slice(0, count);
  }

  const dayKey = dateKey ?? new Date().toISOString().slice(0, 10);
  const seedBase = `${userSeed || 'member'}|${dayKey}|${roundOffset}`;

  // Score every question deterministically via FNV-1a hash and sort
  const ranked = pool
    .map((q, idx) => ({
      question: q,
      key: hashSeed(`${seedBase}|${q.id}|${idx}`),
    }))
    .sort((a, b) => a.key - b.key);

  // Prefer distinct domains first for well-rounded coverage
  const picked: CheckInQuestion[] = [];
  const usedDomains = new Set<string>();

  for (const item of ranked) {
    if (picked.length >= count) break;
    if (!usedDomains.has(item.question.domain)) {
      picked.push(item.question);
      usedDomains.add(item.question.domain);
    }
  }

  // Top up if the bank has fewer than `count` distinct domains
  if (picked.length < count) {
    const pickedIds = new Set(picked.map((q) => q.id));
    for (const item of ranked) {
      if (picked.length >= count) break;
      if (!pickedIds.has(item.question.id)) {
        picked.push(item.question);
        pickedIds.add(item.question.id);
      }
    }
  }

  return picked;
}

/**
 * Evaluates a completed set of multiple-choice check-in answers into a 0–100
 * wellbeing score, tier classification, domain breakdown, 1–5 mood/stress
 * equivalents (for trend charting), and tailored recommendations.
 */
export function evaluateCheckInResult(
  answers: Record<string, string>,
  questions: CheckInQuestion[]
): CheckInEvaluationResult {
  const answered = questions
    .map((q) => {
      const selectedId = answers[q.id];
      const option = q.options.find((o) => o.id === selectedId);
      if (!option) return null;
      return { question: q, option };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (answered.length === 0) {
    return {
      scorePercent: 0,
      mood: 3,
      stress: 3,
      tier: 'BALANCED',
      tierLabel: 'Incomplete',
      summary: 'Answer the questions to receive your personalised wellbeing snapshot.',
      domainScores: [],
      recommendations: [],
      suggestEmergencySupport: false,
      questionCount: 0,
    };
  }

  const maxScorePerQ = 4;
  const minScorePerQ = 1;
  const totalRaw = answered.reduce((sum, item) => sum + item.option.score, 0);
  const minPossible = answered.length * minScorePerQ;
  const maxPossible = answered.length * maxScorePerQ;
  const ratio =
    maxPossible > minPossible
      ? (totalRaw - minPossible) / (maxPossible - minPossible)
      : 0.5;
  const scorePercent = Math.round(Math.max(0, Math.min(100, ratio * 100)));

  // Map 0–100 cleanly into 1–5 mood and inverted stress equivalents for the chart
  const mood = Math.max(1, Math.min(5, Math.round(1 + ratio * 4)));
  const stress = Math.max(1, Math.min(5, Math.round(5 - ratio * 4)));

  // Group scores by domain (lowest domains sorted first so priorities stand out)
  const domainAgg = new Map<string, { sum: number; count: number }>();
  for (const item of answered) {
    const prev = domainAgg.get(item.question.domain) ?? { sum: 0, count: 0 };
    domainAgg.set(item.question.domain, {
      sum: prev.sum + item.option.score,
      count: prev.count + 1,
    });
  }

  const domainScores: CheckInDomainScore[] = Array.from(domainAgg.entries())
    .map(([domain, { sum, count }]) => {
      const avgRatio = (sum / count - 1) / 3;
      return {
        domain,
        percent: Math.round(Math.max(0, Math.min(100, avgRatio * 100))),
      };
    })
    .sort((a, b) => a.percent - b.percent);

  // Build tailored recommendations starting from the lowest-scoring answers
  const prioritizedGuidance = [...answered]
    .sort((a, b) => a.option.score - b.option.score)
    .map((item) => item.option.guidance?.trim())
    .filter((g): g is string => Boolean(g));

  const uniqueRecommendations = Array.from(new Set(prioritizedGuidance)).slice(0, 3);

  let tier: CheckInTier;
  let tierLabel: string;
  let summary: string;
  let suggestEmergencySupport = false;

  if (scorePercent >= 78) {
    tier = 'THRIVING';
    tierLabel = 'Thriving & Steady';
    summary =
      'Your answers point to steady energy, grounded emotions, and healthy resilience today. Keep nurturing what is working well for you.';
  } else if (scorePercent >= 55) {
    tier = 'BALANCED';
    tierLabel = 'Balanced with Mild Load';
    summary =
      'You are carrying your day reasonably well, with one or two areas that could use lighter pacing or a brief pause to recharge.';
  } else if (scorePercent >= 32) {
    tier = 'MODERATE_LOAD';
    tierLabel = 'Elevated Strain';
    summary =
      'Several areas feel stretched right now. Prioritising rest, gentle breathing, and a supportive conversation can help ease the load.';
  } else {
    tier = 'HIGH_STRAIN';
    tierLabel = 'Needs Extra Care';
    summary =
      'Today looks especially heavy across multiple areas. You do not have to navigate this alone — consider reaching out to a verified counsellor or trusted support line.';
    suggestEmergencySupport = true;
  }

  const fallbackRecs: Record<CheckInTier, string> = {
    THRIVING: 'Note one routine that supported your calm today so you can reuse it on busier days.',
    BALANCED: 'Take a 5-minute break away from screens and check in with your breathing this afternoon.',
    MODERATE_LOAD: 'Try the Breathing Pacer and simplify your non-urgent tasks for the rest of today.',
    HIGH_STRAIN: 'Reach out privately to a verified mental-health professional or call RBC Mental Health Hotline (114).',
  };

  if (uniqueRecommendations.length === 0) {
    uniqueRecommendations.push(fallbackRecs[tier]);
  }

  return {
    scorePercent,
    mood,
    stress,
    tier,
    tierLabel,
    summary,
    domainScores,
    recommendations: uniqueRecommendations,
    suggestEmergencySupport,
    questionCount: answered.length,
  };
}





