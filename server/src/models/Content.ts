import { Schema, model } from 'mongoose';
import { baseOptions, idField, socialLinksSchema } from './common.js';

export interface IEducationalResource {
  id: string;
  title: string;
  category: string;
  topic: string;
  language: string;
  readTime: string;
  publishedDate: string;
  excerpt: string;
  content: string;
  imageUrl: string;
  imageAlt: string;
}

export interface IBook {
  id: string;
  title: string;
  author: string;
  category: string;
  language: string;
  pages: number;
  priceRwf: number;
  summary: string;
  imageUrl: string;
  imageAlt: string;
}

export interface ISeminar {
  id: string;
  title: string;
  category: string;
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

export interface ISeminarRegistration {
  id: string;
  seminarId: string;
  userId: string;
  createdAt: string;
}

export interface IPublicStaffProfile {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  bio: string;
  imageUrl?: string;
  contactEmail?: string;
  socialLinks?: Record<string, string | undefined>;
  published: boolean;
  updatedAt: string;
}

export interface IEmergencyContact {
  id: string;
  label: string;
  number: string;
  detail: string;
}

export interface ILegalSection {
  id: string;
  docType: 'privacy' | 'terms';
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface IAuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

export interface INewsletterSubscriber {
  id: string;
  email: string;
  createdAt: string;
}

export interface ISiteContent {
  key: string;
  content: Record<string, unknown>;
}

export interface IPlatformSettings {
  key: string;
  superAdminRegistrationOpen: boolean;
  updatedAt: string;
  updatedBy: string;
}

export const EducationalResource = model<IEducationalResource>(
  'EducationalResource',
  new Schema<IEducationalResource>(
    {
      id: idField,
      title: { type: String, required: true, maxlength: 300 },
      category: { type: String, required: true },
      topic: { type: String, default: '', maxlength: 160 },
      language: { type: String, default: 'en' },
      readTime: { type: String, default: '' },
      publishedDate: { type: String, default: '' },
      excerpt: { type: String, default: '', maxlength: 1000 },
      content: { type: String, default: '', maxlength: 60000 },
      imageUrl: { type: String, default: '', maxlength: 1000 },
      imageAlt: { type: String, default: '', maxlength: 300 },
    },
    baseOptions
  )
);

export const Book = model<IBook>(
  'Book',
  new Schema<IBook>(
    {
      id: idField,
      title: { type: String, required: true, maxlength: 300 },
      author: { type: String, required: true, maxlength: 200 },
      category: { type: String, required: true },
      language: { type: String, default: 'en' },
      pages: { type: Number, min: 1, max: 10000, default: 100 },
      priceRwf: { type: Number, min: 0, default: 0 },
      summary: { type: String, default: '', maxlength: 4000 },
      imageUrl: { type: String, default: '', maxlength: 1000 },
      imageAlt: { type: String, default: '', maxlength: 300 },
    },
    baseOptions
  )
);

export const Seminar = model<ISeminar>(
  'Seminar',
  new Schema<ISeminar>(
    {
      id: idField,
      title: { type: String, required: true, maxlength: 300 },
      category: { type: String, required: true },
      format: { type: String, enum: ['ONLINE', 'IN_PERSON'], default: 'ONLINE' },
      location: { type: String, default: '', maxlength: 300 },
      date: { type: String, required: true, maxlength: 40 },
      time: { type: String, required: true, maxlength: 40 },
      priceRwf: { type: Number, min: 0, default: 0 },
      hostName: { type: String, default: '', maxlength: 200 },
      description: { type: String, default: '', maxlength: 4000 },
      capacity: { type: Number, min: 1, max: 100000, default: 50 },
      registeredCount: { type: Number, min: 0, default: 0 },
    },
    baseOptions
  )
);

export const SeminarRegistration = model<ISeminarRegistration>(
  'SeminarRegistration',
  new Schema<ISeminarRegistration>(
    {
      id: idField,
      seminarId: { type: String, required: true, index: true },
      userId: { type: String, required: true, index: true },
      createdAt: { type: String, default: () => new Date().toISOString() },
    },
    baseOptions
  )
);
SeminarRegistration.schema.index({ seminarId: 1, userId: 1 }, { unique: true });

export const PublicStaffProfile = model<IPublicStaffProfile>(
  'PublicStaffProfile',
  new Schema<IPublicStaffProfile>(
    {
      id: idField,
      fullName: { type: String, required: true, maxlength: 140 },
      roleTitle: { type: String, required: true, maxlength: 140 },
      department: { type: String, default: '', maxlength: 140 },
      bio: { type: String, default: '', maxlength: 3000 },
      imageUrl: { type: String, default: undefined, maxlength: 1000 },
      contactEmail: { type: String, default: undefined, maxlength: 200 },
      socialLinks: { type: socialLinksSchema, default: undefined },
      published: { type: Boolean, default: false },
      updatedAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    },
    baseOptions
  )
);

export const EmergencyContact = model<IEmergencyContact>(
  'EmergencyContact',
  new Schema<IEmergencyContact>(
    {
      id: idField,
      label: { type: String, required: true, maxlength: 200 },
      number: { type: String, required: true, maxlength: 40 },
      detail: { type: String, default: '', maxlength: 500 },
    },
    baseOptions
  )
);

export const LegalSection = model<ILegalSection>(
  'LegalSection',
  new Schema<ILegalSection>(
    {
      id: idField,
      docType: { type: String, enum: ['privacy', 'terms'], required: true, index: true },
      title: { type: String, required: true, maxlength: 300 },
      paragraphs: { type: [String], default: undefined },
      items: { type: [String], default: undefined },
    },
    baseOptions
  )
);

export const AuditLog = model<IAuditLog>(
  'AuditLog',
  new Schema<IAuditLog>(
    {
      id: idField,
      actor: { type: String, default: 'System', maxlength: 140 },
      action: { type: String, required: true, maxlength: 200 },
      target: { type: String, default: '', maxlength: 400 },
      timestamp: { type: String, default: () => new Date().toISOString() },
    },
    baseOptions
  )
);

export const NewsletterSubscriber = model<INewsletterSubscriber>(
  'NewsletterSubscriber',
  new Schema<INewsletterSubscriber>(
    {
      id: idField,
      email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 200 },
      createdAt: { type: String, default: () => new Date().toISOString() },
    },
    baseOptions
  )
);

export const SiteContent = model<ISiteContent>(
  'SiteContent',
  new Schema<ISiteContent>(
    {
      key: { type: String, required: true, unique: true, default: 'site' },
      content: { type: Schema.Types.Mixed, required: true },
    },
    baseOptions
  )
);

export const PlatformSettings = model<IPlatformSettings>(
  'PlatformSettings',
  new Schema<IPlatformSettings>(
    {
      key: { type: String, required: true, unique: true, default: 'platform' },
      superAdminRegistrationOpen: { type: Boolean, default: true },
      updatedAt: { type: String, default: () => new Date().toISOString() },
      updatedBy: { type: String, default: 'System' },
    },
    baseOptions
  )
);
