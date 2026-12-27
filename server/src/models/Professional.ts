import { Schema, model } from 'mongoose';
import { baseOptions, idField, socialLinksSchema } from './common.js';

export interface ICredentialDoc {
  id: string;
  category: 'MENTAL_HEALTH' | 'BUSINESS_ADVISORY';
  docType: string;
  fileName: string;
  fileUrl?: string;
  fileSizeKb?: number;
  uploadedAt: string;
  notes?: string;
  verifiedByAdmin?: boolean;
  verifiedAt?: string;
}

export interface IProfessional {
  id: string;
  ownerUserId?: string;
  createdByAdmin?: boolean;
  name: string;
  title: string;
  providerType: string;
  categories: string[];
  specialisations: string[];
  city: string;
  languages: string[];
  consultationTypes: string[];
  priceRwf: number;
  yearsExperience: number;
  qualifications: string;
  licenseNumber?: string;
  biography: string;
  availabilitySlots: string[];
  mentalHealthVerification: string;
  businessAssessmentStatus: string;
  mentalHealthReviewNote?: string;
  businessReviewNote?: string;
  credentialDocs: ICredentialDoc[];
  onboardingSubmittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  contactEmail?: string;
  contactPhone?: string;
  socialLinks?: Record<string, string | undefined>;
  availableNow: boolean;
  active: boolean;
  imageUrl: string;
  isDemoPreview: boolean;
}

const credentialDocSchema = new Schema<ICredentialDoc>(
  {
    id: { type: String, required: true },
    category: { type: String, enum: ['MENTAL_HEALTH', 'BUSINESS_ADVISORY'], required: true },
    docType: { type: String, required: true, maxlength: 160 },
    fileName: { type: String, required: true, maxlength: 255 },
    fileUrl: { type: String, default: undefined, maxlength: 1000 },
    fileSizeKb: { type: Number, default: undefined },
    uploadedAt: { type: String, required: true },
    notes: { type: String, default: undefined, maxlength: 1000 },
    verifiedByAdmin: { type: Boolean, default: false },
    verifiedAt: { type: String, default: undefined },
  },
  { _id: false }
);

const professionalSchema = new Schema<IProfessional>(
  {
    id: idField,
    ownerUserId: { type: String, default: undefined, index: true },
    createdByAdmin: { type: Boolean, default: false },
    name: { type: String, required: true, trim: true, maxlength: 140 },
    title: { type: String, required: true, maxlength: 140 },
    providerType: { type: String, required: true, maxlength: 140 },
    categories: [{ type: String, enum: ['MENTAL_HEALTH', 'BUSINESS_ADVISORY'] }],
    specialisations: { type: [String], default: [] },
    city: { type: String, required: true, maxlength: 120 },
    languages: { type: [String], default: ['en'] },
    consultationTypes: { type: [String], default: ['CHAT', 'AUDIO', 'VIDEO'] },
    priceRwf: { type: Number, min: 0, max: 100000000, default: 0 },
    yearsExperience: { type: Number, min: 0, max: 80, default: 0 },
    qualifications: { type: String, default: '', maxlength: 2000 },
    licenseNumber: { type: String, default: undefined, maxlength: 120 },
    biography: { type: String, default: '', maxlength: 4000 },
    availabilitySlots: { type: [String], default: [] },
    mentalHealthVerification: { type: String, default: 'NOT_SUBMITTED' },
    businessAssessmentStatus: { type: String, default: 'NOT_SUBMITTED' },
    mentalHealthReviewNote: { type: String, default: undefined, maxlength: 1000 },
    businessReviewNote: { type: String, default: undefined, maxlength: 1000 },
    credentialDocs: { type: [credentialDocSchema], default: [] },
    onboardingSubmittedAt: { type: String, default: undefined },
    reviewedBy: { type: String, default: undefined },
    reviewedAt: { type: String, default: undefined },
    contactEmail: { type: String, default: undefined, maxlength: 200 },
    contactPhone: { type: String, default: undefined, maxlength: 40 },
    socialLinks: { type: socialLinksSchema, default: undefined },
    availableNow: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    imageUrl: { type: String, default: '', maxlength: 1000 },
    isDemoPreview: { type: Boolean, default: false },
  },
  baseOptions
);

export const Professional = model<IProfessional>('Professional', professionalSchema);
