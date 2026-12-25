import { PlatformSettings } from '../models/Content.js';

const SETTINGS_KEY = 'platform';

export async function getSuperAdminRegistrationOpen(): Promise<boolean> {
  const doc = await PlatformSettings.findOne({ key: SETTINGS_KEY }).lean();
  return doc?.superAdminRegistrationOpen !== false;
}

export async function setSuperAdminRegistrationOpen(
  open: boolean,
  updatedBy: string
): Promise<boolean> {
  const doc = await PlatformSettings.findOneAndUpdate(
    { key: SETTINGS_KEY },
    {
      $set: {
        superAdminRegistrationOpen: open,
        updatedAt: new Date().toISOString(),
        updatedBy,
      },
    },
    { upsert: true, new: true, lean: true }
  );
  return doc?.superAdminRegistrationOpen !== false;
}
