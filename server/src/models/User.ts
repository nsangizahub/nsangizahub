import { Schema, model } from 'mongoose';
import { baseOptions, idField, socialLinksSchema } from './common.js';

export type Role =
  | 'USER'
  | 'PROFESSIONAL'
  | 'ADMIN'
  | 'SUPER_ADMIN'
  | 'MODERATOR'
  | 'SUPERVISOR';

export const ROLES: Role[] = [
  'USER',
  'PROFESSIONAL',
  'ADMIN',
  'SUPER_ADMIN',
  'MODERATOR',
  'SUPERVISOR',
];

export const ADMIN_ROLES: Role[] = ['ADMIN', 'SUPER_ADMIN', 'MODERATOR', 'SUPERVISOR'];

export interface IUserLocation {
  lat: number;
  lng: number;
  accuracyMeters: number;
  nearestCity: string;
  distanceKm: number;
  sharingEnabled: boolean;
  updatedAt: string;
}

export interface IUser {
  id: string;
  name: string;
  email: string;
  username?: string;
  passwordHash: string;
  phone: string;
  city: string;
  bio?: string;
  avatarUrl?: string;
  socialLinks?: {
    linkedin?: string;
    twitter?: string;
    instagram?: string;
    facebook?: string;
    website?: string;
  };
  preferredLanguage: 'en' | 'rw' | 'fr';
  role: Role;
  status: 'ACTIVE' | 'SUSPENDED';
  linkedProfessionalId?: string;
  savedResourceIds: string[];
  location?: IUserLocation;
  tokenVersion: number;
  createdAt: string;
  updatedAt: string;
}

const userSchema = new Schema<IUser>(
  {
    id: idField,
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200,
      index: true,
    },
    username: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      maxlength: 60,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, default: '', maxlength: 40 },
    city: { type: String, default: '', maxlength: 120 },
    bio: { type: String, default: undefined, maxlength: 2000 },
    avatarUrl: { type: String, default: undefined, maxlength: 1000 },
    socialLinks: { type: socialLinksSchema, default: undefined },
    preferredLanguage: { type: String, enum: ['en', 'rw', 'fr'], default: 'en' },
    role: { type: String, enum: ROLES, default: 'USER', index: true },
    status: { type: String, enum: ['ACTIVE', 'SUSPENDED'], default: 'ACTIVE' },
    linkedProfessionalId: { type: String, default: undefined },
    savedResourceIds: { type: [String], default: [] },
    location: {
      type: new Schema<IUserLocation>(
        {
          lat: Number,
          lng: Number,
          accuracyMeters: Number,
          nearestCity: String,
          distanceKm: Number,
          sharingEnabled: Boolean,
          updatedAt: String,
        },
        { _id: false }
      ),
      default: undefined,
    },
    tokenVersion: { type: Number, default: 0 },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  baseOptions
);

export const User = model<IUser>('User', userSchema);
