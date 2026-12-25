import { Schema } from 'mongoose';

export const baseOptions = {
  versionKey: false as const,
  id: false as const,
  toJSON: {
    transform(_doc: unknown, ret: Record<string, unknown>) {
      delete ret._id;
      return ret;
    },
  },
  toObject: {
    transform(_doc: unknown, ret: Record<string, unknown>) {
      delete ret._id;
      return ret;
    },
  },
};

export const socialLinksSchema = new Schema(
  {
    linkedin: { type: String, default: undefined, maxlength: 300 },
    twitter: { type: String, default: undefined, maxlength: 300 },
    instagram: { type: String, default: undefined, maxlength: 300 },
    facebook: { type: String, default: undefined, maxlength: 300 },
    website: { type: String, default: undefined, maxlength: 300 },
  },
  { _id: false }
);

export const idField = {
  type: String,
  required: true,
  unique: true,
  index: true,
  maxlength: 80,
};
