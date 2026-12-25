import { Schema, model } from 'mongoose';
import { baseOptions, idField } from './common.js';

export interface ICheckIn {
  id: string;
  userId: string;
  date: string;
  mood: number;
  stress: number;
  reflection: string;
  tags?: string[];
  scorePercent?: number;
  tierLabel?: string;
  domainScores?: { domain: string; percent: number }[];
  recommendations?: string[];
  questionCount?: number;
}

const checkInSchema = new Schema<ICheckIn>(
  {
    id: idField,
    userId: { type: String, required: true, index: true },
    date: { type: String, required: true },
    mood: { type: Number, min: 0, max: 10, required: true },
    stress: { type: Number, min: 0, max: 10, required: true },
    reflection: { type: String, default: '', maxlength: 4000 },
    tags: { type: [String], default: undefined },
    scorePercent: { type: Number, default: undefined },
    tierLabel: { type: String, default: undefined },
    domainScores: {
      type: [
        new Schema(
          { domain: String, percent: Number },
          { _id: false }
        ),
      ],
      default: undefined,
    },
    recommendations: { type: [String], default: undefined },
    questionCount: { type: Number, default: undefined },
  },
  baseOptions
);

export interface ICheckInQuestion {
  id: string;
  domain: string;
  prompt: string;
  active: boolean;
  options: { id: string; label: string; score: 1 | 2 | 3 | 4; guidance?: string }[];
}

const checkInQuestionSchema = new Schema<ICheckInQuestion>(
  {
    id: idField,
    domain: { type: String, required: true, maxlength: 120 },
    prompt: { type: String, required: true, maxlength: 500 },
    active: { type: Boolean, default: true },
    options: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            label: { type: String, required: true, maxlength: 300 },
            score: { type: Number, min: 1, max: 4, required: true },
            guidance: { type: String, default: undefined, maxlength: 500 },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  baseOptions
);

export interface IConsultationMessage {
  id: string;
  appointmentId: string;
  senderUserId?: string;
  recipientId?: string;
  senderRole: 'USER' | 'PROFESSIONAL';
  senderName: string;
  body: string;
  sentAt: string;
}

const consultationMessageSchema = new Schema<IConsultationMessage>(
  {
    id: idField,
    appointmentId: { type: String, required: true, index: true },
    senderUserId: { type: String, default: undefined },
    recipientId: { type: String, default: undefined },
    senderRole: { type: String, enum: ['USER', 'PROFESSIONAL'], required: true },
    senderName: { type: String, required: true, maxlength: 140 },
    body: { type: String, required: true, maxlength: 4000 },
    sentAt: { type: String, required: true },
  },
  baseOptions
);

export interface IPayment {
  id: string;
  appointmentId?: string;
  userId?: string;
  professionalId?: string;
  reference: string;
  purpose: 'CONSULTATION' | 'SEMINAR' | 'BOOK';
  itemTitle: string;
  amountRwf: number;
  status: string;
  method?: string;
  transactionRef?: string;
  userConfirmedPaid: boolean;
  userConfirmedAt?: string;
  professionalConfirmedReceived: boolean;
  professionalConfirmedAt?: string;
  adminVerified: boolean;
  adminVerifiedAt?: string;
  providerNote: string;
  createdAt: string;
  updatedAt?: string;
}

const paymentSchema = new Schema<IPayment>(
  {
    id: idField,
    appointmentId: { type: String, default: undefined, index: true },
    userId: { type: String, default: undefined, index: true },
    professionalId: { type: String, default: undefined, index: true },
    reference: { type: String, required: true, unique: true, maxlength: 80 },
    purpose: { type: String, enum: ['CONSULTATION', 'SEMINAR', 'BOOK'], default: 'CONSULTATION' },
    itemTitle: { type: String, required: true, maxlength: 300 },
    amountRwf: { type: Number, min: 0, required: true },
    status: { type: String, default: 'AWAITING_DUAL_CONFIRMATION', index: true },
    method: { type: String, default: undefined },
    transactionRef: { type: String, default: undefined, maxlength: 200 },
    userConfirmedPaid: { type: Boolean, default: false },
    userConfirmedAt: { type: String, default: undefined },
    professionalConfirmedReceived: { type: Boolean, default: false },
    professionalConfirmedAt: { type: String, default: undefined },
    adminVerified: { type: Boolean, default: false },
    adminVerifiedAt: { type: String, default: undefined },
    providerNote: { type: String, default: '', maxlength: 1000 },
    createdAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    updatedAt: { type: String, default: undefined },
  },
  baseOptions
);

export const CheckIn = model<ICheckIn>('CheckIn', checkInSchema);
export const CheckInQuestion = model<ICheckInQuestion>(
  'CheckInQuestion',
  checkInQuestionSchema
);
export const ConsultationMessage = model<IConsultationMessage>(
  'ConsultationMessage',
  consultationMessageSchema
);
export const Payment = model<IPayment>('Payment', paymentSchema);
