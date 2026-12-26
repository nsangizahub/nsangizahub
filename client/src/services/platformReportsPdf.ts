import { jsPDF } from 'jspdf';
import type {
  AppointmentItem,
  AuditLogEntry,
  BookItem,
  EducationalResource,
  EmergencyContact,
  ManagedUserRecord,
  PaymentRecord,
  ProfessionalProfile,
  PublicStaffProfile,
  SeminarItem,
  SiteContentConfig,
} from '../models/nsangizaModels';
import type { CounsellorClientSummary } from '../viewmodels/filters';
import {
  calculateVerificationCounts,
  canMarkPaymentPaid,
  evaluateProfessionalEligibility,
  formatRwf,
} from '../viewmodels/filters';
import { drawPdfBrandLogo, loadPdfBrandLogo } from './pdfLogo';

export interface SystemReportSummary {
  totalUsers: number;
  activeUsers: number;
  suspendedUsers: number;
  roleCounts: Record<string, number>;
  totalProfessionals: number;
  activeProfessionals: number;
  mentalHealthVerified: number;
  mentalHealthPending: number;
  businessVerified: number;
  businessPending: number;
  publishedStaff: number;
  seminarsCount: number;
  articlesCount: number;
  booksCount: number;
  emergencyContactsCount: number;
  totalPayments: number;
  confirmedPaidCount: number;
  confirmedPaidRwf: number;
  pendingPaymentsRwf: number;
  auditEntriesCount: number;
}

export function buildSystemReportSummary(input: {
  users: ManagedUserRecord[];
  professionals: ProfessionalProfile[];
  staffProfiles: PublicStaffProfile[];
  seminars: SeminarItem[];
  resources: EducationalResource[];
  books: BookItem[];
  emergencyContacts: EmergencyContact[];
  payments: PaymentRecord[];
  auditLogs: AuditLogEntry[];
}): SystemReportSummary {
  const roleCounts: Record<string, number> = {};
  let activeUsers = 0;
  let suspendedUsers = 0;

  for (const user of input.users) {
    roleCounts[user.role] = (roleCounts[user.role] ?? 0) + 1;
    if (user.status === 'ACTIVE') activeUsers += 1;
    else suspendedUsers += 1;
  }

  const ver = calculateVerificationCounts(input.professionals);
  const activeProfessionals = input.professionals.filter((p) => p.active !== false).length;

  let confirmedPaidCount = 0;
  let confirmedPaidRwf = 0;
  let pendingPaymentsRwf = 0;

  for (const pay of input.payments) {
    if (pay.status === 'PAID' && canMarkPaymentPaid(pay)) {
      confirmedPaidCount += 1;
      confirmedPaidRwf += pay.amountRwf;
    } else if (
      pay.status === 'PENDING' ||
      pay.status === 'AWAITING_DUAL_CONFIRMATION' ||
      pay.status === 'USER_CONFIRMED' ||
      pay.status === 'PROFESSIONAL_CONFIRMED'
    ) {
      pendingPaymentsRwf += pay.amountRwf;
    }
  }

  return {
    totalUsers: input.users.length,
    activeUsers,
    suspendedUsers,
    roleCounts,
    totalProfessionals: input.professionals.length,
    activeProfessionals,
    mentalHealthVerified: ver.mentalHealthVerified,
    mentalHealthPending: ver.mentalHealthPending,
    businessVerified: ver.businessVerified,
    businessPending: ver.businessPending,
    publishedStaff: input.staffProfiles.filter((s) => s.published).length,
    seminarsCount: input.seminars.length,
    articlesCount: input.resources.length,
    booksCount: input.books.length,
    emergencyContactsCount: input.emergencyContacts.length,
    totalPayments: input.payments.length,
    confirmedPaidCount,
    confirmedPaidRwf,
    pendingPaymentsRwf,
    auditEntriesCount: input.auditLogs.length,
  };
}

function getSiteOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : 'https://www.nsangizahub.rw';
}

function getTimestamp(): string {
  return `${new Date().toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })} CAT`;
}

function fileDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatRwfMoney(amount: number): string {
  return `${Math.max(0, Math.round(amount)).toLocaleString('en-US')} RWF`;
}

function truncateText(value: string, maxLen: number): string {
  const clean = (value || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(0, maxLen - 1))}…`;
}

function drawBrandedHeader(
  doc: jsPDF,
  title: string,
  subtitle: string,
  badge: string,
  logoDataUrl: string | null
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  doc.setFillColor(23, 56, 18); // #173812
  doc.rect(0, 0, pageWidth, 100, 'F');

  // Real Nsangiza Hub NH Brand Logo
  drawPdfBrandLogo(doc, 36, 23, 52, logoDataUrl);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');

  doc.setFontSize(18);
  doc.text(title, 100, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(214, 238, 213);
  doc.text(subtitle, 100, 62);
  doc.text(`${getSiteOrigin()}  ·  Generated ${getTimestamp()}`, 100, 77);

  doc.setFillColor(232, 248, 232);
  doc.roundedRect(pageWidth - 166, 33, 130, 30, 6, 6, 'F');
  doc.setTextColor(23, 56, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(badge.toUpperCase(), pageWidth - 101, 51, { align: 'center' });

  return 122;
}

function drawFooterAllPages(doc: jsPDF, label: string): void {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(214, 235, 211);
    doc.line(36, pageHeight - 40, pageWidth - 36, pageHeight - 40);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(90, 110, 88);
    doc.text(label, 36, pageHeight - 26);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 36, pageHeight - 26, { align: 'right' });
  }
}

function drawKpiRow(
  doc: jsPDF,
  y: number,
  cards: { label: string; value: string; accent?: boolean }[]
): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  const gap = 10;
  const usable = pageWidth - 72 - gap * (cards.length - 1);
  const w = usable / cards.length;

  cards.forEach((card, idx) => {
    const x = 36 + idx * (w + gap);
    doc.setFillColor(card.accent ? 232 : 246, card.accent ? 248 : 252, card.accent ? 232 : 245);
    doc.roundedRect(x, y, w, 52, 6, 6, 'F');
    doc.setDrawColor(214, 234, 212);
    doc.roundedRect(x, y, w, 52, 6, 6, 'S');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(74, 94, 72);
    doc.text(card.label, x + 10, y + 19);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(23, 56, 18);
    doc.text(card.value, x + 10, y + 39);
  });

  return y + 68;
}

function ensureSpace(
  doc: jsPDF,
  y: number,
  needed: number,
  headerTitle: string,
  badge: string,
  logoDataUrl: string | null
): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed <= pageHeight - 56) return y;
  doc.addPage();
  return drawBrandedHeader(doc, headerTitle, 'Continuation sheet — Nsangiza Hub', badge, logoDataUrl);
}

function drawSectionHeading(doc: jsPDF, y: number, title: string): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(13, 33, 11);
  doc.text(title, 36, y);
  doc.setDrawColor(214, 235, 211);
  doc.line(36, y + 5, doc.internal.pageSize.getWidth() - 36, y + 5);
  return y + 19;
}

/**
 * Exports a client tracking PDF report for a single professional.
 */
export async function downloadProfessionalClientsPdf(input: {
  professional?: ProfessionalProfile;
  professionalName: string;
  clients: CounsellorClientSummary[];
  appointments: AppointmentItem[];
}): Promise<void> {
  const logoDataUrl = await loadPdfBrandLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const title = 'Client Tracking Report';
  const badge = 'Professional Report';
  let y = drawBrandedHeader(
    doc,
    title,
    `${input.professionalName}${input.professional?.providerType ? ` · ${input.professional.providerType}` : ''}`,
    badge,
    logoDataUrl
  );

  const totalSessions = input.clients.reduce((s, c) => s + c.sessionCount, 0);
  const totalMessages = input.clients.reduce((s, c) => s + c.messageCount, 0);
  const totalPaid = input.clients.reduce((s, c) => s + c.confirmedPaidRwf, 0);
  const totalPending = input.clients.reduce((s, c) => s + c.pendingRwf, 0);

  y = drawKpiRow(doc, y, [
    { label: 'Total Clients', value: String(input.clients.length), accent: true },
    { label: 'Sessions', value: String(totalSessions) },
    { label: 'Messages', value: String(totalMessages) },
    { label: 'Paid (Verified)', value: formatRwfMoney(totalPaid), accent: true },
    { label: 'Pending', value: formatRwfMoney(totalPending) },
  ]);

  if (input.professional) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(74, 94, 72);
    doc.text(
      `District: ${input.professional.city}, Rwanda  ·  License: ${input.professional.licenseNumber || 'On file'}  ·  Standard Fee: ${formatRwf(input.professional.priceRwf)}`,
      36,
      y
    );
    y += 18;
  }

  y = drawSectionHeading(doc, y, `Tracked Clients (${input.clients.length})`);

  const pageWidth = doc.internal.pageSize.getWidth();
  const cols = [
    { label: 'Client Name', x: 40 },
    { label: 'Last Session', x: 195 },
    { label: 'Status', x: 278 },
    { label: 'Sess.', x: 355 },
    { label: 'Msgs', x: 392 },
    { label: 'Paid (Verified)', x: 432 },
    { label: 'Pending', x: 510 },
  ];

  const drawHeaderRow = (rowY: number) => {
    doc.setFillColor(232, 248, 232);
    doc.rect(36, rowY, pageWidth - 72, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(23, 56, 18);
    cols.forEach((c) => doc.text(c.label, c.x, rowY + 14));
    return rowY + 22;
  };

  y = drawHeaderRow(y);

  if (input.clients.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(90, 110, 88);
    doc.text('No linked client sessions recorded yet.', 40, y + 20);
  } else {
    input.clients.forEach((client, idx) => {
      if (y + 24 > doc.internal.pageSize.getHeight() - 56) {
        y = ensureSpace(doc, y, 60, title, badge, logoDataUrl);
        y = drawHeaderRow(y);
      }
      if (idx % 2 === 1) {
        doc.setFillColor(248, 252, 248);
        doc.rect(36, y, pageWidth - 72, 22, 'F');
      }
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(13, 33, 11);
      doc.text(truncateText(client.userName, 26), 40, y + 14);
      doc.text(client.latestDate, 195, y + 14);
      doc.text(truncateText(client.latestStatus, 13), 278, y + 14);
      doc.text(String(client.sessionCount), 360, y + 14);
      doc.text(String(client.messageCount), 397, y + 14);
      doc.setTextColor(23, 56, 18);
      doc.text(formatRwfMoney(client.confirmedPaidRwf), 432, y + 14);
      doc.setTextColor(130, 80, 10);
      doc.text(formatRwfMoney(client.pendingRwf), 510, y + 14);
      y += 22;
    });
  }

  // Recent Appointments summary
  y += 22;
  y = ensureSpace(doc, y, 80, title, badge, logoDataUrl);
  y = drawSectionHeading(doc, y, `Consultation Log (${input.appointments.length})`);

  input.appointments.slice(0, 20).forEach((apt, idx) => {
    if (y + 22 > doc.internal.pageSize.getHeight() - 56) {
      y = ensureSpace(doc, y, 40, title, badge, logoDataUrl);
    }
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 20, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(13, 33, 11);
    doc.text(
      truncateText(
        `${apt.scheduledDate} ${apt.scheduledTime} · ${apt.userName} · ${apt.consultationType}`,
        72
      ),
      42,
      y + 13
    );
    doc.setTextColor(74, 94, 72);
    doc.text(`${apt.status} · ${formatRwf(apt.priceRwf)}`, pageWidth - 42, y + 13, {
      align: 'right',
    });
    y += 20;
  });

  drawFooterAllPages(
    doc,
    `Confidential Professional Client Report · ${input.professionalName} · Nsangiza Hub`
  );
  const safeName = input.professionalName.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`NsangizaHub-Clients-${safeName}-${fileDateStamp()}.pdf`);
}

/**
 * Exports a single client tracking PDF summary for a professional.
 */
export async function downloadSingleClientPdf(input: {
  professionalName: string;
  client: CounsellorClientSummary;
  clientAppointments: AppointmentItem[];
}): Promise<void> {
  const logoDataUrl = await loadPdfBrandLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const title = 'Individual Client Report';
  const badge = 'Client Summary';
  let y = drawBrandedHeader(
    doc,
    title,
    `Client: ${input.client.userName}  ·  Professional: ${input.professionalName}`,
    badge,
    logoDataUrl
  );

  y = drawKpiRow(doc, y, [
    { label: 'Sessions', value: String(input.client.sessionCount), accent: true },
    { label: 'Messages', value: String(input.client.messageCount) },
    { label: 'Paid (Verified)', value: formatRwfMoney(input.client.confirmedPaidRwf), accent: true },
    { label: 'Pending', value: formatRwfMoney(input.client.pendingRwf) },
  ]);

  y = drawSectionHeading(doc, y, 'Session History & Follow-Up Notes');
  const pageWidth = doc.internal.pageSize.getWidth();

  input.clientAppointments.forEach((apt) => {
    y = ensureSpace(doc, y, 54, title, badge, logoDataUrl);
    doc.setFillColor(248, 252, 248);
    doc.roundedRect(36, y, pageWidth - 72, apt.followUpNote ? 46 : 30, 5, 5, 'F');
    doc.setDrawColor(220, 235, 221);
    doc.roundedRect(36, y, pageWidth - 72, apt.followUpNote ? 46 : 30, 5, 5, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(13, 33, 11);
    doc.text(
      `${apt.scheduledDate} · ${apt.scheduledTime} CAT · ${apt.consultationType}`,
      46,
      y + 16
    );
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(23, 56, 18);
    doc.text(`${apt.status} · ${formatRwf(apt.priceRwf)}`, pageWidth - 46, y + 16, {
      align: 'right',
    });
    if (apt.followUpNote) {
      doc.setFontSize(8.2);
      doc.setTextColor(74, 94, 72);
      doc.text(truncateText(`Follow-up: ${apt.followUpNote}`, 95), 46, y + 34);
    }
    y += apt.followUpNote ? 54 : 38;
  });

  drawFooterAllPages(
    doc,
    `Confidential Client Tracking Summary · ${input.client.userName} · Nsangiza Hub`
  );
  const safeClient = input.client.userName.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
  doc.save(`NsangizaHub-Client-${safeClient}-${fileDateStamp()}.pdf`);
}

/**
 * Exports all platform professionals & verification status report PDF for Admins.
 */
export async function downloadAdminProfessionalsPdf(
  professionals: ProfessionalProfile[],
  siteContent?: SiteContentConfig
): Promise<void> {
  const logoDataUrl = await loadPdfBrandLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const title = 'Professionals & Verification Report';
  const badge = 'Admin Report';
  let y = drawBrandedHeader(
    doc,
    title,
    `Nsangiza Hub Platform Directory · ${siteContent?.workAddress ?? 'Kigali, Rwanda'}`,
    badge,
    logoDataUrl
  );

  const ver = calculateVerificationCounts(professionals);
  const activeCount = professionals.filter((p) => p.active !== false).length;

  y = drawKpiRow(doc, y, [
    { label: 'Total Professionals', value: String(professionals.length), accent: true },
    { label: 'Active Profiles', value: String(activeCount) },
    { label: 'MH Verified', value: String(ver.mentalHealthVerified), accent: true },
    { label: 'MH Pending', value: String(ver.mentalHealthPending) },
    { label: 'Business Verified', value: String(ver.businessVerified), accent: true },
  ]);

  y = drawSectionHeading(doc, y, `All Registered Professionals (${professionals.length})`);

  const drawHeader = (rowY: number) => {
    doc.setFillColor(232, 248, 232);
    doc.rect(36, rowY, pageWidth - 72, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(23, 56, 18);
    doc.text('Name', 42, rowY + 14);
    doc.text('District', 180, rowY + 14);
    doc.text('Type', 245, rowY + 14);
    doc.text('License #', 360, rowY + 14);
    doc.text('Fee', 442, rowY + 14);
    doc.text('MH Status', 506, rowY + 14);
    doc.text('Biz Status', 602, rowY + 14);
    doc.text('Docs', 698, rowY + 14);
    doc.text('Profile', 735, rowY + 14);
    return rowY + 22;
  };

  y = drawHeader(y);

  professionals.forEach((p, idx) => {
    if (y + 22 > doc.internal.pageSize.getHeight() - 56) {
      y = ensureSpace(doc, y, 50, title, badge, logoDataUrl);
      y = drawHeader(y);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 22, 'F');
    }
    const elig = evaluateProfessionalEligibility(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(p.name, 25), 42, y + 14);
    doc.text(truncateText(p.city, 12), 180, y + 14);
    doc.text(truncateText(p.providerType, 21), 245, y + 14);
    doc.text(truncateText(p.licenseNumber || 'Missing', 14), 360, y + 14);
    doc.text(formatRwf(p.priceRwf), 442, y + 14);
    doc.text(
      p.categories.includes('MENTAL_HEALTH') ? p.mentalHealthVerification.replace(/_/g, ' ') : 'N/A',
      506,
      y + 14
    );
    doc.text(
      p.categories.includes('BUSINESS_ADVISORY') ? p.businessAssessmentStatus.replace(/_/g, ' ') : 'N/A',
      602,
      y + 14
    );
    doc.text(String(p.credentialDocs?.length ?? 0), 704, y + 14);
    doc.text(`${p.active === false ? 'Suspended' : 'Active'} (${elig.percent}%)`, 735, y + 14);
    y += 22;
  });

  drawFooterAllPages(
    doc,
    'Nsangiza Hub Admin Report · Professionals Directory & Independent Verification Status'
  );
  doc.save(`NsangizaHub-Professionals-Report-${fileDateStamp()}.pdf`);
}

/**
 * Exports all users using the system as a structured PDF report for Admins.
 */
export async function downloadAdminUsersPdf(
  users: ManagedUserRecord[],
  siteContent?: SiteContentConfig
): Promise<void> {
  const logoDataUrl = await loadPdfBrandLogo();
  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const title = 'All System Users Report';
  const badge = 'Admin Report';
  let y = drawBrandedHeader(
    doc,
    title,
    `Account & Role Directory · ${siteContent?.contactEmail ?? 'nsangizahub@gmail.com'}`,
    badge,
    logoDataUrl
  );

  const active = users.filter((u) => u.status === 'ACTIVE').length;
  const suspended = users.length - active;
  const members = users.filter((u) => u.role === 'USER').length;
  const pros = users.filter((u) => u.role === 'PROFESSIONAL').length;
  const admins = users.filter((u) => u.role === 'SUPER_ADMIN').length;

  y = drawKpiRow(doc, y, [
    { label: 'Total Users', value: String(users.length), accent: true },
    { label: 'Active', value: String(active) },
    { label: 'Suspended', value: String(suspended) },
    { label: 'Members', value: String(members), accent: true },
    { label: 'Pros / Admins', value: `${pros} / ${admins}` },
  ]);

  y = drawSectionHeading(doc, y, `User Accounts Directory (${users.length})`);

  const drawHeader = (rowY: number) => {
    doc.setFillColor(232, 248, 232);
    doc.rect(36, rowY, pageWidth - 72, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(23, 56, 18);
    doc.text('Full Name', 42, rowY + 14);
    doc.text('Email Address', 190, rowY + 14);
    doc.text('Phone', 368, rowY + 14);
    doc.text('District', 475, rowY + 14);
    doc.text('Role', 562, rowY + 14);
    doc.text('Status', 665, rowY + 14);
    doc.text('Joined', 735, rowY + 14);
    return rowY + 22;
  };

  y = drawHeader(y);

  users.forEach((u, idx) => {
    if (y + 22 > doc.internal.pageSize.getHeight() - 56) {
      y = ensureSpace(doc, y, 50, title, badge, logoDataUrl);
      y = drawHeader(y);
    }
    if (idx % 2 === 1) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 22, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(u.name, 26), 42, y + 14);
    doc.text(truncateText(u.email, 32), 190, y + 14);
    doc.text(truncateText(u.phone, 18), 368, y + 14);
    doc.text(truncateText(u.district, 16), 475, y + 14);
    doc.text(u.role, 562, y + 14);
    doc.setTextColor(u.status === 'ACTIVE' ? 23 : 165, u.status === 'ACTIVE' ? 56 : 42, u.status === 'ACTIVE' ? 18 : 42);
    doc.text(u.status, 665, y + 14);
    doc.setTextColor(74, 94, 72);
    doc.text(truncateText(u.createdAt, 12), 735, y + 14);
    y += 22;
  });

  drawFooterAllPages(
    doc,
    'Nsangiza Hub Admin Report · Private check-ins and 1-to-1 chats are strictly excluded'
  );
  doc.save(`NsangizaHub-All-Users-Report-${fileDateStamp()}.pdf`);
}

/**
 * Exports a comprehensive Platform System Information, Professionals, Users & Operations PDF.
 */
export async function downloadAdminSystemReportPdf(input: {
  siteContent: SiteContentConfig;
  users: ManagedUserRecord[];
  professionals: ProfessionalProfile[];
  staffProfiles: PublicStaffProfile[];
  seminars: SeminarItem[];
  resources: EducationalResource[];
  books: BookItem[];
  emergencyContacts: EmergencyContact[];
  payments: PaymentRecord[];
  auditLogs: AuditLogEntry[];
}): Promise<void> {
  const logoDataUrl = await loadPdfBrandLogo();
  const summary = buildSystemReportSummary(input);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const title = 'System Operations Report';
  const badge = 'Executive PDF';

  let y = drawBrandedHeader(
    doc,
    title,
    'Complete Nsangiza Hub Platform Overview, Professionals, Users & Ledger',
    badge,
    logoDataUrl
  );

  y = drawKpiRow(doc, y, [
    { label: 'Total Users', value: String(summary.totalUsers), accent: true },
    { label: 'Professionals', value: String(summary.totalProfessionals) },
    { label: 'Verified (MH/Biz)', value: `${summary.mentalHealthVerified} / ${summary.businessVerified}`, accent: true },
    { label: 'Confirmed Paid', value: formatRwfMoney(summary.confirmedPaidRwf) },
  ]);

  // System Information Section
  y = drawSectionHeading(doc, y, '1. System & Organization Profile');
  const sysRows: [string, string][] = [
    ['Platform Name', 'Nsangiza Hub — Mental Health & Business Care Rwanda'],
    ['Support Email', input.siteContent.contactEmail],
    ['Phone / WhatsApp', input.siteContent.contactPhone],
    ['Office Address', input.siteContent.workAddress],
    ['Working Hours', input.siteContent.workingHours],
    ['Policies Updated', input.siteContent.legalLastUpdated],
    [
      'Published Content',
      `${summary.publishedStaff} Staff · ${summary.seminarsCount} Seminars · ${summary.articlesCount} Articles · ${summary.booksCount} Books · ${summary.emergencyContactsCount} Crisis Lines`,
    ],
    [
      'Payments Overview',
      `${summary.totalPayments} records (${summary.confirmedPaidCount} verified paid · ${formatRwfMoney(summary.pendingPaymentsRwf)} pending)`,
    ],
    ['Audit Log Entries', String(summary.auditEntriesCount)],
  ];

  sysRows.forEach(([k, v], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 21, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(74, 94, 72);
    doc.text(k, 42, y + 14);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(v, 68), 180, y + 14);
    y += 21;
  });

  // Role Distribution
  y += 16;
  y = drawSectionHeading(doc, y, '2. System Users by Role');
  const roleEntries = Object.entries(summary.roleCounts);
  roleEntries.forEach(([role, count], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 19, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(13, 33, 11);
    doc.text(role, 42, y + 13);
    doc.setFont('helvetica', 'bold');
    doc.text(`${count} user(s)`, pageWidth - 42, y + 13, { align: 'right' });
    y += 19;
  });

  // Professionals Summary
  y += 16;
  y = ensureSpace(doc, y, 80, title, badge, logoDataUrl);
  y = drawSectionHeading(doc, y, `3. Professionals Roster (${input.professionals.length})`);
  input.professionals.forEach((p, idx) => {
    y = ensureSpace(doc, y, 22, title, badge, logoDataUrl);
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 19, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(`${p.name} (${p.city}) — ${p.providerType}`, 58), 42, y + 13);
    doc.setTextColor(74, 94, 72);
    doc.text(
      `MH: ${p.mentalHealthVerification} · Biz: ${p.businessAssessmentStatus} · Docs: ${p.credentialDocs?.length ?? 0}`,
      pageWidth - 42,
      y + 13,
      { align: 'right' }
    );
    y += 19;
  });

  // All Users Directory
  y += 16;
  y = ensureSpace(doc, y, 80, title, badge, logoDataUrl);
  y = drawSectionHeading(doc, y, `4. All Users Using System (${input.users.length})`);
  input.users.forEach((u, idx) => {
    y = ensureSpace(doc, y, 22, title, badge, logoDataUrl);
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 19, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(`${u.name} · ${u.email}`, 54), 42, y + 13);
    doc.setTextColor(74, 94, 72);
    doc.text(`${u.district} · ${u.role} · ${u.status}`, pageWidth - 42, y + 13, {
      align: 'right',
    });
    y += 19;
  });

  // Recent Audit Activity
  y += 16;
  y = ensureSpace(doc, y, 80, title, badge, logoDataUrl);
  y = drawSectionHeading(doc, y, `5. Recent Platform Audit Log (${Math.min(12, input.auditLogs.length)} of ${input.auditLogs.length})`);
  input.auditLogs.slice(0, 12).forEach((log, idx) => {
    y = ensureSpace(doc, y, 22, title, badge, logoDataUrl);
    if (idx % 2 === 0) {
      doc.setFillColor(248, 252, 248);
      doc.rect(36, y, pageWidth - 72, 19, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(13, 33, 11);
    doc.text(truncateText(`${log.action} — ${log.target}`, 66), 42, y + 13);
    doc.setTextColor(90, 110, 88);
    doc.text(truncateText(`${log.actor} · ${log.timestamp}`, 32), pageWidth - 42, y + 13, {
      align: 'right',
    });
    y += 19;
  });

  drawFooterAllPages(
    doc,
    'Nsangiza Hub System Report · Strictly excludes private user check-ins, 1-to-1 chats, and live calls'
  );
  doc.save(`NsangizaHub-System-Report-${fileDateStamp()}.pdf`);
}
