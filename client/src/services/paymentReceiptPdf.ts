import { jsPDF } from 'jspdf';
import type {
  AppointmentItem,
  PaymentRecord,
  ProfessionalProfile,
  UserSession,
} from '../models/nsangizaModels';
import { CONSULTATION_LABELS } from '../models/nsangizaModels';
import { canMarkPaymentPaid, formatRwf } from '../viewmodels/filters';
import { drawPdfBrandLogo, loadPdfBrandLogo } from './pdfLogo';

export interface PaymentReceiptInput {
  payment: PaymentRecord;
  appointment?: AppointmentItem;
  professional?: ProfessionalProfile;
  client?: Partial<UserSession> & { name: string };
  websiteUrl?: string;
}

export interface PaymentReceiptMetadata {
  receiptNumber: string;
  websiteUrl: string;
  clientName: string;
  professionalName: string;
  amountFormatted: string;
  issuedAt: string;
  transactionRef: string;
}

export function buildReceiptMetadata(input: PaymentReceiptInput): PaymentReceiptMetadata {
  const origin =
    input.websiteUrl ??
    (typeof window !== 'undefined' ? window.location.origin : 'https://www.nsangizahub.rw');
  const receiptNumber = `NH-RCP-${input.payment.reference.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`;
  const issuedAt = new Date().toLocaleString('en-GB', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  return {
    receiptNumber,
    websiteUrl: origin,
    clientName:
      input.client?.name || input.appointment?.userName || 'Nsangiza Hub Member',
    professionalName:
      input.professional?.name ||
      input.appointment?.professionalName ||
      'Assigned Professional',
    amountFormatted: formatRwf(input.payment.amountRwf),
    issuedAt: `${issuedAt} CAT`,
    transactionRef: input.payment.transactionRef || input.payment.reference,
  };
}

/**
 * Generates and downloads a real, verified PDF Payment Verification Receipt
 * containing Nsangiza Hub branding & website URL, client details, professional
 * credentials, transaction reference, and dual-side confirmation timestamps.
 * Refuses to generate a "PAID" receipt unless verification requirements pass.
 */
export async function downloadVerifiedPaymentPdf(input: PaymentReceiptInput): Promise<boolean> {
  if (input.payment.status !== 'PAID' || !canMarkPaymentPaid(input.payment)) {
    return false;
  }

  const logoDataUrl = await loadPdfBrandLogo();
  const meta = buildReceiptMetadata(input);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Branded Pine Header Banner
  doc.setFillColor(23, 56, 18); // #173812
  doc.rect(0, 0, pageWidth, 118, 'F');

  // Real Nsangiza Hub NH Brand Logo
  drawPdfBrandLogo(doc, 40, 28, 56, logoDataUrl);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');

  // Title & Website URL
  doc.setFontSize(22);
  doc.text('Nsangiza Hub', 110, 50);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(214, 238, 213);
  doc.text('Verified Payment Confirmation Document', 110, 70);
  doc.text(meta.websiteUrl, 110, 88);

  // Verified Status Pill
  doc.setFillColor(232, 248, 232);
  doc.roundedRect(pageWidth - 180, 38, 140, 34, 6, 6, 'F');
  doc.setTextColor(23, 56, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text('PAYMENT VERIFIED', pageWidth - 163, 59);

  // Receipt Meta Strip
  let y = 152;
  doc.setTextColor(13, 33, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Receipt #: ${meta.receiptNumber}`, 40, y);
  doc.text(`Payment Ref: ${input.payment.reference}`, 240, y);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(74, 94, 72);
  doc.text(`Issued: ${meta.issuedAt}`, pageWidth - 40, y, { align: 'right' });

  y += 18;
  doc.setDrawColor(214, 235, 211);
  doc.line(40, y, pageWidth - 40, y);

  // Two-column Client & Professional Card Boxes
  y += 24;
  const colW = (pageWidth - 96) / 2;

  // Client Details Box
  doc.setFillColor(246, 252, 245);
  doc.roundedRect(40, y, colW, 116, 8, 8, 'F');
  doc.setDrawColor(220, 235, 221);
  doc.roundedRect(40, y, colW, 116, 8, 8, 'S');
  doc.setTextColor(93, 177, 77);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('CLIENT DETAILS', 54, y + 22);
  doc.setTextColor(13, 33, 11);
  doc.setFontSize(12);
  doc.text(meta.clientName, 54, y + 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(74, 94, 72);
  if (input.client?.email) doc.text(`Email: ${input.client.email}`, 54, y + 60);
  if (input.client?.phone) doc.text(`Phone: ${input.client.phone}`, 54, y + 76);
  if (input.client?.city) doc.text(`Location: ${input.client.city}, Rwanda`, 54, y + 92);
  if (!input.client?.email && !input.client?.phone) {
    doc.text('Account ID: ' + (input.payment.userId ?? input.appointment?.userId ?? 'Member'), 54, y + 60);
  }

  // Professional Details Box
  const proX = 56 + colW;
  doc.setFillColor(246, 252, 245);
  doc.roundedRect(proX, y, colW, 116, 8, 8, 'F');
  doc.setDrawColor(220, 235, 221);
  doc.roundedRect(proX, y, colW, 116, 8, 8, 'S');
  doc.setTextColor(93, 177, 77);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('PROFESSIONAL DETAILS', proX + 14, y + 22);
  doc.setTextColor(13, 33, 11);
  doc.setFontSize(12);
  doc.text(meta.professionalName, proX + 14, y + 42);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(74, 94, 72);
  doc.text(
    input.professional?.providerType ?? 'Verified Nsangiza Hub Professional',
    proX + 14,
    y + 60
  );
  if (input.professional?.city) {
    doc.text(`City: ${input.professional.city}, Rwanda`, proX + 14, y + 76);
  }
  doc.text(
    `License / Ref: ${input.professional?.licenseNumber ?? 'Verified on platform'}`,
    proX + 14,
    y + 92
  );

  // Payment & Session Breakdown Table
  y += 144;
  doc.setTextColor(13, 33, 11);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Payment & Consultation Summary', 40, y);

  y += 14;
  const rows: [string, string][] = [
    ['Service / Item', input.payment.itemTitle],
    [
      'Consultation Format',
      input.appointment
        ? CONSULTATION_LABELS[input.appointment.consultationType]
        : input.payment.purpose,
    ],
    [
      'Scheduled Slot',
      input.appointment
        ? `${input.appointment.scheduledDate} · ${input.appointment.scheduledTime} CAT`
        : input.payment.createdAt,
    ],
    ['Payment Method', (input.payment.method ?? 'MTN_MOMO').replace('_', ' ')],
    ['Transaction Reference', meta.transactionRef],
    ['Amount Confirmed Paid', meta.amountFormatted],
  ];

  doc.setDrawColor(220, 235, 221);
  rows.forEach(([label, value], index) => {
    const rowY = y + index * 32;
    if (index % 2 === 0) {
      doc.setFillColor(249, 252, 249);
      doc.rect(40, rowY, pageWidth - 80, 32, 'F');
    }
    doc.line(40, rowY + 32, pageWidth - 40, rowY + 32);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(74, 94, 72);
    doc.text(label, 52, rowY + 20);

    doc.setFont('helvetica', index === rows.length - 1 ? 'bold' : 'normal');
    doc.setFontSize(index === rows.length - 1 ? 12 : 10);
    doc.setTextColor(index === rows.length - 1 ? 23 : 13, index === rows.length - 1 ? 56 : 33, 18);
    doc.text(value, pageWidth - 52, rowY + 20, { align: 'right' });
  });

  // Dual-Side Verification Stamp Section
  y += rows.length * 32 + 30;
  doc.setFillColor(232, 248, 232);
  doc.roundedRect(40, y, pageWidth - 80, 102, 8, 8, 'F');
  doc.setTextColor(23, 56, 18);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Dual-Side Verification Audit Trail', 54, y + 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `• Client Confirmed Sent: ${input.payment.userConfirmedPaid ? `Yes (${input.payment.userConfirmedAt ?? 'recorded'})` : 'Verified via Admin Reference'}`,
    54,
    y + 46
  );
  doc.text(
    `• Professional Confirmed Received: ${input.payment.professionalConfirmedReceived ? `Yes (${input.payment.professionalConfirmedAt ?? 'recorded'})` : 'Verified via Admin Reference'}`,
    54,
    y + 64
  );
  if (input.payment.adminVerified) {
    doc.text(
      `• Administrator Verification Stamp: Confirmed (${input.payment.adminVerifiedAt ?? 'recorded'})`,
      54,
      y + 82
    );
  } else {
    doc.text(
      '• Both client and professional confirmed this payment independently.',
      54,
      y + 82
    );
  }

  // Footer
  const footerY = doc.internal.pageSize.getHeight() - 56;
  doc.setDrawColor(214, 235, 211);
  doc.line(40, footerY - 14, pageWidth - 40, footerY - 14);
  doc.setTextColor(74, 94, 72);
  doc.setFontSize(8.5);
  doc.text(
    'Nsangiza Hub — Rwanda Psychological Support & Business Counselling Platform',
    pageWidth / 2,
    footerY,
    { align: 'center' }
  );
  doc.text(
    `Official payment verification document · ${meta.websiteUrl} · Keep this PDF for your records.`,
    pageWidth / 2,
    footerY + 14,
    { align: 'center' }
  );

  doc.save(`NsangizaHub-Receipt-${input.payment.reference}.pdf`);
  return true;
}
