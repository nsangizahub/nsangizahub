import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { configureCloudinary } from './config/cloudinary.js';
import {
  Book,
  EducationalResource,
  EmergencyContact,
  LegalSection,
  Seminar,
  SiteContent,
} from './models/Content.js';
import {
  CheckIn,
  CheckInQuestion,
  ConsultationMessage,
  Payment,
} from './models/Clinical.js';
import { Appointment } from './models/Appointment.js';
import { Professional } from './models/Professional.js';
import { User, type Role } from './models/User.js';
import { hashPassword } from './utils/auth.js';
import {
  DEFAULT_CHECKIN_QUESTIONS,
  DEFAULT_PRIVACY_SECTIONS,
  DEFAULT_SITE_CONTENT,
  DEFAULT_TERMS_SECTIONS,
  EMERGENCY_CONTACTS,
  INITIAL_APPOINTMENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKS,
  INITIAL_CHECKINS,
  INITIAL_MESSAGES,
  INITIAL_PAYMENTS,
  INITIAL_PROFESSIONALS,
  INITIAL_RESOURCES,
  INITIAL_SEMINARS,
} from './seed/defaults.js';
import { AuditLog } from './models/Content.js';
import { generateId, nowIso, todayDate } from './utils/http.js';

async function seedCollectionIfEmpty(
  name: string,
  count: () => Promise<number>,
  insert: () => Promise<unknown>
): Promise<void> {
  if ((await count()) > 0) return;
  await insert();
  console.log(`  seeded ${name}`);
}

async function ensureUser(input: {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  phone?: string;
  city?: string;
  avatarUrl?: string;
  linkedProfessionalId?: string;
}): Promise<void> {
  const email = input.email.trim().toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== input.role) {
      existing.role = input.role;
      existing.tokenVersion += 1;
      await existing.save();
      console.log(`  updated role for ${email} -> ${input.role}`);
    }
    return;
  }
  const now = nowIso();
  await User.create({
    id: input.id,
    name: input.name,
    email,
    passwordHash: await hashPassword(input.password),
    phone: input.phone ?? '',
    city: input.city ?? '',
    preferredLanguage: 'en',
    role: input.role,
    status: 'ACTIVE',
    avatarUrl: input.avatarUrl,
    linkedProfessionalId: input.linkedProfessionalId,
    savedResourceIds: [],
    tokenVersion: 0,
    createdAt: now,
    updatedAt: now,
  });
  console.log(`  created ${input.role} ${email}`);
}

async function seed(): Promise<void> {
  await connectDatabase();
  configureCloudinary();
  console.log('Seeding Nsangiza Hub database…');

  if ((await SiteContent.countDocuments({ key: 'site' })) === 0) {
    await SiteContent.create({ key: 'site', content: DEFAULT_SITE_CONTENT });
    console.log('  seeded site content');
  }

  await seedCollectionIfEmpty(
    'professionals',
    () => Professional.countDocuments(),
    () =>
      Professional.insertMany(
        INITIAL_PROFESSIONALS.map((p) => ({
          ...p,
          ownerUserId: p.id === 'prof-1' && env.seed.demoPassword ? 'usr-pro-demo' : undefined,
          active: p.active !== false,
          availableNow: p.availableNow ?? false,
          credentialDocs: p.credentialDocs ?? [],
        }))
      )
  );
  await seedCollectionIfEmpty(
    'resources',
    () => EducationalResource.countDocuments(),
    () => EducationalResource.insertMany(INITIAL_RESOURCES)
  );
  await seedCollectionIfEmpty(
    'books',
    () => Book.countDocuments(),
    () => Book.insertMany(INITIAL_BOOKS)
  );
  await seedCollectionIfEmpty(
    'seminars',
    () => Seminar.countDocuments(),
    () => Seminar.insertMany(INITIAL_SEMINARS)
  );
  await seedCollectionIfEmpty(
    'emergency contacts',
    () => EmergencyContact.countDocuments(),
    () => EmergencyContact.insertMany(EMERGENCY_CONTACTS)
  );
  await seedCollectionIfEmpty(
    'privacy sections',
    () => LegalSection.countDocuments({ docType: 'privacy' }),
    () => LegalSection.insertMany(DEFAULT_PRIVACY_SECTIONS.map((s) => ({ ...s, docType: 'privacy' })))
  );
  await seedCollectionIfEmpty(
    'terms sections',
    () => LegalSection.countDocuments({ docType: 'terms' }),
    () => LegalSection.insertMany(DEFAULT_TERMS_SECTIONS.map((s) => ({ ...s, docType: 'terms' })))
  );
  await seedCollectionIfEmpty(
    'check-in questions',
    () => CheckInQuestion.countDocuments(),
    () => CheckInQuestion.insertMany(DEFAULT_CHECKIN_QUESTIONS)
  );
  await seedCollectionIfEmpty(
    'appointments',
    () => Appointment.countDocuments(),
    () => Appointment.insertMany(INITIAL_APPOINTMENTS)
  );
  await seedCollectionIfEmpty(
    'payments',
    () => Payment.countDocuments(),
    () => Payment.insertMany(INITIAL_PAYMENTS)
  );
  await seedCollectionIfEmpty(
    'messages',
    () => ConsultationMessage.countDocuments(),
    () => ConsultationMessage.insertMany(INITIAL_MESSAGES)
  );
  await seedCollectionIfEmpty(
    'check-ins',
    () => CheckIn.countDocuments(),
    () => CheckIn.insertMany(INITIAL_CHECKINS.map((c) => ({ ...c, userId: 'usr-demo' })))
  );
  await seedCollectionIfEmpty(
    'audit logs',
    () => AuditLog.countDocuments(),
    () => AuditLog.insertMany(INITIAL_AUDIT_LOGS)
  );

  if (env.seed.adminPassword) {
    if (env.seed.adminPassword.length < 8) {
      throw new Error('ADMIN_PASSWORD must be at least 8 characters long.');
    }
    await ensureUser({
      id: generateId('usr-sa'),
      name: 'Super Administrator',
      email: env.seed.adminEmail,
      password: env.seed.adminPassword,
      role: 'SUPER_ADMIN',
      city: 'Nyarugenge',
    });
  } else {
    console.log('  skipped Super Admin account (set ADMIN_PASSWORD to create one)');
  }

  if (env.seed.demoPassword) {
    if (env.seed.demoPassword.length < 8) {
      throw new Error('SEED_DEMO_PASSWORD must be at least 8 characters long.');
    }
    await ensureUser({
      id: 'usr-demo',
      name: 'Demo Member',
      email: 'member@nsangizahub.demo',
      password: env.seed.demoPassword,
      role: 'USER',
      phone: '+250788000101',
      city: 'Gasabo',
    });
    await ensureUser({
      id: 'usr-pro-demo',
      name: 'Dr. Aline Uwimana',
      email: 'counsellor@nsangizahub.demo',
      password: env.seed.demoPassword,
      role: 'PROFESSIONAL',
      phone: '+250788000102',
      city: 'Gasabo',
      avatarUrl: INITIAL_PROFESSIONALS[0]?.imageUrl,
      linkedProfessionalId: 'prof-1',
    });
    await ensureUser({
      id: 'usr-admin-demo',
      name: 'Platform Administrator',
      email: 'admin@nsangizahub.demo',
      password: env.seed.demoPassword,
      role: 'SUPER_ADMIN',
      phone: '+250788000103',
      city: 'Nyarugenge',
    });
  } else {
    console.log('  skipped demo accounts (set SEED_DEMO_PASSWORD to enable QA accounts)');
  }

  console.log(`Seed complete (${todayDate()}).`);
  await disconnectDatabase();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
