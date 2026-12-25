import { Router } from 'express';
import { z } from 'zod';
import {
  Book,
  EducationalResource,
  EmergencyContact,
  LegalSection,
  NewsletterSubscriber,
  PublicStaffProfile,
  Seminar,
  SiteContent,
} from '../models/Content.js';
import { CheckInQuestion } from '../models/Clinical.js';
import { Professional } from '../models/Professional.js';
import { validateBody } from '../middleware/validate.js';
import { asyncHandler, generateId, nowIso } from '../utils/http.js';
import { DEFAULT_SITE_CONTENT, DEFAULT_CHECKIN_QUESTIONS } from '../seed/defaults.js';

const router = Router();

export async function getSiteContent(): Promise<Record<string, unknown>> {
  const doc = await SiteContent.findOne({ key: 'site' }).lean();
  return { ...(DEFAULT_SITE_CONTENT as unknown as Record<string, unknown>), ...((doc?.content as Record<string, unknown>) ?? {}) };
}

export async function getLegalSections(docType: 'privacy' | 'terms') {
  const docs = await LegalSection.find({ docType }).sort({ _id: 1 }).lean();
  return docs.map((doc) => {
    const { _id, ...rest } = doc as Record<string, unknown>;
    return rest;
  });
}

router.get(
  '/bootstrap',
  asyncHandler(async (_req, res) => {
    const [siteContent, professionals, staffProfiles, seminars, resources, books, emergencyContacts, privacySections, termsSections, checkInQuestions] =
      await Promise.all([
        getSiteContent(),
        Professional.find({ active: { $ne: false } }).sort({ _id: 1 }).lean(),
        PublicStaffProfile.find({ published: true }).sort({ _id: 1 }).lean(),
        Seminar.find().sort({ _id: 1 }).lean(),
        EducationalResource.find().sort({ _id: 1 }).lean(),
        Book.find().sort({ _id: 1 }).lean(),
        EmergencyContact.find().sort({ _id: 1 }).lean(),
        getLegalSections('privacy'),
        getLegalSections('terms'),
        CheckInQuestion.find({ active: true }).lean(),
      ]);
    const clean = <T>(items: T[]) => items.map((item) => {
      const { _id, ...rest } = item as Record<string, unknown>;
      return rest;
    });
    res.json({
      siteContent,
      professionals: clean(professionals),
      staffProfiles: clean(staffProfiles),
      seminars: clean(seminars),
      resources: clean(resources),
      books: clean(books),
      emergencyContacts: clean(emergencyContacts),
      privacySections,
      termsSections,
      checkInQuestions: clean(checkInQuestions).length
        ? clean(checkInQuestions)
        : DEFAULT_CHECKIN_QUESTIONS,
    });
  })
);

const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
});

router.post(
  '/newsletter',
  validateBody(newsletterSchema),
  asyncHandler(async (req, res) => {
    const { email } = req.body as z.infer<typeof newsletterSchema>;
    await NewsletterSubscriber.updateOne(
      { email },
      { $setOnInsert: { id: generateId('nws'), email, createdAt: nowIso() } },
      { upsert: true }
    );
    res.status(201).json({ ok: true, message: 'Subscribed successfully.' });
  })
);

export default router;
