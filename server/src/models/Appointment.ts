import { Schema, model } from 'mongoose';
import { baseOptions, idField } from './common.js';

export interface IAppointment {
  id: string;
  userId: string;
  userName: string;
  professionalId: string;
  professionalName: string;
  category: string;
  consultationType: string;
  scheduledDate: string;
  scheduledTime: string;
  status: string;
  priceRwf: number;
  paymentStatus: string;
  notes: string;
  followUpNote?: string;
  callLive: boolean;
  createdAt: string;
}

const appointmentSchema = new Schema<IAppointment>(
  {
    id: idField,
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true, maxlength: 120 },
    professionalId: { type: String, required: true, index: true },
    professionalName: { type: String, required: true, maxlength: 140 },
    category: { type: String, enum: ['MENTAL_HEALTH', 'BUSINESS_ADVISORY'], required: true },
    consultationType: { type: String, enum: ['CHAT', 'AUDIO', 'VIDEO', 'IN_PERSON'], required: true },
    scheduledDate: { type: String, required: true, maxlength: 40 },
    scheduledTime: { type: String, required: true, maxlength: 40 },
    status: {
      type: String,
      enum: ['REQUESTED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED'],
      default: 'REQUESTED',
      index: true,
    },
    priceRwf: { type: Number, min: 0, default: 0 },
    paymentStatus: { type: String, default: 'PENDING_PROVIDER' },
    notes: { type: String, default: '', maxlength: 4000 },
    followUpNote: { type: String, default: undefined, maxlength: 4000 },
    callLive: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions
);

export const Appointment = model<IAppointment>('Appointment', appointmentSchema);
