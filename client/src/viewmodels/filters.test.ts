import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_PROFESSIONALS } from '../models/nsangizaModels';
import {
  appendUniqueMessage,
  buildBrandNotificationPayload,
  buildCounsellorClients,
  buildCounsellorEarnings,
  buildIcsContent,
  buildReflectionSummary,
  calculateCheckInAverages,
  calculateVerificationCounts,
  canAccessAppointmentThread,
  canAdminApproveCategory,
  canLaunchCallSession,
  canMarkPaymentPaid,
  canRoleAccessPlatformArea,
  canTransitionAppointment,
  estimateRwandaCity,
  evaluateCheckInResult,
  evaluateProfessionalEligibility,
  filterAppointmentsForSession,
  filterProfessionals,
  formatRwf,
  isCategoryVerified,
  nextPaymentStatusAfterSideConfirm,
  selectDynamicCheckInQuestions,
  validateEmailAddress,
  validateRegistrationInput,
  verificationLabel,
} from './filters';

test('filterProfessionals filters by category, city, language, consultation type, price, and verification', () => {
  const mhKigali = filterProfessionals(INITIAL_PROFESSIONALS, {
    search: '',
    category: 'MENTAL_HEALTH',
    city: 'Kigali',
    language: 'rw',
    consultationType: 'VIDEO',
    maxPriceRwf: 30000,
    verifiedOnly: true,
  });
  assert.equal(mhKigali.length, 1);
  assert.equal(mhKigali[0].id, 'prof-1');

  const bizVerified = filterProfessionals(INITIAL_PROFESSIONALS, {
    search: '',
    category: 'BUSINESS_ADVISORY',
    city: 'ALL',
    language: 'ALL',
    consultationType: 'ALL',
    maxPriceRwf: null,
    verifiedOnly: true,
  });
  assert.equal(bizVerified.length, 2);

  // Dual-category professional (prof-5) is verified for BUSINESS_ADVISORY but NOT MENTAL_HEALTH
  const prof5 = INITIAL_PROFESSIONALS.find((p) => p.id === 'prof-5')!;
  assert.equal(isCategoryVerified(prof5, 'BUSINESS_ADVISORY'), true);
  assert.equal(isCategoryVerified(prof5, 'MENTAL_HEALTH'), false);
});

test('canTransitionAppointment enforces valid appointment state machine transitions', () => {
  assert.equal(canTransitionAppointment('REQUESTED', 'CONFIRMED'), true);
  assert.equal(canTransitionAppointment('REQUESTED', 'CANCELLED'), true);
  assert.equal(canTransitionAppointment('REQUESTED', 'COMPLETED'), false);
  assert.equal(canTransitionAppointment('CONFIRMED', 'COMPLETED'), true);
  assert.equal(canTransitionAppointment('COMPLETED', 'CANCELLED'), false);
  assert.equal(canTransitionAppointment('CANCELLED', 'CONFIRMED'), false);
});

test('calculateCheckInAverages computes rounded averages safely', () => {
  assert.deepEqual(calculateCheckInAverages([]), {
    avgMood: 0,
    avgStress: 0,
    count: 0,
  });

  assert.deepEqual(
    calculateCheckInAverages([
      { id: '1', date: '2026-12-20', mood: 3, stress: 4, reflection: '' },
      { id: '2', date: '2026-12-21', mood: 5, stress: 2, reflection: '' },
    ]),
    { avgMood: 4, avgStress: 3, count: 2 }
  );
});

test('formatRwf, verificationLabel, and validateEmailAddress format accurately', () => {
  assert.equal(formatRwf(0), 'Free');
  assert.equal(formatRwf(25000), '25,000 RWF');
  assert.equal(
    verificationLabel('MENTAL_HEALTH', 'PENDING_REVIEW'),
    'Mental Health: Pending Review'
  );
  assert.equal(
    verificationLabel('BUSINESS_ADVISORY', 'VERIFIED'),
    'Business Assessment: Verified'
  );
  assert.equal(
    verificationLabel('MENTAL_HEALTH', 'CHANGES_REQUESTED'),
    'Mental Health: Changes Requested'
  );
  assert.equal(validateEmailAddress('demo@nsangiza.rw'), null);
  assert.ok(validateEmailAddress('bad'));
});

test('buildIcsContent, buildReflectionSummary, and calculateVerificationCounts work reliably', () => {
  const ics = buildIcsContent({
    title: 'Session with Dr. Aline',
    description: 'Stress support, private',
    location: 'LiveKit Video',
    date: '2026-12-29',
    startTime: '14:30 CAT',
    durationMinutes: 60,
  });
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('DTSTART:20261229T143000'));
  assert.ok(ics.includes('DTEND:20261229T153000'));
  assert.ok(ics.includes('SUMMARY:Session with Dr. Aline'));

  const summary = buildReflectionSummary([
    {
      id: 'c1',
      date: '2026-12-22',
      mood: 4,
      stress: 2,
      reflection: 'Slept well',
      tags: ['Calm'],
    },
  ]);
  assert.ok(summary.includes('Average mood: 4/5'));
  assert.ok(summary.includes('[Calm]'));

  const counts = calculateVerificationCounts(INITIAL_PROFESSIONALS);
  assert.equal(counts.mentalHealthVerified, 2);
  assert.equal(counts.mentalHealthPending, 2);
  assert.equal(counts.businessVerified, 2);
  assert.equal(counts.businessPending, 0);
});

test('validateRegistrationInput validates name, email, phone, city, and matching strong passwords', () => {
  const invalid = validateRegistrationInput({
    fullName: 'A',
    email: 'invalid',
    phone: '123',
    city: '',
    password: 'short',
    confirmPassword: 'other',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.email);
  assert.ok(invalid.phone);
  assert.ok(invalid.city);
  assert.ok(invalid.password);
  assert.ok(invalid.confirmPassword);

  const valid = validateRegistrationInput({
    fullName: 'Keza Marie',
    email: 'keza@example.rw',
    phone: '+250788123456',
    city: 'Kigali',
    password: 'SafePassword1',
    confirmPassword: 'SafePassword1',
  });
  assert.deepEqual(valid, {});
});

test('dual-side payment confirmation enforces both client and professional verification before PAID', () => {
  assert.equal(
    canMarkPaymentPaid({ userConfirmedPaid: true, professionalConfirmedReceived: false }),
    false
  );
  assert.equal(
    canMarkPaymentPaid({ userConfirmedPaid: false, professionalConfirmedReceived: true }),
    false
  );
  assert.equal(
    canMarkPaymentPaid({ userConfirmedPaid: true, professionalConfirmedReceived: true }),
    true
  );
  assert.equal(
    canMarkPaymentPaid({ adminVerified: true, transactionRef: '' }),
    false
  );
  assert.equal(
    canMarkPaymentPaid({ adminVerified: true, transactionRef: 'MOMO-984312' }),
    true
  );

  assert.equal(
    nextPaymentStatusAfterSideConfirm({
      status: 'AWAITING_DUAL_CONFIRMATION',
      userConfirmedPaid: true,
      professionalConfirmedReceived: false,
    }),
    'USER_CONFIRMED'
  );
  assert.equal(
    nextPaymentStatusAfterSideConfirm({
      status: 'USER_CONFIRMED',
      userConfirmedPaid: true,
      professionalConfirmedReceived: true,
    }),
    'PAID'
  );
});

test('buildCounsellorEarnings and buildCounsellorClients keep unverified payments out of paid total', () => {
  const appointments = [
    {
      id: 'a1',
      userId: 'u1',
      userName: 'Client One',
      professionalId: 'prof-1',
      scheduledDate: '2026-12-20',
      status: 'COMPLETED' as const,
    },
    {
      id: 'a2',
      userId: 'u1',
      userName: 'Client One',
      professionalId: 'prof-1',
      scheduledDate: '2026-12-29',
      status: 'CONFIRMED' as const,
    },
  ];
  const payments = [
    {
      appointmentId: 'a1',
      professionalId: 'prof-1',
      amountRwf: 25000,
      status: 'PAID',
      userConfirmedPaid: true,
      professionalConfirmedReceived: true,
    },
    {
      appointmentId: 'a2',
      professionalId: 'prof-1',
      amountRwf: 25000,
      status: 'PAID', // intentionally unconfirmed to ensure guard holds
      userConfirmedPaid: true,
      professionalConfirmedReceived: false,
    },
    {
      appointmentId: 'a2',
      professionalId: 'prof-1',
      amountRwf: 10000,
      status: 'REFUNDED',
    },
  ];

  const earnings = buildCounsellorEarnings(appointments, payments, 'prof-1');
  assert.equal(earnings.confirmedPaidRwf, 25000);
  assert.equal(earnings.refundedRwf, 10000);

  const clients = buildCounsellorClients(
    appointments,
    [{ appointmentId: 'a1' }, { appointmentId: 'a2' }],
    payments,
    'prof-1'
  );
  assert.equal(clients.length, 1);
  assert.equal(clients[0].sessionCount, 2);
  assert.equal(clients[0].messageCount, 2);
  assert.equal(clients[0].confirmedPaidRwf, 25000);
});

test('estimateRwandaCity and buildBrandNotificationPayload resolve accurately', () => {
  const kigali = estimateRwandaCity(-1.95, 30.06);
  assert.equal(kigali.city, 'Kigali');
  assert.ok(kigali.distanceKm <= 5);

  const huye = estimateRwandaCity(-2.6, 29.74);
  assert.equal(huye.city, 'Huye');

  const notice = buildBrandNotificationPayload(
    'BOOKING_REQUEST',
    'New video consultation requested for 29 Dec.'
  );
  assert.ok(notice.title.includes('Nsangiza Hub'));
  assert.ok(notice.body.includes('29 Dec'));
});

test('private 1-to-1 chat isolation and admin boundaries block unauthorized access', () => {
  const aptA = {
    id: 'apt-A',
    userId: 'user-1',
    professionalId: 'prof-1',
    status: 'REQUESTED' as const,
  };
  const aptB = {
    id: 'apt-B',
    userId: 'user-2',
    professionalId: 'prof-2',
    status: 'CONFIRMED' as const,
  };

  const user1 = { id: 'user-1', role: 'USER' };
  const prof1 = { id: 'u-prof-1', role: 'PROFESSIONAL', linkedProfessionalId: 'prof-1' };
  const admin = { id: 'adm-1', role: 'ADMIN' };

  assert.equal(canAccessAppointmentThread(user1, aptA), true);
  assert.equal(canAccessAppointmentThread(user1, aptB), false);
  assert.equal(canAccessAppointmentThread(prof1, aptA), true);
  assert.equal(canAccessAppointmentThread(prof1, aptB), false);
  // Admin cannot read private user/professional chats
  assert.equal(canAccessAppointmentThread(admin, aptA), false);
  assert.equal(canAccessAppointmentThread(admin, aptB), false);

  assert.equal(filterAppointmentsForSession(user1, [aptA, aptB]).length, 1);
  assert.equal(filterAppointmentsForSession(admin, [aptA, aptB]).length, 0);

  // Professionals can start calls before, during, or after scheduled time on non-cancelled requests
  assert.equal(canLaunchCallSession(prof1, aptA, false), true);
  assert.equal(canLaunchCallSession(prof1, { ...aptA, status: 'COMPLETED' }, false), true);
  assert.equal(canLaunchCallSession(prof1, { ...aptA, status: 'CANCELLED' }, true), false);
  // User can join early when professional is availableNow or call is live
  assert.equal(canLaunchCallSession(user1, aptA, false), false);
  assert.equal(canLaunchCallSession(user1, aptA, true), true);
  assert.equal(canLaunchCallSession(user1, { ...aptA, callLive: true }, false), true);
  // Admin cannot enter private call rooms
  assert.equal(canLaunchCallSession(admin, aptA, true), false);

  // Idempotent message append prevents duplicates on reconnect
  const m1 = { id: 'm1', appointmentId: 'apt-A' };
  assert.equal(appendUniqueMessage([m1], m1).length, 1);
  assert.equal(appendUniqueMessage([m1], { id: 'm2', appointmentId: 'apt-A' }).length, 2);

  // Only Super Admin can reach the administrative console areas
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'ADMIN_VERIFICATION'), true);
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'ADMIN_PAYMENTS'), true);
  assert.equal(canRoleAccessPlatformArea('ADMIN', 'ADMIN_VERIFICATION'), false);
  assert.equal(canRoleAccessPlatformArea('ADMIN', 'ADMIN_PAYMENTS'), false);
  assert.equal(canRoleAccessPlatformArea('MODERATOR', 'ADMIN_AUDIT'), false);
  assert.equal(canRoleAccessPlatformArea('SUPERVISOR', 'ADMIN_STAFF'), false);
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'PRIVATE_USER_CHAT'), false);
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'PRIVATE_CHECKINS'), false);
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'PRIVATE_CALL_ROOM'), false);
  assert.equal(canRoleAccessPlatformArea('SUPER_ADMIN', 'USER_ACCOUNT_IMPERSONATION'), false);
  assert.equal(canRoleAccessPlatformArea('ADMIN', 'USER_ACCOUNT_IMPERSONATION'), false);
});

test('ALL_RWANDA_DISTRICTS includes all 30 unique official Rwanda districts', async () => {
  const { ALL_RWANDA_DISTRICTS, RWANDA_DISTRICTS_BY_PROVINCE } = await import(
    '../models/rwandaLocations.ts'
  );
  assert.equal(RWANDA_DISTRICTS_BY_PROVINCE.length, 5);
  assert.equal(ALL_RWANDA_DISTRICTS.length, 30);
  assert.equal(new Set(ALL_RWANDA_DISTRICTS).size, 30);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Gasabo'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Kicukiro'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Nyarugenge'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Huye'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Musanze'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Rubavu'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Nyagatare'), true);
  assert.equal(ALL_RWANDA_DISTRICTS.includes('Rusizi'), true);
});

test('client routes map public pages to clean paths on the canonical domain', async () => {
  const { SITE_URL, pageFromPathname, pathForPage, absoluteSiteUrl } = await import(
    '../services/routes.ts'
  );
  assert.equal(SITE_URL, 'https://www.nsangizahub.rw');
  assert.equal(pageFromPathname('/'), 'home');
  assert.equal(pageFromPathname('/about'), 'about');
  assert.equal(pageFromPathname('/services/'), 'services');
  assert.equal(pageFromPathname('/directory'), 'directory');
  assert.equal(pageFromPathname('/resources'), 'resources');
  assert.equal(pageFromPathname('/privacy'), 'privacy');
  assert.equal(pageFromPathname('/terms'), 'terms');
  assert.equal(pageFromPathname('/workspace'), 'workspace');
  assert.equal(pageFromPathname('/unknown-path'), 'home');
  assert.equal(pathForPage('directory'), '/directory');
  assert.equal(absoluteSiteUrl('/directory'), 'https://www.nsangizahub.rw/directory');
  assert.equal(absoluteSiteUrl('/'), 'https://www.nsangizahub.rw/');
});

test('optimizeCloudinaryUrl injects f_auto,q_auto transformations and ignores non-Cloudinary URLs', async () => {
  const { optimizeCloudinaryUrl } = await import('../services/cloudinary.ts');
  const raw = 'https://res.cloudinary.com/demo/image/upload/v123456/nsangiza/hero.jpg';
  const optimized = optimizeCloudinaryUrl(raw, 800);
  assert.equal(
    optimized,
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_800,c_limit/v123456/nsangiza/hero.jpg'
  );
  // Idempotent if already transformed
  assert.equal(optimizeCloudinaryUrl(optimized, 800), optimized);
  // Local/non-Cloudinary assets untouched
  assert.equal(optimizeCloudinaryUrl('/src/assets/hero.jpg', 800), '/src/assets/hero.jpg');
});

test('filterProfessionals hides suspended professionals while preserving active profiles', () => {
  const suspended = INITIAL_PROFESSIONALS.map((p, idx) =>
    idx === 0 ? { ...p, active: false } : p
  );
  const result = filterProfessionals(suspended, {
    search: '',
    category: 'ALL',
    city: 'ALL',
    language: 'ALL',
    consultationType: 'ALL',
    maxPriceRwf: null,
    verifiedOnly: false,
  });
  assert.equal(result.some((p) => p.id === INITIAL_PROFESSIONALS[0].id), false);
  assert.equal(result.length, INITIAL_PROFESSIONALS.length - 1);
});

test('INITIAL_MANAGED_USERS and DEFAULT_SITE_CONTENT are properly populated', async () => {
  const { DEFAULT_SITE_CONTENT, INITIAL_MANAGED_USERS } = await import(
    '../models/nsangizaModels.ts'
  );
  assert.equal(INITIAL_MANAGED_USERS.length, 3);
  assert.equal(INITIAL_MANAGED_USERS.some((u) => u.role === 'ADMIN'), true);
  assert.equal(INITIAL_MANAGED_USERS.some((u) => u.role === 'PROFESSIONAL'), true);
  assert.equal(INITIAL_MANAGED_USERS.some((u) => u.role === 'USER'), true);
  assert.ok(DEFAULT_SITE_CONTENT.heroTitle.length > 5);
  assert.ok(DEFAULT_SITE_CONTENT.heroImageUrl.length > 0);
  assert.ok(DEFAULT_SITE_CONTENT.contactEmail.includes('@'));
  assert.ok(DEFAULT_SITE_CONTENT.workAddress.length > 5);
  assert.ok(DEFAULT_SITE_CONTENT.legalLastUpdated.length > 4);
});

test('evaluateProfessionalEligibility detects missing license and credential documents', () => {
  const prof1 = INITIAL_PROFESSIONALS.find((p) => p.id === 'prof-1')!;
  const incomplete = evaluateProfessionalEligibility({
    ...prof1,
    licenseNumber: '',
    credentialDocs: [],
  });
  assert.equal(incomplete.isComplete, false);
  assert.ok(incomplete.missingItems.some((m) => m.includes('License')));
  assert.ok(incomplete.missingItems.some((m) => m.includes('Mental Health credential')));

  const complete = evaluateProfessionalEligibility({
    ...prof1,
    licenseNumber: 'RW-PSY-1042',
    biography: 'Experienced licensed psychologist supporting youth and adults across Rwanda.',
    qualifications: 'MSc Clinical Psychology, University of Rwanda',
    imageUrl: 'https://res.cloudinary.com/demo/image/upload/v1/pro.jpg',
    credentialDocs: [
      {
        id: 'd1',
        docType: 'Practice License',
        fileName: 'License.pdf',
        category: 'MENTAL_HEALTH',
        uploadedAt: '2026-12-23',
      },
    ],
  });
  assert.equal(complete.isComplete, true);
  assert.equal(complete.percent, 100);
  assert.deepEqual(complete.missingItems, []);
});

test('canAdminApproveCategory blocks approval until every document in category is checked', () => {
  const noDocs = canAdminApproveCategory([], 'MENTAL_HEALTH', []);
  assert.equal(noDocs.allowed, false);
  assert.equal(noDocs.totalDocs, 0);

  const docs = [
    { id: 'doc-1', category: 'MENTAL_HEALTH' as const },
    { id: 'doc-2', category: 'MENTAL_HEALTH' as const },
    { id: 'doc-3', category: 'BUSINESS_ADVISORY' as const },
  ];

  const partial = canAdminApproveCategory(docs, 'MENTAL_HEALTH', ['doc-1']);
  assert.equal(partial.allowed, false);
  assert.equal(partial.checkedCount, 1);
  assert.equal(partial.totalDocs, 2);

  const full = canAdminApproveCategory(docs, 'MENTAL_HEALTH', ['doc-1', 'doc-2']);
  assert.equal(full.allowed, true);
  assert.equal(full.checkedCount, 2);

  const bizUnchecked = canAdminApproveCategory(docs, 'BUSINESS_ADVISORY', ['doc-1', 'doc-2']);
  assert.equal(bizUnchecked.allowed, false);
  assert.equal(bizUnchecked.totalDocs, 1);
});

test('DEFAULT_PRIVACY_SECTIONS, DEFAULT_TERMS_SECTIONS, and About/Services site content defaults are complete', async () => {
  const {
    DEFAULT_PRIVACY_SECTIONS,
    DEFAULT_TERMS_SECTIONS,
    DEFAULT_SITE_CONTENT,
    EMERGENCY_CONTACTS,
  } = await import('../models/nsangizaModels.ts');

  assert.ok(DEFAULT_PRIVACY_SECTIONS.length >= 6);
  assert.ok(DEFAULT_TERMS_SECTIONS.length >= 6);
  assert.equal(
    new Set(DEFAULT_PRIVACY_SECTIONS.map((s) => s.id)).size,
    DEFAULT_PRIVACY_SECTIONS.length
  );
  assert.equal(
    new Set(DEFAULT_TERMS_SECTIONS.map((s) => s.id)).size,
    DEFAULT_TERMS_SECTIONS.length
  );
  assert.ok(
    DEFAULT_PRIVACY_SECTIONS.every(
      (s) => s.title.trim() && ((s.paragraphs?.length ?? 0) > 0 || (s.items?.length ?? 0) > 0)
    )
  );
  assert.ok(
    DEFAULT_TERMS_SECTIONS.every(
      (s) => s.title.trim() && ((s.paragraphs?.length ?? 0) > 0 || (s.items?.length ?? 0) > 0)
    )
  );
  assert.ok(DEFAULT_SITE_CONTENT.aboutTitle.trim().length > 0);
  assert.ok(DEFAULT_SITE_CONTENT.aboutHighlights.length >= 2);
  assert.ok(DEFAULT_SITE_CONTENT.servicesTitle.trim().length > 0);
  assert.ok(EMERGENCY_CONTACTS.length >= 2);
});

test('buildSystemReportSummary computes platform KPIs accurately and excludes unverified paid totals', async () => {
  const { buildSystemReportSummary } = await import('../services/platformReportsPdf.ts');
  const { INITIAL_MANAGED_USERS, EMERGENCY_CONTACTS } = await import(
    '../models/nsangizaModels.ts'
  );

  const summary = buildSystemReportSummary({
    users: [
      ...INITIAL_MANAGED_USERS,
      {
        id: 'u-susp',
        name: 'Paused Member',
        email: 'paused@nsangizahub.rw',
        phone: '+250788000000',
        district: 'Huye',
        role: 'USER',
        status: 'SUSPENDED',
        createdAt: '2026-12-23',
      },
    ],
    professionals: INITIAL_PROFESSIONALS,
    staffProfiles: [
      {
        id: 'st-1',
        fullName: 'Staff One',
        roleTitle: 'Lead',
        department: 'Ops',
        bio: 'Bio',
        published: true,
        updatedAt: '2026-12-23',
      },
      {
        id: 'st-2',
        fullName: 'Staff Two',
        roleTitle: 'Coord',
        department: 'Ops',
        bio: 'Bio',
        published: false,
        updatedAt: '2026-12-23',
      },
    ],
    seminars: [],
    resources: [],
    books: [],
    emergencyContacts: EMERGENCY_CONTACTS,
    payments: [
      {
        id: 'p1',
        reference: 'REF-1',
        purpose: 'CONSULTATION',
        itemTitle: 'Session 1',
        amountRwf: 25000,
        status: 'PAID',
        userConfirmedPaid: true,
        professionalConfirmedReceived: true,
        providerNote: 'OK',
        createdAt: '2026-12-23',
      },
      {
        id: 'p2',
        reference: 'REF-2',
        purpose: 'CONSULTATION',
        itemTitle: 'Session 2',
        amountRwf: 30000,
        status: 'PAID', // intentionally unconfirmed
        userConfirmedPaid: true,
        professionalConfirmedReceived: false,
        providerNote: 'Pending',
        createdAt: '2026-12-23',
      },
      {
        id: 'p3',
        reference: 'REF-3',
        purpose: 'CONSULTATION',
        itemTitle: 'Session 3',
        amountRwf: 15000,
        status: 'AWAITING_DUAL_CONFIRMATION',
        userConfirmedPaid: false,
        professionalConfirmedReceived: false,
        providerNote: 'Waiting',
        createdAt: '2026-12-23',
      },
    ],
    auditLogs: [],
  });

  assert.equal(summary.totalUsers, 4);
  assert.equal(summary.activeUsers, 3);
  assert.equal(summary.suspendedUsers, 1);
  assert.equal(summary.roleCounts.USER, 2);
  assert.equal(summary.publishedStaff, 1);
  assert.equal(summary.confirmedPaidCount, 1);
  assert.equal(summary.confirmedPaidRwf, 25000);
  assert.equal(summary.pendingPaymentsRwf, 15000);
  assert.equal(summary.emergencyContactsCount, EMERGENCY_CONTACTS.length);
});

test('shareLinks resolves absolute og:image URLs and builds shareable deep links', async () => {
  const { buildShareUrl, buildSocialShareLinks, resolveAbsoluteOgImage } = await import(
    '../services/shareLinks.ts'
  );

  const origin = 'https://nsangizahub.rw';
  // Uploaded Cloudinary image gets optimized to w_1200 for crisp social cards
  assert.equal(
    resolveAbsoluteOgImage(
      'https://res.cloudinary.com/demo/image/upload/v1/resource-cover.jpg',
      origin
    ),
    'https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1200,c_limit/v1/resource-cover.jpg'
  );
  // Relative image resolves to absolute URL
  assert.equal(
    resolveAbsoluteOgImage('/uploads/book-cover.png', origin),
    'https://nsangizahub.rw/uploads/book-cover.png'
  );
  // Empty or data URL falls back safely to the 1200x630 brand OG card
  assert.equal(resolveAbsoluteOgImage('', origin), 'https://nsangizahub.rw/og-image.jpg');
  assert.equal(
    resolveAbsoluteOgImage('data:image/jpeg;base64,abc123', origin),
    'https://nsangizahub.rw/og-image.jpg'
  );
  // Default origin is the canonical www domain
  assert.equal(resolveAbsoluteOgImage(''), 'https://www.nsangizahub.rw/og-image.jpg');
  assert.equal(
    buildShareUrl('resource', 'res-1'),
    'https://www.nsangizahub.rw/?resource=res-1'
  );

  const shareUrl = buildShareUrl('resource', 'res-1', origin);
  assert.equal(shareUrl, 'https://nsangizahub.rw/?resource=res-1');
  const social = buildSocialShareLinks(shareUrl, 'Managing Stress');
  assert.ok(social.whatsapp.includes('wa.me'));
  assert.ok(social.linkedin.includes('linkedin.com'));
  assert.ok(social.twitter.includes('twitter.com'));
});

test('selectDynamicCheckInQuestions picks 5 varied domain-distinct questions per user/round', async () => {
  const { DEFAULT_CHECKIN_QUESTIONS } = await import('../models/nsangizaModels.ts');

  const userASet = selectDynamicCheckInQuestions(
    DEFAULT_CHECKIN_QUESTIONS,
    'user-alpha',
    0,
    5,
    '2026-12-25'
  );
  const userARound2 = selectDynamicCheckInQuestions(
    DEFAULT_CHECKIN_QUESTIONS,
    'user-alpha',
    1,
    5,
    '2026-12-25'
  );
  const userBSet = selectDynamicCheckInQuestions(
    DEFAULT_CHECKIN_QUESTIONS,
    'user-beta',
    0,
    5,
    '2026-12-25'
  );

  assert.equal(userASet.length, 5);
  assert.equal(new Set(userASet.map((q) => q.id)).size, 5);
  assert.equal(new Set(userASet.map((q) => q.domain)).size, 5);

  // Deterministic for same seed/round/date
  const userARepeat = selectDynamicCheckInQuestions(
    DEFAULT_CHECKIN_QUESTIONS,
    'user-alpha',
    0,
    5,
    '2026-12-25'
  );
  assert.deepEqual(
    userASet.map((q) => q.id),
    userARepeat.map((q) => q.id)
  );

  // Different rounds and different users yield different sets
  assert.notDeepEqual(
    userASet.map((q) => q.id),
    userARound2.map((q) => q.id)
  );
  assert.notDeepEqual(
    userASet.map((q) => q.id),
    userBSet.map((q) => q.id)
  );

  // Gracefully handles banks with fewer than 5 active questions
  const smallBank = DEFAULT_CHECKIN_QUESTIONS.slice(0, 3);
  assert.equal(selectDynamicCheckInQuestions(smallBank, 'u1', 0, 5, '2026-12-25').length, 3);
});

test('evaluateCheckInResult computes accurate score, tier, domain order, and high-strain alert', async () => {
  const { DEFAULT_CHECKIN_QUESTIONS } = await import('../models/nsangizaModels.ts');
  const five = DEFAULT_CHECKIN_QUESTIONS.slice(0, 5);

  // All top answers (score 4) -> 100%, THRIVING, no emergency alert
  const bestAnswers: Record<string, string> = {};
  for (const q of five) {
    bestAnswers[q.id] = q.options.find((o) => o.score === 4)!.id;
  }
  const best = evaluateCheckInResult(bestAnswers, five);
  assert.equal(best.scorePercent, 100);
  assert.equal(best.tier, 'THRIVING');
  assert.equal(best.mood, 5);
  assert.equal(best.stress, 1);
  assert.equal(best.suggestEmergencySupport, false);
  assert.equal(best.domainScores.length, 5);

  // All lowest answers (score 1) -> 0%, HIGH_STRAIN, emergency alert suggested
  const lowAnswers: Record<string, string> = {};
  for (const q of five) {
    lowAnswers[q.id] = q.options.find((o) => o.score === 1)!.id;
  }
  const low = evaluateCheckInResult(lowAnswers, five);
  assert.equal(low.scorePercent, 0);
  assert.equal(low.tier, 'HIGH_STRAIN');
  assert.equal(low.mood, 1);
  assert.equal(low.stress, 5);
  assert.equal(low.suggestEmergencySupport, true);
  assert.ok(low.recommendations.length >= 1);

  // Mixed answers -> lowest domain sorted first
  const mixedAnswers: Record<string, string> = { ...bestAnswers };
  mixedAnswers[five[2].id] = five[2].options.find((o) => o.score === 1)!.id;
  const mixed = evaluateCheckInResult(mixedAnswers, five);
  assert.equal(mixed.domainScores[0].domain, five[2].domain);
  assert.equal(mixed.domainScores[0].percent, 0);
  assert.equal(mixed.scorePercent, 80);
});


