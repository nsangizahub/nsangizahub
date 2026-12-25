import { Schema, model } from 'mongoose';
import { baseOptions } from './common.js';

export interface IRefreshSession {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  userAgent?: string;
}

const refreshSessionSchema = new Schema<IRefreshSession>(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: () => new Date() },
    userAgent: { type: String, default: undefined, maxlength: 300 },
  },
  baseOptions
);

refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RefreshSession = model<IRefreshSession>(
  'RefreshSession',
  refreshSessionSchema
);
